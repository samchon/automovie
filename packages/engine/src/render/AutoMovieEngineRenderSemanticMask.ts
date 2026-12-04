import {
  AutoMovieSemanticKind,
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSemanticMaskGap,
  IAutoMovieSemanticMaskSlot,
  IAutoMovieSpace,
  type IAutoMovieRenderSubject,
  type IAutoMovieSemanticMaskResolution,
} from "@automovie/interface";

import { AutoMovieEngineRenderNode } from "./AutoMovieEngineRenderNode";
import { AutoMovieEngineRenderTarget } from "./AutoMovieEngineRenderTarget";
import { AutoMovieEngineSemanticMaskColors } from "./AutoMovieEngineSemanticMaskColors";
import { AutoMovieEngineSemanticMaskMaxEntries } from "./AutoMovieEngineSemanticMaskMaxEntries";
import { AutoMovieEngineSemanticMaskSpaceNode } from "./AutoMovieEngineSemanticMaskSpaceNode";
import { AutoMovieEngineSemanticMaskVerificationError } from "./AutoMovieEngineSemanticMaskVerificationError";

/** Public operations for Auto Movie Engine Render Semantic Mask. */
export namespace AutoMovieEngineRenderSemanticMask {
  /**
   * Admit the entity-claim count before allocating palette colours or instance
   * slots. The derivation owner supplies an array length after checking duplicate
   * identities, so the count is a nonnegative safe integer by construction. A
   * count at the bound remains valid; a larger count refuses rather than
   * truncating structural evidence. This check does not certify claim identities,
   * drawable coverage or the optional slot population.
   */
  export function assertAutoMovieSemanticMaskCapacity(entities: number): void {
    if (entities > AutoMovieEngineSemanticMaskMaxEntries)
      throw new Error(
        `semantic mask needs ${entities} entries, above the bounded maximum ${AutoMovieEngineSemanticMaskMaxEntries}; derive one mask per building unit instead of one for the whole work`,
      );
  }

  /**
   * Index a mask by the scene node ids that draw each entry.
   *
   * The viewer holds objects, not semantics; this is the join it uses. Built as
   * one map rather than searched per mesh, because a structural pass touches
   * every drawable in the scene once per frame.
   */
  export function autoMovieSemanticMaskNodeIndex(
    mask: IAutoMovieSemanticMask,
  ): Map<string, IAutoMovieSemanticMaskEntry> {
    const index: Map<string, IAutoMovieSemanticMaskEntry> = new Map<
      string,
      IAutoMovieSemanticMaskEntry
    >();
    for (const entry of mask.entries) {
      for (const node of entry.nodes) index.set(node, entry);
      // An instance set's viewer group carries the entry's own id as its name,
      // so the same index resolves batched geometry without a second lookup.
      if (entry.kind === "instance-set") index.set(entry.id, entry);
    }
    return index;
  }

  /**
   * Return the typed reason from a semantic-mask verifier refusal.
   *
   * Receipt consumers use this instead of parsing error prose, while unrelated
   * exceptions remain distinguishable as `null`.
   */
  export function autoMovieSemanticMaskVerificationFailure(
    error: unknown,
  ): "unsupported" | "invalid" | "digest-mismatch" | null {
    return error instanceof AutoMovieEngineSemanticMaskVerificationError
      ? error.reason
      : null;
  }

  /**
   * Project the complete current semantic payload into one field/collection
   * order.
   */
  export function canonicalAutoMovieSemanticMaskPayload(
    mask: Omit<IAutoMovieSemanticMask, "digest">,
  ): Omit<IAutoMovieSemanticMask, "digest"> {
    return {
      version: mask.version,
      protocol: mask.protocol,
      background: mask.background,
      entries: [...mask.entries]
        .sort(
          (
            left: IAutoMovieSemanticMask["entries"][number],
            right: IAutoMovieSemanticMask["entries"][number],
          ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
        )
        .map(
          (
            entry: IAutoMovieSemanticMask["entries"][number],
          ): IAutoMovieSemanticMask["entries"][number] => ({
            id: entry.id,
            kind: entry.kind,
            label: entry.label,
            color: entry.color,
            owner: entry.owner,
            nodes: [...entry.nodes].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
            slot:
              entry.slot === null
                ? null
                : {
                    instanceSet: entry.slot.instanceSet,
                    index: entry.slot.index,
                  },
          }),
        ),
      unaddressed: [...mask.unaddressed]
        .sort(
          (
            left: IAutoMovieSemanticMask["unaddressed"][number],
            right: IAutoMovieSemanticMask["unaddressed"][number],
          ): number =>
            AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.instanceSet, right.instanceSet),
        )
        .map(
          (
            gap: IAutoMovieSemanticMask["unaddressed"][number],
          ): IAutoMovieSemanticMask["unaddressed"][number] => ({
            instanceSet: gap.instanceSet,
            slots: gap.slots,
            reason: gap.reason,
            remedy: gap.remedy,
          }),
        ),
    };
  }

  /**
   * Derive the stable semantic palette for one render subject.
   *
   * Each semantic id supplies a hashed starting colour; allocation visits ids in
   * code-unit order and probes occupied colours forward. An allocated colour
   * therefore depends on the complete claim population when collisions or probing
   * chains occur. Reordering `scene.nodes` preserves the palette payload, while
   * adding claims can change existing colours through those chains.
   *
   * This function emits palette metadata. It observes no rendered pixels and does
   * not prove byte-identical GPU segmentation.
   *
   * Pixels belong to exactly one entry: the drawable that paints them. A
   * building's logical layers, its spaces, boundaries and openings, paint nothing
   * of their own and are reached through `owner`, so a wall pixel resolves to its
   * element, then to the boundary that wall realizes, then to the room, then to
   * the building unit. An element that fills an opening is owned by that opening,
   * which is how a door prop is addressable as a door rather than as an anonymous
   * panel.
   *
   * Simulated drawables are addressed the same way. A cloth panel, a planting
   * cluster and a bound water surface are held by no scene node, so they are
   * joined by the names their own viewer builders assign; without those names
   * every one of them would paint the reserved background and a segmentation
   * consumer would read a curtain, a fern bed and a pond as nothing at all.
   *
   * A surface graphic and a flame are joined by their viewer objects' names,
   * which are also their ids, `surface-graphic:<node>/<surface>` and
   * `flame:<node>/<cue>`, and each is owned by its prop's node, so a screen's
   * face or a candle's flame resolves to itself first and then the prop.
   *
   * Throws when the subject declares more entities than one bounded mask can
   * address. Silently dropping the excess would make a mask that segments a
   * different world than the one drawn.
   */
  export function deriveAutoMovieSemanticMask(
    subject: IAutoMovieRenderSubject,
  ): IAutoMovieSemanticMask {
    const claims: IClaim[] = collectClaims(subject);
    // Two claimants of one semantic id would take two colours under one name, and
    // every reverse lookup of that name would answer with whichever entry the
    // index happened to keep. A mask that cannot say which thing a colour meant
    // is not evidence, so the ambiguity is refused where it is created.
    const claimed: Set<string> = new Set<string>();
    for (const claim of claims) {
      if (claimed.has(claim.id))
        throw new Error(
          `semantic mask has two claimants of "${claim.id}"; one drawable must not share a semantic id with another`,
        );
      claimed.add(claim.id);
    }
    assertAutoMovieSemanticMaskCapacity(claims.length);
    const slots: IDeriveSemanticMaskSlots = collectSlotClaims(
      subject,
      claims.length,
    );
    const entries: IAutoMovieSemanticMaskEntry[] = allocate([
      ...claims,
      ...slots.claims,
    ]);
    const payload: Omit<IAutoMovieSemanticMask, "digest"> = {
      version: SEMANTIC_MASK_VERSION as IAutoMovieSemanticMask["version"],
      protocol: SEMANTIC_MASK_PROTOCOL as IAutoMovieSemanticMask["protocol"],
      background: "#000000",
      entries,
      unaddressed: slots.unaddressed,
    };
    return { ...payload, digest: digestAutoMovieSemanticMask(payload) };
  }

  /**
   * Return the digest of one mask's complete canonical payload.
   *
   * Every semantic field participates, while collection order does not. Entries,
   * their node joins, and bounded-palette gaps are sorted by their stable ids
   * before an explicit-field-order JSON document is hashed. The self-declared
   * digest is deliberately absent from that document.
   */
  export function digestAutoMovieSemanticMask(
    mask: Omit<IAutoMovieSemanticMask, "digest">,
  ): string {
    return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      JSON.stringify(canonicalAutoMovieSemanticMaskPayload(mask)),
    );
  }

  /**
   * Serialize one mask as the sidecar that travels beside the pixels: pretty
   * JSON, declared field order, one trailing newline.
   *
   * A mask frame is unreadable on its own. `#0A1B2C` is a door leaf only because
   * this document says so, so the palette has to leave the renderer with the
   * frames rather than be re-derived by whoever opens them later; a consumer that
   * re-derived it from a design that has since moved on would read yesterday's
   * colours off today's pixels. The bytes are the same convention the caption and
   * pose-keypoint sidecars use, so a host writes all three the same way.
   */
  export function renderAutoMovieSemanticMaskSidecar(
    mask: IAutoMovieSemanticMask,
  ): string {
    verifyAutoMovieSemanticMask(mask);
    return `${JSON.stringify(
      { ...canonicalAutoMovieSemanticMaskPayload(mask), digest: mask.digest },
      null,
      2,
    )}\n`;
  }

  /**
   * Read one rendered colour back to the thing it named, plus everything that
   * contains it.
   *
   * This is the whole point of the sidecar: a segmentation consumer holds a
   * pixel, not a graph. `#0A1B2C` becomes a door leaf, which becomes the door
   * opening, the wall boundary, the room, the storey and the building unit, and
   * every one of those is a stable id the design can be edited by.
   *
   * An unknown or malformed colour returns `null` rather than a guess.
   */
  export function resolveAutoMovieSemanticMask(
    mask: IAutoMovieSemanticMask,
    color: string,
  ): IAutoMovieSemanticMaskResolution | null {
    const normalized: string = color.toUpperCase();
    const byColor: Map<string, IAutoMovieSemanticMaskEntry> = new Map(
      mask.entries.map(
        (
          entry: IAutoMovieSemanticMaskEntry,
        ): [string, IAutoMovieSemanticMaskEntry] => [entry.color, entry],
      ),
    );
    const entry: IAutoMovieSemanticMaskEntry | undefined =
      byColor.get(normalized);
    if (entry === undefined) return null;
    const byId: Map<string, IAutoMovieSemanticMaskEntry> = new Map(
      mask.entries.map(
        (
          item: IAutoMovieSemanticMaskEntry,
        ): [string, IAutoMovieSemanticMaskEntry] => [item.id, item],
      ),
    );
    const ancestors: IAutoMovieSemanticMaskEntry[] = [];
    const seen: Set<string> = new Set<string>([entry.id]);
    let owner: string | null = entry.owner;
    while (owner !== null && !seen.has(owner)) {
      seen.add(owner);
      const next: IAutoMovieSemanticMaskEntry | undefined = byId.get(owner);
      if (next === undefined) break;
      ancestors.push(next);
      owner = next.owner;
    }
    return { entry, ancestors };
  }

  /**
   * Refuse a historical, foreign, or self-inconsistent semantic mask.
   *
   * This verifies current format identity and the complete canonical payload
   * digest. Semantic graph validity remains the derivation owner's concern, so a
   * consumer cannot accidentally reinterpret a v1 sidecar as current v2
   * evidence.
   */
  export function verifyAutoMovieSemanticMask(
    mask: IAutoMovieSemanticMask,
  ): void {
    if (
      Object.hasOwn(mask, "version") === false ||
      Object.hasOwn(mask, "protocol") === false
    )
      invalidSemanticMask(
        "semantic mask requires explicit version and protocol fields",
      );
    const version: number = mask.version;
    const protocol: string = mask.protocol;
    if (version !== SEMANTIC_MASK_VERSION || protocol !== SEMANTIC_MASK_PROTOCOL)
      throw new AutoMovieEngineSemanticMaskVerificationError(
        "unsupported",
        `unsupported semantic mask ${String(version)}/${protocol}; expected ${SEMANTIC_MASK_VERSION}/${SEMANTIC_MASK_PROTOCOL}`,
      );
    verifySemanticMaskSchema(mask);
    const expected: string = digestAutoMovieSemanticMask(mask);
    if (mask.digest !== expected)
      throw new AutoMovieEngineSemanticMaskVerificationError(
        "digest-mismatch",
        `semantic mask digest mismatch: declared ${mask.digest}, canonical ${expected}`,
      );
  }

  /*
   * Current full-payload semantic-mask format.
   */
  const SEMANTIC_MASK_VERSION: number = 2;

  /*
   * Domain separator for the current full-payload semantic-mask format.
   */
  const SEMANTIC_MASK_PROTOCOL: string = "automovie.semantic-mask.v2";

  /*
   * One entity awaiting a colour.
   */
  interface IClaim {
    id: string;
    kind: IAutoMovieSemanticMaskEntry["kind"];
    label: string | null;
    owner: string | null;
    nodes: string[];
    slot: IAutoMovieSemanticMaskEntry["slot"];
  }

  /*
   * Assign every claim its colour.
   *
   * Claims are visited in ascending id order, so the "smaller id keeps the
   * colour" tie-break is structural rather than a comparison written out: the
   * first claimant of a colour is by construction the smallest id that wants it.
   */
  function allocate(claims: readonly IClaim[]): IAutoMovieSemanticMaskEntry[] {
    const used: Set<number> = new Set<number>();
    return [...claims]
      .sort((left: IClaim, right: IClaim): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
      )
      .map(
        (
          claim: IClaim,
        ): {
          id: string;
          kind: AutoMovieSemanticKind;
          label: string | null;
          color: string;
          owner: string | null;
          nodes: string[];
          slot: IAutoMovieSemanticMaskSlot | null;
        } => {
          let color: number =
            1 + (AutoMovieEngineRenderTarget.autoMovieRenderHash32(claim.id) % AutoMovieEngineSemanticMaskColors);
          // Linear probe wrapped inside `[1, COLORS]`, so the sequence visits every
          // assignable colour and `#000000` stays reserved. The entry count is
          // bounded below the palette size, so a free colour always exists and this
          // loop has no failure path to conceal a defect in.
          while (used.has(color))
            color = (color % AutoMovieEngineSemanticMaskColors) + 1;
          used.add(color);
          return {
            id: claim.id,
            kind: claim.kind,
            label: claim.label,
            color: `#${color.toString(16).toUpperCase().padStart(6, "0")}`,
            owner: claim.owner,
            nodes: [...claim.nodes].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
            slot: claim.slot,
          };
        },
      );
  }

  /*
   * Every entity-level claim in the subject, excluding instanced slots.
   */
  function collectClaims(subject: IAutoMovieRenderSubject): IClaim[] {
    const claims: IClaim[] = [];
    const owned: Set<string> = new Set<string>();
    for (const environment of subject.environments ?? [])
      claims.push(...environmentClaims(environment, owned));
    for (const node of subject.scene.nodes)
      if (!owned.has(node.id))
        claims.push({
          id: `node:${node.id}`,
          kind: "node",
          label: null,
          owner: null,
          nodes: [node.id],
          slot: null,
        });
    const space: IAutoMovieSpace | null = subject.scene.space ?? null;
    if (space !== null)
      claims.push({
        id: `node:${space.id}`,
        kind: "node",
        label: "space",
        owner: null,
        // The viewer groups every standable surface under one named object; the
        // ground is one drawable, not one per polygon patch.
        nodes: [AutoMovieEngineSemanticMaskSpaceNode],
        slot: null,
      });
    for (const instanceSet of subject.instanceSets ?? [])
      claims.push({
        id: `instance-set:${instanceSet.id}`,
        kind: "instance-set",
        label: null,
        owner: null,
        nodes: [],
        slot: null,
      });
    for (const body of subject.waterBodies ?? [])
      claims.push({
        id: `water-body:${body.id}`,
        kind: "water-body",
        label: null,
        owner: body.owner,
        // The free surface a bound domain draws is one viewer object of its own,
        // named after the domain rather than after the body, so the join has to
        // carry that name too; without it the water would paint the reserved
        // background and a segmentation consumer would read the pond as nothing.
        nodes:
          body.domain === null
            ? body.nodes
            : [...body.nodes, AutoMovieEngineRenderNode.autoMovieFluidSurfaceNodeName(body.domain.id)],
        slot: null,
      });
    // Cloth and planting paint pixels no scene node holds. Addressing them by the
    // viewer names their own builders assign is what keeps a curtain a curtain in
    // the mask instead of an unaddressed mesh painted background.
    for (const panel of subject.softBodies ?? [])
      claims.push({
        id: `soft-body:${panel.domain.id}`,
        kind: "soft-body",
        label: null,
        owner: panel.owner,
        nodes: [AutoMovieEngineRenderNode.autoMovieSoftBodyNodeName(panel.domain.id)],
        slot: null,
      });
    for (const planting of subject.plantings ?? [])
      claims.push({
        id: `planting:${planting.cluster.id}`,
        kind: "planting",
        label: null,
        owner: planting.owner,
        // One claim for the cluster group, so both instanced batches under it
        // resolve to the same colour: a bed of ferns is one thing a segmentation
        // consumer asks about, not two.
        nodes: [AutoMovieEngineRenderNode.autoMoviePlantingNodeName(planting.cluster.id)],
        slot: null,
      });
    // A surface graphic paints its whole face under its own id, whatever its
    // layers hold, so a regional prompt can target the screen or the sign.
    for (const track of subject.surfaceGraphics ?? []) {
      const name: string = AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName(
        track.node,
        track.surface,
      );
      claims.push({
        id: name,
        kind: "surface-graphic",
        label: null,
        owner: `node:${track.node}`,
        nodes: [name],
        slot: null,
      });
    }
    // A flame is its own drawable, owned by the prop it burns on.
    for (const cue of subject.flames ?? []) {
      const name: string = AutoMovieEngineRenderNode.autoMovieFlameNodeName(
        cue.node,
        cue.id,
      );
      claims.push({
        id: name,
        kind: "flame",
        label: cue.size.kind,
        owner: `node:${cue.node}`,
        nodes: [name],
        slot: null,
      });
    }
    return claims;
  }

  /*
   * Claims for one built environment's buildings, spaces, and drawables.
   */
  function environmentClaims(
    environment: IAutoMovieBuiltEnvironment,
    owned: Set<string>,
  ): IClaim[] {
    const scope: string = environment.id;
    const buildingOfElement: Map<string, string> = new Map(
      environment.buildings.map(
        (building: IAutoMovieBuildingUnit): [string, string] => [
          building.element,
          building.id,
        ],
      ),
    );
    const buildingOfSpace: Map<string, string> = new Map(
      environment.buildings.map(
        (building: IAutoMovieBuildingUnit): [string, string] => [
          building.space,
          building.id,
        ],
      ),
    );
    // The tightest declared container of an element: the opening it fills, else
    // the boundary it realizes, else its parent element, else its building unit.
    // Ties inside one layer break on the ascending owner id so the chain is a
    // property of the design and not of declaration order.
    const boundaryOfElement: Map<string, string> = new Map<string, string>();
    for (const boundary of [...environment.boundaries].sort(
      (left: IAutoMovieBuiltBoundary, right: IAutoMovieBuiltBoundary): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
    ))
      for (const element of boundary.elements)
        if (!boundaryOfElement.has(element))
          boundaryOfElement.set(element, boundary.id);
    const openingOfElement: Map<string, string> = new Map<string, string>();
    for (const opening of [...environment.openings].sort(
      (left: IAutoMovieBuiltOpening, right: IAutoMovieBuiltOpening): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
    ))
      if (opening.fill !== null && !openingOfElement.has(opening.fill))
        openingOfElement.set(opening.fill, opening.id);

    const claims: IClaim[] = environment.buildings.map(
      (
        building: IAutoMovieBuildingUnit,
      ): {
        id: string;
        kind: "building";
        label: null;
        owner: null;
        nodes: never[];
        slot: null;
      } => ({
        id: `building:${scope}/${building.id}`,
        kind: "building",
        label: null,
        owner: null,
        nodes: [],
        slot: null,
      }),
    );
    for (const space of environment.spaces)
      claims.push({
        id: `space:${scope}/${space.id}`,
        kind: "space",
        label: space.kind,
        owner:
          space.parent !== null
            ? `space:${scope}/${space.parent}`
            : buildingOwner(scope, buildingOfSpace.get(space.id)),
        nodes: [],
        slot: null,
      });
    for (const boundary of environment.boundaries)
      claims.push({
        id: `boundary:${scope}/${boundary.id}`,
        kind: "boundary",
        label: boundary.kind,
        owner:
          boundary.spaces.length === 0
            ? null
            : `space:${scope}/${boundary.spaces[0]!}`,
        nodes: [],
        slot: null,
      });
    for (const opening of environment.openings)
      claims.push({
        id: `opening:${scope}/${opening.id}`,
        kind: "opening",
        label: opening.kind,
        owner: `boundary:${scope}/${opening.boundary}`,
        nodes: [],
        slot: null,
      });
    for (const element of environment.elements) {
      const node: string = `${scope}/${element.id}`;
      if (element.model !== null) owned.add(node);
      const opening: string | undefined = openingOfElement.get(element.id);
      const boundary: string | undefined = boundaryOfElement.get(element.id);
      claims.push({
        id: `element:${scope}/${element.id}`,
        kind: "element",
        label: element.kind,
        owner:
          opening !== undefined
            ? `opening:${scope}/${opening}`
            : boundary !== undefined
              ? `boundary:${scope}/${boundary}`
              : element.parent !== null
                ? `element:${scope}/${element.parent}`
                : buildingOwner(scope, buildingOfElement.get(element.id)),
        nodes: element.model !== null ? [node] : [],
        slot: null,
      });
    }
    return claims;
  }

  function buildingOwner(
    scope: string,
    building: string | undefined,
  ): string | null {
    return building === undefined ? null : `building:${scope}/${building}`;
  }

  /*
   * Per-slot claims for instanced sets, and the sets that did not fit.
   *
   * Sets are considered in ascending id order and a set is addressed only while
   * the running total stays inside the bound, so whether one set's slots are
   * addressed never depends on how the caller ordered the array. A set that does
   * not fit keeps its set-level colour and is listed in `unaddressed`.
   */
  function collectSlotClaims(
    subject: IAutoMovieRenderSubject,
    entities: number,
  ): ICollectSlotClaimsResult {
    const claims: IClaim[] = [];
    const unaddressed: IAutoMovieSemanticMaskGap[] = [];
    let total: number = entities;
    for (const instanceSet of [...(subject.instanceSets ?? [])].sort(
      (
        left: IAutoMovieCompiledInstanceSet,
        right: IAutoMovieCompiledInstanceSet,
      ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
    )) {
      if (total + instanceSet.count > AutoMovieEngineSemanticMaskMaxEntries) {
        unaddressed.push({
          instanceSet: instanceSet.id,
          slots: instanceSet.count,
          reason: `addressing ${instanceSet.count} slots would take the mask past its bounded maximum of ${AutoMovieEngineSemanticMaskMaxEntries} entries`,
          remedy: `split "${instanceSet.id}" into smaller sets, or read per-slot identity from the compiled instance runtime instead of the mask`,
        });
        continue;
      }
      total += instanceSet.count;
      for (let index: number = 0; index < instanceSet.count; ++index)
        claims.push({
          id: `instance-slot:${instanceSet.id}#${index}`,
          kind: "instance-slot",
          label: null,
          owner: `instance-set:${instanceSet.id}`,
          nodes: [],
          slot: { instanceSet: instanceSet.id, index },
        });
    }
    return { claims, unaddressed };
  }

  interface IDeriveSemanticMaskSlots {
    claims: IClaim[];
    unaddressed: IAutoMovieSemanticMaskGap[];
  }

  interface ICollectSlotClaimsResult {
    claims: IClaim[];
    unaddressed: IAutoMovieSemanticMaskGap[];
  }

  /*
   * Refuse unknown or missing fields before canonical projection can erase them.
   */
  function verifySemanticMaskSchema(mask: IAutoMovieSemanticMask): void {
    exactSemanticMaskKeys(
      mask,
      ["version", "protocol", "background", "entries", "unaddressed", "digest"],
      "mask",
    );
    for (const [index, entry] of mask.entries.entries()) {
      exactSemanticMaskKeys(
        entry,
        ["id", "kind", "label", "color", "owner", "nodes", "slot"],
        `entry ${index}`,
      );
      if (entry.slot !== null)
        exactSemanticMaskKeys(
          entry.slot,
          ["instanceSet", "index"],
          `entry ${index} slot`,
        );
    }
    for (const [index, gap] of mask.unaddressed.entries())
      exactSemanticMaskKeys(
        gap,
        ["instanceSet", "slots", "reason", "remedy"],
        `gap ${index}`,
      );
  }

  /*
   * Compare one semantic record's complete key set without normalizing it.
   */
  function exactSemanticMaskKeys(
    value: object,
    expected: readonly string[],
    name: string,
  ): void {
    const actual: string[] = Object.keys(value).sort(
      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
    );
    const canonical: string[] = [...expected].sort(
      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
    );
    if (
      actual.length !== canonical.length ||
      actual.some(
        (key: string, index: number): boolean => key !== canonical[index],
      )
    )
      invalidSemanticMask(
        `semantic mask ${name} keys are invalid; expected ${canonical.join(", ")}`,
      );
  }

  /*
   * Raise one typed current-schema refusal.
   */
  function invalidSemanticMask(message: string): never {
    throw new AutoMovieEngineSemanticMaskVerificationError("invalid", message);
  }
}
