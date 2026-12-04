import {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieFormationBounds,
  IAutoMovieFormationDesign,
  IAutoMovieFormationSlot,
  IAutoMovieInstanceSlot,
  IAutoMovieModel,
  IAutoMovieVector3,
  type AutoMovieFormationCapability,
  type IAutoMovieCompiledFormationHero,
  type IAutoMovieCompiledFormationLod,
  type IAutoMovieCompiledInstanceSet,
  type IAutoMovieCompiledPopulationRepresentation,
  type IAutoMovieCreateCompiledSlotSummary,
  type IAutoMovieCreateSourceOracle,
  type IAutoMovieFormationGrounding,
  type IAutoMovieFormationLayout,
  type IAutoMovieInstancePrototypeChoices,
  type IAutoMovieInstanceSetDesign,
  type IAutoMovieInstanceSetLayout,
  type IAutoMovieInstanceSetPlacement,
  type IAutoMovieInstanceVariation,
  type IAutoMovieMaterializeCompiledFormation,
  type IAutoMovieMaterializeCompiledFormationInventory,
  type IAutoMovieMaterializeCompiledInstanceSet,
  type IAutoMovieMaterializeCompiledInstanceSetInventory,
  type IAutoMovieModelLod,
  type IAutoMoviePlacementSummary,
  type IAutoMovieQuaternion,
  type IAutoMovieSelectInstancePrototype,
  type IAutoMovieSourceOracle,
  type IAutoMovieSummarizeCompiledSlotChunks,
  type IAutoMovieWorldRoute,
  type IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { productionRuntimeModelId } from "../internal/production-model/productionRuntimeModelId";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { readSurfaceGround } from "../internal/surface-ground/prepareSurfaceGround";
import { prepareReadGroundHeight } from "../internal/world-surface-height/prepareReadGroundHeight";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineFormationChunkSize } from "./AutoMovieEngineFormationChunkSize";
import { AutoMovieEngineInstanceChunkSize } from "./AutoMovieEngineInstanceChunkSize";
import { AutoMovieEnginePopulationFormation } from "./AutoMovieEnginePopulationFormation";

/** Public operations for Auto Movie Engine Population Runtime. */
export namespace AutoMovieEnginePopulationRuntime {
  /**
   * Regenerate one exact member of a compiled formation in constant memory.
   *
   * The compiled record is what a viewer draws and what a shot source is
   * handed, so a member is regenerated from it rather than from the design
   * beside it. It carries the terrain snapshot the builder placed the unit on,
   * which a design record does not: a member asked of the design stands at its
   * anchor's height, and the same member drawn from the compiled record stands
   * on the rise under it. The only thing the record spells differently from a
   * design is a hero, which is a promoted slot rather than an override.
   *
   * The identity law is not restated here. This and {@link formationSlot} for a
   * grounded design both hand the slot's actor and position to
   * {@link formationSlotRecord}, which names the hero actor or the slot-derived
   * node and carries the base model, the designed heading and the seeded motion
   * phase. A test pins the two answers equal for every slot of a compiled
   * formation.
   */
  export function compiledFormationSlot(
    formation: IAutoMovieCompiledFormation,
    slot: number,
  ): IAutoMovieFormationSlot {
    return AutoMovieEnginePopulationFormation.formationSlotRecord(formation, slot, {
      actor:
        formation.heroes.find(
          (hero: IAutoMovieCompiledFormationHero): boolean => hero.slot === slot,
        )?.actor ?? null,
      position: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
    });
  }

  /** Prepare repeated placement of slots of one compiled formation. */
  export function prepareCompiledFormationSlot(
    formation: IAutoMovieCompiledFormation,
    position: (slot: number) => IAutoMovieVector3 =
      AutoMovieEnginePopulationFormation.prepareFormationSlotPosition(
        formation,
      ),
  ): (slot: number) => IAutoMovieFormationSlot {
    const heroes = new Map<number, string>();
    for (const hero of formation.heroes)
      if (!Number.isNaN(hero.slot) && !heroes.has(hero.slot))
        heroes.set(hero.slot, hero.actor);
    return (slot) => AutoMovieEnginePopulationFormation.formationSlotRecord(
      formation,
      slot,
      {
        actor: heroes.get(slot) ?? null,
        position: position(slot),
      },
    );
  }

  /**
   * Content digest for one LOD tier's model group reference.
   *
   * An absent group hashes a marker naming the missing reference. A group that
   * cannot be canonically encoded hashes a distinct marker naming the
   * unencodable reference, rather than letting the encoding refusal discard the
   * complete compiled population. Neither marker certifies model content or
   * validity; callers own admission of their model inventory.
   *
   * The digest is the SHA-256 of canonical JSON v2 computed without a Node
   * built-in, equal to the Node builder's digest of the same canonical bytes.
   * Shared by the compiled formation and instance-set kernels;
   * package-private.
   */
  export function compiledLodModelDigest(
    models: ReadonlyMap<string, IAutoMovieModel>,
    id: string,
  ): string {
    const model: IAutoMovieModel | undefined = models.get(id);
    if (model === undefined)
      return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize({ id, missing: true }),
      );
    try {
      return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(model),
      );
    } catch {
      return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize({ id, unencodable: true }),
      );
    }
  }

  /** Create a call-owned bounds and running-mean fold for ascending slot points. */
  export function createCompiledSlotSummary(): IAutoMovieCreateCompiledSlotSummary.IResult {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
    const centroid: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let seen: number = 0;
    return {
      add: (point: IAutoMovieVector3): void => {
        min.x = Math.min(min.x, point.x);
        min.y = Math.min(min.y, point.y);
        min.z = Math.min(min.z, point.z);
        max.x = Math.max(max.x, point.x);
        max.y = Math.max(max.y, point.y);
        max.z = Math.max(max.z, point.z);
        ++seen;
        centroid.x = centroid.x * ((seen - 1) / seen) + point.x / seen;
        centroid.y = centroid.y * ((seen - 1) / seen) + point.y / seen;
        centroid.z = centroid.z * ((seen - 1) / seen) + point.z / seen;
      },
      finish: (): ICreateCompiledSlotSummaryFinishResult => ({
        bounds: { min, max },
        centroid,
      }),
    };
  }

  /**
   * Prepare one compact instance set's deterministic laws and return a reader
   * that regenerates one member by slot.
   *
   * A grid, lattice, scatter or explicit member is laid out in the set's local
   * frame and turned by the set's heading about its anchor. A route member
   * takes its ground-plan point from the route snapshot, spaced by arc length
   * and pushed sideways by its seeded jitter, and stands at the anchor's
   * height. A scatter disk with a ground rule reads the placed world's height
   * at each slot and adds the authored anchor Y offset. Scale, palette, traits,
   * prototype, rotation and visibility are drawn from the set seed and the
   * slot, each under its own salt, and an explicit block overrides what it
   * states. A set that declares no prototype table, no lattice or explicit
   * layout, no per-axis scale, no rotation range and no visibility probability
   * keeps its original output, which names no prototype.
   *
   * The compiled instance-set kernel measures chunk bounds through this
   * function, the shot-source oracle answers `instanceSlot` through it, and a
   * subject description and the viewer regenerate members through it, so a
   * member asked for while a shot compiles, described in a review, or drawn is
   * the member the compiled set regenerates. The input is the compiled shape
   * for that reason: reading a compiled set as a design once counted its
   * default prototype twice.
   *
   * It throws for a slot outside the set, a missing or mismatched route
   * snapshot, a route without positive length, an explicit block missing the
   * slot, an explicit prototype no choice names, or a slot without a palette
   * colour. Compilation regenerates every slot through here. Consumers
   * preserving the compiled laws and route snapshot reproduce that admitted
   * state. Route placement uses temporary storage proportional to waypoint
   * count.
   */
  export function prepareInstanceSlot(
    instanceSet: IAutoMovieInstanceSetPlacement,
  ): (slot: number) => IAutoMovieInstanceSlot {
    const seeded: (slot: number) => IAutoMovieQuaternion =
      prepareSeededInstanceRotation(instanceSet);
    const radians: number = (instanceSet.facingDeg * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    const facing = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      instanceSet.facingDeg,
    );
    const ground =
      instanceSet.layout.kind === "scatter" && instanceSet.layout.ground !== undefined
        ? readSurfaceGround.prepareSurfaceGround({
            height: instanceSet.layout.ground,
          })
        : undefined;
    const prototype = prepareSelectInstancePrototype(instanceSet);
    const point = prepareLocalInstancePoint(instanceSet);
    return (slot: number): IAutoMovieInstanceSlot =>
      readInstanceSlot(
        instanceSet,
        seeded,
        cosine,
        sine,
        facing,
        ground,
        prototype,
        point,
        slot,
      );
  }

  /**
   * Compile every formation of a production into its compact runtime record.
   *
   * Records are keyed by formation id and inserted in code-unit order of that
   * id, so the inventory and every artifact that serializes it are the same
   * whatever order the designs were read in. Each formation is compiled against
   * the same model groups, radii and terrain, which is what makes a unit
   * compiled here the unit a shot compiled from the same inputs would hold.
   */
  export function materializeCompiledFormationInventory(
    props: IAutoMovieMaterializeCompiledFormationInventory.IProps,
  ): Readonly<Record<string, IAutoMovieCompiledFormation>> {
    return Object.fromEntries(
      [...props.formations]
        .sort(
          (
            [left]: [string, IAutoMovieFormationDesign],
            [right]: [string, IAutoMovieFormationDesign],
          ): number => AutoMovieEngineText.compareCodeUnits(left, right),
        )
        .map(
          ([id, formation]: [string, IAutoMovieFormationDesign]): [
            string,
            IAutoMovieCompiledFormation,
          ] => [
            id,
            materializeCompiledFormation({
              formation,
              models: props.models,
              projectionRadii: props.projectionRadii,
              surfaces: props.surfaces,
            }),
          ],
        ),
    );
  }

  /**
   * Compile one world instance set into its compact runtime without expanding
   * it.
   *
   * The record keeps the placement and variation laws, the route snapshot a
   * route layout follows, one bounds and centroid per chunk of
   * {@link AutoMovieEngineInstanceChunkSize} slots, the representation tiers and
   * measured or fallback radius of the base model group and every declared
   * prototype, and a digest of every other field. A declared prototype table is
   * compiled with the base group's default first, which is the choice list
   * every member is regenerated against afterwards.
   *
   * Bounds are measured by regenerating each slot through {@link prepareInstanceSlot},
   * so a member whose route is missing or has no length refuses compilation
   * instead of producing a set no consumer can regenerate. Member radii are
   * supplied host estimates that this kernel does not verify against geometry;
   * missing estimates use the base then 0.5m. The digest is SHA-256 over
   * canonical JSON v2 computed without a Node built-in, equal to the Node
   * builder's digest of the same canonical bytes.
   */
  export function materializeCompiledInstanceSet(
    props: IAutoMovieMaterializeCompiledInstanceSet.IProps,
  ): IAutoMovieCompiledInstanceSet {
    const instanceSet: IAutoMovieInstanceSetDesign = props.instanceSet;
    const layout: IAutoMovieInstanceSetLayout = instanceSet.layout;
    const models: ReadonlyMap<string, IAutoMovieModel> =
      props.models ?? new Map<string, IAutoMovieModel>();
    const projectionRadii: ReadonlyMap<string, number> =
      props.projectionRadii ?? new Map<string, number>();
    const route: IAutoMovieWorldRoute | null =
      layout.kind === "along-route"
        ? (props.world.routes.find(
            (candidate: IAutoMovieWorldRoute): boolean =>
              candidate.id === layout.route,
          ) ?? null)
        : null;
    const placement: IAutoMovieInstanceSetPlacement = {
      id: instanceSet.id,
      count: instanceSet.count,
      model: instanceSet.model,
      layout,
      route,
      anchor: instanceSet.anchor,
      facingDeg: instanceSet.facingDeg,
      seed: instanceSet.seed,
      variation: instanceSet.variation,
      ...(instanceSet.prototypes === undefined
        ? {}
        : {
            prototypes: [
              { id: "default", model: instanceSet.model, weight: 1 },
              ...instanceSet.prototypes,
            ],
          }),
    };
    const slotOf: (slot: number) => IAutoMovieInstanceSlot =
      prepareInstanceSlot(placement);
    function position(slot: number): IAutoMovieVector3 {
      return slotOf(slot).position;
    }
    const measured: IAutoMovieSummarizeCompiledSlotChunks.IResult =
      summarizeCompiledSlotChunks(
        instanceSet.count,
        AutoMovieEngineInstanceChunkSize,
        position,
      );
    const chunks: typeof measured.chunks = measured.chunks;
    const summary: typeof measured.summary = measured.summary;
    function compilePrototype(
      prototype: IMaterializeCompiledInstanceSetCompilePrototype,
    ): IMaterializeCompiledInstanceSetCompilePrototypeResult {
      const representation: IMaterializeCompiledInstanceSetRepresentation =
        compiledPopulationRepresentation({
          model: prototype.model,
          tiers: prototype.lod ?? [],
          models,
          projectionRadii,
        });
      return {
        id: prototype.id,
        model: prototype.model,
        weight: prototype.weight,
        lod: representation.lod,
        projectionRadius: representation.projectionRadius,
      };
    }
    const defaultPrototype: IMaterializeCompiledInstanceSetDefaultPrototype =
      compilePrototype({
        id: "default",
        model: instanceSet.model,
        weight: 1,
        lod: instanceSet.lod,
      });
    const prototypes: IMaterializeCompiledInstanceSetPrototype[] | undefined =
      instanceSet.prototypes === undefined
        ? undefined
        : [defaultPrototype, ...instanceSet.prototypes.map(compilePrototype)];
    const core: IMaterializeCompiledInstanceSetCore = {
      version: 1 as const,
      id: instanceSet.id,
      count: instanceSet.count,
      model: instanceSet.model,
      ...(prototypes === undefined ? {} : { prototypes }),
      layout: structuredClone(layout),
      route: route === null ? null : structuredClone(route),
      anchor: structuredClone(instanceSet.anchor),
      facingDeg: instanceSet.facingDeg,
      seed: instanceSet.seed,
      variation: structuredClone(instanceSet.variation),
      ...summary,
      projectionRadius:
        prototypes === undefined
          ? defaultPrototype.projectionRadius
          : Math.max(
              ...prototypes.map(
                (prototype: {
                  lod: IAutoMovieCompiledFormationLod[];
                  projectionRadius: number;
                  id: string;
                  model: string;
                  weight: number;
                }): number => prototype.projectionRadius,
              ),
            ),
      chunks,
      lod: defaultPrototype.lod,
    };
    return {
      ...core,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(core),
      ),
    };
  }

  /**
   * Compile every instance set a world declares into its compact runtime
   * record.
   *
   * Records are keyed by set id and inserted in code-unit order of that id, so
   * the inventory is the same whatever order the world lists its sets in. A
   * world that declares no instance sets compiles to an empty inventory.
   */
  export function materializeCompiledInstanceSetInventory(
    props: IAutoMovieMaterializeCompiledInstanceSetInventory.IProps,
  ): Readonly<Record<string, IAutoMovieCompiledInstanceSet>> {
    return Object.fromEntries(
      [...(props.world.instanceSets ?? [])]
        .sort(
          (
            left: IAutoMovieInstanceSetDesign,
            right: IAutoMovieInstanceSetDesign,
          ): number => AutoMovieEngineText.compareCodeUnits(left.id, right.id),
        )
        .map(
          (
            instanceSet: IAutoMovieInstanceSetDesign,
          ): [string, IAutoMovieCompiledInstanceSet] => [
            instanceSet.id,
            materializeCompiledInstanceSet({
              instanceSet,
              world: props.world,
              models: props.models,
              projectionRadii: props.projectionRadii,
            }),
          ],
        ),
    );
  }

  /**
   * The prototype one instance slot draws, or the explicit one it names.
   *
   * A set with a prototype table draws from it, and a compiled table already
   * starts with the base model's default, counted once. A set without a table
   * draws its base model under the id `default`. An explicit member names its
   * choice outright, and naming one the table lacks refuses. Otherwise the
   * slot's seeded sample, drawn under the prototype salt, is spent across the
   * weights in table order: every choice but the last is tested, and the last
   * is what remains, which is both the weighted answer and the answer when a
   * float residue leaves the sample a hair above the final weight.
   *
   * The instance member regenerator and the structural subject diff both draw
   * through here, so a diff counts a prototype change exactly where a
   * regenerated member changes prototype. The choice returned is the table's
   * own entry, so a caller holding a compiled table reads that entry's tiers.
   * An explicitly empty table throws; only an absent table creates the
   * default.
   */
  export function selectInstancePrototype<Choice extends Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    >>(
    instanceSet: IAutoMovieSelectInstancePrototype.IInstanceSet<Choice>,
    slot: number,
    explicit: string | undefined,
  ): | Choice
    | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight"> {
    return prepareSelectInstancePrototype(instanceSet)(slot, explicit);
  }

  /**
   * Bind the weighted table for repeated slot reads.
   * @internal
   */
  export function prepareSelectInstancePrototype<Choice extends Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    >>(
    instanceSet: IAutoMovieSelectInstancePrototype.IInstanceSet<Choice>,
  ): (
    slot: number,
    explicit: string | undefined,
  ) => Choice | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight"> {
    const choices: readonly (
      | Choice
      | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
    )[] = instancePrototypeChoices(instanceSet);
    if (choices.length === 0) return (): never => {
      throw new Error(
        `Instance set "${instanceSet.id}" has no prototype choices.`,
      );
    };
    const byId = new Map<string, (typeof choices)[number]>();
    for (const choice of choices)
      if (!byId.has(choice.id)) byId.set(choice.id, choice);
    const total: number = choices.reduce(
      (
        sum: number,
        choice:
          | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
          | Choice,
      ): number => sum + choice.weight,
      0,
    );
    return (slot, explicit) => {
      if (explicit !== undefined) {
        const selected = byId.get(explicit);
        if (selected === undefined)
          throw new Error(
            `Instance set "${instanceSet.id}" slot ${slot} references missing prototype "${explicit}".`,
          );
        return selected;
      }
      let sample =
        AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x70726f74) *
        total;
      for (let index = 0; index < choices.length - 1; ++index) {
        const choice = choices[index]!;
        if (sample < choice.weight) return choice;
        sample -= choice.weight;
      }
      return choices.at(-1)!;
    };
  }

  /**
   * Fold each generated slot once into both its chunk and the population
   * summary.
   */
  export function summarizeCompiledSlotChunks(
    count: number,
    chunkSize: number,
    position: (slot: number) => IAutoMovieVector3,
  ): IAutoMovieSummarizeCompiledSlotChunks.IResult {
    const whole: IAutoMovieCreateCompiledSlotSummary.IResult =
      createCompiledSlotSummary();
    const chunks: Array<ISummarizeCompiledSlotChunksChunk> = [];
    for (let start: number = 0; start < count; start += chunkSize) {
      const size: number = Math.min(chunkSize, count - start);
      const chunk: IAutoMovieCreateCompiledSlotSummary.IResult =
        createCompiledSlotSummary();
      for (let slot: number = start; slot < start + size; ++slot) {
        const point: IAutoMovieVector3 = position(slot);
        chunk.add(point);
        whole.add(point);
      }
      chunks.push({
        index: chunks.length,
        start,
        count: size,
        ...chunk.finish(),
      });
    }
    return { chunks, summary: whole.finish() };
  }

  /**
   * Exact bounds and running-mean centroid of one contiguous slot range.
   *
   * Shared by the compiled formation and compiled instance-set kernels, because
   * a chunk summary is one measurement whichever population supplies the
   * points: both visit slots in ascending order and fold the centroid with the
   * same running mean, so their bounds and centroids are the same arithmetic
   * rather than two copies that could drift in the last bit. The fold is the
   * one the builder has always compiled with, so the summaries, and the digests
   * over them, are unchanged by the kernels moving here.
   *
   * Package-private: the engine root does not export it.
   */
  export function summarizeCompiledSlotRange(
    start: number,
    count: number,
    position: (slot: number) => IAutoMovieVector3,
  ): IAutoMoviePlacementSummary {
    const summary: IAutoMovieCreateCompiledSlotSummary.IResult =
      createCompiledSlotSummary();
    for (let slot: number = start; slot < start + count; ++slot) {
      const point: IAutoMovieVector3 = position(slot);
      summary.add(point);
    }
    return summary.finish();
  }

  /**
   * The stable address of one compact instance-set member.
   *
   * An explicit layout member is `instance:<set>:<explicit id>`, the id its
   * author wrote; every other member is `instance:<set>:slot:<slot>` with the
   * slot zero-padded to six digits, so slot order and address order agree up to
   * a million members. The slot is not range-checked here; an explicit layout
   * with no transform for the slot falls back to the slot form.
   *
   * @param set Compiled set the member belongs to.
   * @param slot Zero-based member slot.
   * @returns The member's address.
   */
  export function autoMovieInstanceAddress(
    set: IAutoMovieCompiledInstanceSet,
    slot: number,
  ): string {
    const explicit: IAutoMovieExplicitInstanceTransform | undefined =
      set.layout.kind === "explicit" ? set.layout.transforms[slot] : undefined;
    return explicit === undefined
      ? `instance:${set.id}:slot:${String(slot).padStart(6, "0")}`
      : `instance:${set.id}:${explicit.id}`;
  }

  /**
   * The slot one compact-member address names in a set, or null when it names
   * no member of that set.
   *
   * The inverse of `instanceAddress` for members inside the set: an explicit
   * layout matches its transforms' ids, any other layout parses exactly six
   * digits after `instance:<set>:slot:`. A slot at or past `set.count` is null,
   * so an address left over from a larger revision does not resolve.
   *
   * @param set Compiled set to search.
   * @param address Address to resolve.
   * @returns The zero-based slot, or null.
   */
  export function autoMovieInstanceAddressSlot(
    set: IAutoMovieCompiledInstanceSet,
    address: string,
  ): number | null {
    if (set.layout.kind === "explicit") {
      const slot: number = set.layout.transforms.findIndex(
        (transform: IAutoMovieExplicitInstanceTransform): boolean =>
          `instance:${set.id}:${transform.id}` === address,
      );
      return slot >= 0 && slot < set.count ? slot : null;
    }
    const prefix: string = `instance:${set.id}:slot:`;
    if (!address.startsWith(prefix)) return null;
    const suffix: string = address.slice(prefix.length);
    if (!/^\d{6}$/.test(suffix)) return null;
    const slot: number = Number(suffix);
    return slot < set.count ? slot : null;
  }

  /**
   * Build the deterministic helpers a shot source reads through its build
   * context.
   *
   * A shot source asks where one member of a formation or instance set stands
   * while the builder is still compiling the shot, so the answer has to be the
   * one the compiled runtime holds. Both slot helpers regenerate from the
   * compiled records the source's context carries, never from the designs
   * beside them: a formation member stands on the terrain snapshot its unit was
   * compiled against, and an instance member selects from the compiled
   * prototype table, which already counts the default once. Distance is
   * Euclidean in metres, and ground height is the first world surface under the
   * point or zero over none.
   *
   * An id with no compiled record refuses with a `RangeError` naming it,
   * including an id that only an inherited object property would otherwise
   * answer.
   *
   * The oracle keeps references to the three props, not copies, so it answers
   * from whatever those records hold when each method is called. Slot indices
   * are passed through to the slot regenerators, which own their range checks.
   *
   * @param props.world World whose surfaces answer ground height.
   * @param props.formationRuntime Compiled formations by id.
   * @param props.instanceSetRuntime Compiled instance sets by id.
   * @returns The oracle a shot source's build context exposes.
   */
  export function createAutoMovieSourceOracle(
    props: IAutoMovieCreateSourceOracle.IProps,
  ): IAutoMovieSourceOracle {
    return {
      distance: (
        left: ICreateSourceOracleDistanceLeft,
        right: ICreateSourceOracleDistanceRight,
      ): number =>
        Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z),
      groundHeight: (point: ICreateSourceOracleGroundHeightPoint): number =>
        prepareReadGroundHeight(props.world.surfaces)(point) ?? 0,
      formationSlot: (id: string, slot: number): IAutoMovieFormationSlot => {
        if (Object.hasOwn(props.formationRuntime, id) === false)
          throw new RangeError(`Formation "${id}" is unavailable.`);
        return compiledFormationSlot(props.formationRuntime[id]!, slot);
      },
      instanceSlot: (
        id: string,
      ): ((slot: number) => IAutoMovieInstanceSlot) => {
        if (Object.hasOwn(props.instanceSetRuntime, id) === false)
          throw new RangeError(`Instance set "${id}" is unavailable.`);
        return prepareInstanceSlot(props.instanceSetRuntime[id]!);
      },
    };
  }

  /**
   * The compiled tiers and measured or fallback radius of one population
   * prototype.
   *
   * A formation's anonymous members and each prototype of an instance set are
   * drawn the same way: through the tiers the population design declares, or
   * through one `near` tier of the base model group when it declares none, each
   * bound to its model group digest and runtime model id. The member radius is
   * the largest radius over those tiers, where a tier whose group has no known
   * radius borrows the base group's, and one with neither is half a metre; no
   * member is ever smaller than a centimetre for projection. The kernel does
   * not verify supplied estimates against geometry; the fallback is an estimate
   * for missing geometry, and any enclosure proof belongs to the host.
   *
   * Radii are supplied by the host, which measures its own model groups and
   * adopted proxies, so this reads a table and never inspects geometry.
   *
   * The caller chooses which declared tiers apply: a formation's anonymous
   * batch drops the `hero` tier, which is drawn by named nodes, while an
   * instance set has no heroes and keeps every tier. Shared by both kernels;
   * package-private.
   */
  export function compiledPopulationRepresentation(
    props: IAutoMovieCompiledPopulationRepresentation.IProps,
  ): IAutoMovieCompiledPopulationRepresentation.IResult {
    const lod: IAutoMovieCompiledFormationLod[] = (
      props.tiers.length === 0
        ? [
            {
              tier: "near" as const,
              maxDistance: null,
              model: props.model,
            },
          ]
        : props.tiers
    ).map(
      (item: IAutoMovieModelLod): IAutoMovieCompiledFormationLod => ({
        ...item,
        modelDigest: compiledLodModelDigest(props.models, item.model),
        runtimeModel: productionRuntimeModelId(item.model),
      }),
    );
    return {
      lod,
      projectionRadius: Math.max(
        0.01,
        ...lod.map(
          (item: IAutoMovieCompiledFormationLod): number =>
            props.projectionRadii.get(item.model) ??
            props.projectionRadii.get(props.model) ??
            0.5,
        ),
      ),
    };
  }

  /**
   * The prototype table one instance set draws its members from.
   *
   * A set with a prototype table draws from that table, which in a compiled set
   * already starts with the base model's default, counted once. A set without a
   * table draws only its base model, as one choice with the id `default` and
   * weight 1. The returned array is the set's own table when it has one, so the
   * caller must not mutate it.
   *
   * @param instanceSet Set whose table is read.
   * @returns The choices in table order.
   */
  export function instancePrototypeChoices<Choice extends Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    >>(
    instanceSet: IAutoMovieInstancePrototypeChoices.IInstanceSet<Choice>,
  ): readonly (
    | Choice
    | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
  )[] {
    return (
      instanceSet.prototypes ?? [
        { id: "default", model: instanceSet.model, weight: 1 },
      ]
    );
  }

  /**
   * Compile one formation design into its compact, regenerable runtime record.
   *
   * The record stores what regenerates the members rather than the members: the
   * layout, anchor, heading and seed, one bounds and centroid per chunk of
   * {@link AutoMovieEngineFormationChunkSize} slots with that chunk's anonymous
   * count once heroes are excluded, each hero's promoted base transform, the
   * anonymous representation tiers the design declares, a measured or fallback
   * member radius, a domain-separated motion phase seed, and a digest of every
   * other field.
   *
   * The terrain it snapshots is the part of the world that can be under a
   * member: the surfaces whose ground-plan extent reaches the footprint
   * measured on level ground, in declared order. Relief moves members up and
   * down, never sideways, so that footprint holds on any terrain, and a unit
   * with nothing under it reuses the level pass as its finished summary.
   *
   * Supplied member radius estimates come from the host as a table. The host
   * owns model geometry and any enclosure proof; this kernel does not verify
   * estimates against geometry. Missing tier estimates borrow the base
   * estimate, then 0.5m. The digest is SHA-256 over canonical JSON v2 computed
   * without a Node built-in, equal to the Node builder's digest of the same
   * canonical bytes.
   */
  export function materializeCompiledFormation(
    props: IAutoMovieMaterializeCompiledFormation.IProps,
  ): IAutoMovieCompiledFormation {
    const formation: IAutoMovieFormationDesign = props.formation;
    const grounded: IMaterializeCompiledFormationGrounded = groundFormation(
      formation,
      props.surfaces ?? [],
    );
    const position = AutoMovieEnginePopulationFormation.prepareFormationSlotPosition(
      grounded.formation,
    );
    const heroes: Set<number> = new Set(
      formation.heroOverrides.map(
        (hero: { slot: number; actor: string }): number => hero.slot,
      ),
    );
    const measured: IAutoMovieSummarizeCompiledSlotChunks.IResult =
      summarizeCompiledSlotChunks(
        formation.count,
        AutoMovieEngineFormationChunkSize,
        position,
      );
    const chunks: IMaterializeCompiledFormationChunk[] = measured.chunks.map(
      (
        chunk: (typeof measured.chunks)[number],
      ): {
        bounds: IAutoMovieFormationBounds;
        centroid: IAutoMovieVector3;
        index: number;
        start: number;
        count: number;
        anonymousCount: number;
      } => {
        const { start, count }: { start: number; count: number } = chunk;
        let anonymousCount: number = count;
        for (const slot of heroes)
          if (slot >= start && slot < start + count) --anonymousCount;
        return { ...chunk, anonymousCount };
      },
    );
    const summary: IMaterializeCompiledFormationSummary =
      grounded.footprint ?? measured.summary;
    const representation: IMaterializeCompiledFormationRepresentation =
      compiledPopulationRepresentation({
        model: formation.model,
        tiers: (formation.lod ?? []).filter(
          (item: IAutoMovieModelLod): boolean => item.tier !== "hero",
        ),
        models: props.models ?? new Map<string, IAutoMovieModel>(),
        projectionRadii: props.projectionRadii ?? new Map<string, number>(),
      });
    const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      formation.facingDeg,
    );
    const core: IMaterializeCompiledFormationCore = {
      version: 1 as const,
      id: formation.id,
      count: formation.count,
      anonymousCount: formation.count - formation.heroOverrides.length,
      model: formation.model,
      layout: structuredClone(formation.layout),
      ...(formation.blocks === undefined
        ? {}
        : { blocks: structuredClone(formation.blocks) }),
      anchor: structuredClone(formation.anchor),
      ground: structuredClone(grounded.ground),
      facingDeg: formation.facingDeg,
      seed: formation.seed,
      ...summary,
      projectionRadius: representation.projectionRadius,
      chunks,
      heroes: [...formation.heroOverrides]
        .sort(
          (
            left: { slot: number; actor: string },
            right: { slot: number; actor: string },
          ): number => left.slot - right.slot,
        )
        .map(
          (hero: {
            slot: number;
            actor: string;
          }): {
            slot: number;
            actor: string;
            transform: {
              translation: IAutoMovieVector3;
              rotation: IAutoMovieQuaternion;
              scale: { x: number; y: number; z: number };
            };
          } => ({
            slot: hero.slot,
            actor: hero.actor,
            transform: AutoMovieEngineTransform.of(
              position(hero.slot),
              { ...yaw },
            ),
          }),
        ),
      lod: representation.lod,
      // Phase only. A cycle length compiled here would be a number nothing in the
      // unit produced: cadence is the ground a unit's cues cover, and a seeded
      // period made a halted crowd march in place and a marching one skate.
      phase: {
        seed: AutoMovieEngineMath.mixSeed(formation.seed, 0x70686173),
      },
    };
    return {
      ...core,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(core),
      ),
    };
  }

  /*
   * One member of the set, its seeded rotation read through the set's prepared
   * reader.
   */
  function readInstanceSlot(
    instanceSet: IAutoMovieInstanceSetPlacement,
    seeded: (slot: number) => IAutoMovieQuaternion,
    cosine: number,
    sine: number,
    facing: IAutoMovieQuaternion,
    ground: ((x: number, z: number) => number) | undefined,
    prototype: ReturnType<typeof prepareSelectInstancePrototype>,
    pointAt: ReturnType<typeof prepareLocalInstancePoint>,
    slot: number,
  ): IAutoMovieInstanceSlot {
    if (slot < 0 || slot >= instanceSet.count)
      throw new RangeError(
        `Instance set "${instanceSet.id}" slot ${slot} is outside 0..${instanceSet.count - 1}.`,
      );
    const point: IInstanceSlotPoint = pointAt(slot);
    const scaleSample: number = AutoMovieEngineMath.seededValue(
      instanceSet.seed,
      slot,
      0x7363616c,
    );
    const scale: number = stableInterpolate(
      instanceSet.variation.scale.min,
      instanceSet.variation.scale.max,
      scaleSample,
    );
    const paletteIndex: number = Math.min(
      instanceSet.variation.palette.length - 1,
      Math.floor(
        AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x70616c65) *
          instanceSet.variation.palette.length,
      ),
    );
    const position: IInstanceSlotPosition =
      instanceSet.layout.kind === "along-route"
        ? {
            x: point.x,
            y: instanceSet.anchor.y,
            z: point.z,
          }
        : {
            x: instanceSet.anchor.x + point.x * cosine + point.z * sine,
            y: instanceSet.anchor.y + point.y,
            z: instanceSet.anchor.z - point.x * sine + point.z * cosine,
          };
    if (ground !== undefined) position.y += ground(position.x, position.z);
    const traits: IInstanceSlotTraits = Object.fromEntries(
      instanceSet.variation.traits.map(
        (
          trait: { name: string; min: number; max: number },
          index: number,
        ): [string, number] => [
          trait.name,
          stableInterpolate(
            trait.min,
            trait.max,
            AutoMovieEngineMath.seededValue(
              instanceSet.seed,
              slot,
              index,
              0x74726169,
            ),
          ),
        ],
      ),
    );
    const explicit: IAutoMovieExplicitInstanceTransform | undefined =
      instanceSet.layout.kind === "explicit"
        ? instanceSet.layout.transforms[slot]
        : undefined;
    const palette: string | undefined =
      explicit?.palette ?? instanceSet.variation.palette[paletteIndex];
    if (palette === undefined)
      throw new RangeError(
        `Instance set "${instanceSet.id}" slot ${slot} has an empty palette.`,
      );
    const legacy: boolean =
      instanceSet.prototypes === undefined &&
      instanceSet.layout.kind !== "lattice" &&
      instanceSet.layout.kind !== "explicit" &&
      instanceSet.variation.scale3 === undefined &&
      instanceSet.variation.rotationDeg === undefined &&
      instanceSet.variation.visibleProbability === undefined;
    const selected: Pick<
      IAutoMovieCompiledInstancePrototype,
      "id" | "model" | "weight"
    > = prototype(slot, explicit?.prototype);
    const base: IInstanceSlotBase = {
      slot,
      node:
        explicit === undefined
          ? `instance:${instanceSet.id}:slot:${String(slot).padStart(6, "0")}`
          : `instance:${instanceSet.id}:${explicit.id}`,
      model: selected.model,
      position,
      facingDeg: instanceSet.facingDeg,
      scale,
      palette,
      traits: { ...traits, ...explicit?.traits },
    };
    if (legacy) return base;
    const scale3: IAutoMovieVector3 =
      explicit?.scale ??
      (instanceSet.variation.scale3 === undefined
        ? { x: scale, y: scale, z: scale }
        : {
            x: stableInterpolate(
              instanceSet.variation.scale3.min.x,
              instanceSet.variation.scale3.max.x,
              AutoMovieEngineMath.seededValue(
                instanceSet.seed,
                slot,
                0x73637878,
              ),
            ),
            y: stableInterpolate(
              instanceSet.variation.scale3.min.y,
              instanceSet.variation.scale3.max.y,
              AutoMovieEngineMath.seededValue(
                instanceSet.seed,
                slot,
                0x73637979,
              ),
            ),
            z: stableInterpolate(
              instanceSet.variation.scale3.min.z,
              instanceSet.variation.scale3.max.z,
              AutoMovieEngineMath.seededValue(
                instanceSet.seed,
                slot,
                0x73637a7a,
              ),
            ),
          });
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        facing,
        explicit?.rotation ?? seeded(slot),
      ),
    );
    return {
      ...base,
      prototype: selected.id,
      rotation,
      scale3,
      visible:
        explicit?.visible ??
        (instanceSet.variation.visibleProbability === undefined ||
          AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x76697369) <
            instanceSet.variation.visibleProbability),
    };
  }

  interface ICreateCompiledSlotSummaryFinishResult {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
  }

  /*
   * Prepare the seeded XYZ Euler offset applied after the set heading, or
   * identity, by slot.
   */
  function prepareSeededInstanceRotation(
    instanceSet: IAutoMovieInstanceSetPlacement,
  ): (slot: number) => IAutoMovieQuaternion {
    const ranges: ISeededInstanceRotationRanges | undefined =
      instanceSet.variation.rotationDeg;
    if (ranges === undefined) return AutoMovieEngineQuaternion.identity;
    const fromEuler: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareFromEuler
    > = AutoMovieEngineQuaternion.prepareFromEuler();
    return (slot: number): IAutoMovieQuaternion =>
      fromEuler({
        x: stableInterpolate(
          ranges.x.min,
          ranges.x.max,
          AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x726f7478),
        ),
        y: stableInterpolate(
          ranges.y.min,
          ranges.y.max,
          AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x726f7479),
        ),
        z: stableInterpolate(
          ranges.z.min,
          ranges.z.max,
          AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x726f747a),
        ),
        order: "XYZ",
      });
  }

  /*
   * One member's point before the set heading is applied.
   *
   * Local layouts answer in the set frame. A route answers in the world ground
   * plan, because the route snapshot is already there, so its heading and anchor
   * translation are skipped by the caller.
   */
  function prepareLocalInstancePoint(
    instanceSet: IAutoMovieInstanceSetPlacement,
  ): (slot: number) => ILocalInstancePointResult {
    const { layout } = instanceSet;
    return layout.kind === "along-route"
      ? prepareRoutePoint(instanceSet, layout)
      : (slot) => localInstancePoint(instanceSet, layout, slot);
  }

  function localInstancePoint(
    instanceSet: IAutoMovieInstanceSetPlacement,
    layout: Exclude<IAutoMovieInstanceSetLayout, { kind: "along-route" }>,
    slot: number,
  ): ILocalInstancePointResult {
    if (layout.kind === "grid") {
      const row: number = Math.floor(slot / layout.columns);
      const column: number = slot % layout.columns;
      return {
        x: (column - (layout.columns - 1) / 2) * layout.spacing.x,
        y: 0,
        z: row * layout.spacing.z,
      };
    }
    if (layout.kind === "scatter") {
      const radius: number =
        Math.sqrt(
          AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x72616469),
        ) * layout.radius;
      const angle: number =
        AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x616e676c) *
        Math.PI *
        2;
      return {
        x: Math.cos(angle) * radius,
        y: 0,
        z: Math.sin(angle) * radius,
      };
    }
    if (layout.kind === "lattice") {
      const perLayer: number = layout.rows * layout.columns;
      const layer: number = Math.floor(slot / perLayer);
      const within: number = slot % perLayer;
      const row: number = Math.floor(within / layout.columns);
      const column: number = within % layout.columns;
      return {
        x: (column - (layout.columns - 1) / 2) * layout.spacing.x,
        y: layer * layout.spacing.y,
        z: row * layout.spacing.z,
      };
    }
    const transform: IAutoMovieExplicitInstanceTransform = layout.transforms[slot];
    if (transform === undefined)
      throw new Error(
        `Instance set "${instanceSet.id}" slot ${slot} has no explicit transform.`,
      );
    return transform.translation;
  }

  function prepareRoutePoint(
    instanceSet: IAutoMovieInstanceSetPlacement,
    layout: Extract<IAutoMovieInstanceSetLayout, { kind: "along-route" }>,
  ): (slot: number) => ILocalInstancePointResult {
    const route: IAutoMovieWorldRoute | null = instanceSet.route;
    if (route === null || route.id !== layout.route || route.waypoints.length < 2) return (): never => {
      throw new Error(
        `Instance set "${instanceSet.id}" references unavailable route "${layout.route}".`,
      );
    };
    const segments = route.waypoints.slice(1).map((right, index) => {
      const left = route.waypoints[index]!;
      const dx = right.x - left.x;
      const dz = right.z - left.z;
      return { left, dx, dz, length: Math.hypot(dx, dz) };
    });
    const total = segments.reduce((sum, segment) => sum + segment.length, 0);
    if (total <= 0) return (): never => {
      throw new RangeError(
        `Instance set "${instanceSet.id}" route "${layout.route}" must have non-zero length.`,
      );
    };
    const prefix = segments.slice(0, -1);
    const last = segments.at(-1)!;
    return (slot) => {
      let remaining = ((slot + 0.5) / instanceSet.count) * total;
      let segment = last;
      for (const candidate of prefix) {
        if (remaining <= candidate.length) {
          segment = candidate;
          break;
        }
        remaining -= candidate.length;
      }
      const { left, dx, dz, length } = segment;
      const ratio = Math.min(1, remaining / length);
      const jitter =
        (AutoMovieEngineMath.seededValue(instanceSet.seed, slot, 0x6a697474) * 2 - 1) *
        layout.lateralJitter;
      return {
        x: left.x + dx * ratio - (dz / length) * jitter,
        y: 0,
        z: left.z + dz * ratio + (dx / length) * jitter,
      };
    };
  }

  /*
   * Interpolate one seeded sample between an authored range's ends.
   */
  function stableInterpolate(from: number, to: number, ratio: number): number {
    return from * (1 - ratio) + to * ratio;
  }

  interface IInstanceSlotPoint {
    x: number;
    y: number;
    z: number;
  }

  interface IInstanceSlotPosition {
    x: number;
    y: number;
    z: number;
  }

  interface IInstanceSlotTraits {
    [k: string]: number;
  }

  interface IInstanceSlotBasePosition {
    x: number;
    y: number;
    z: number;
  }

  interface IInstanceSlotBaseTraits {
    [x: string]: number;
  }

  interface ISeededInstanceRotationRangesX {
    min: number;
    max: number;
  }

  interface ISeededInstanceRotationRangesY {
    min: number;
    max: number;
  }

  interface ISeededInstanceRotationRangesZ {
    min: number;
    max: number;
  }

  interface ILocalInstancePointResult {
    x: number;
    y: number;
    z: number;
  }

  interface IInstanceSlotBase {
    slot: number;
    node: string;
    model: string;
    position: IInstanceSlotBasePosition;
    facingDeg: number;
    scale: number;
    palette: string;
    traits: IInstanceSlotBaseTraits;
  }

  interface ISeededInstanceRotationRanges {
    x: ISeededInstanceRotationRangesX;
    y: ISeededInstanceRotationRangesY;
    z: ISeededInstanceRotationRangesZ;
  }

  interface IMaterializeCompiledInstanceSetCompilePrototype {
    id: string;
    model: string;
    weight: number;
    lod?: IAutoMovieModelLod[] | undefined;
  }

  interface IMaterializeCompiledInstanceSetCompilePrototypeResult {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
    id: string;
    model: string;
    weight: number;
  }

  interface IMaterializeCompiledInstanceSetRepresentation {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
  }

  interface IMaterializeCompiledInstanceSetDefaultPrototype {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
    id: string;
    model: string;
    weight: number;
  }

  interface IMaterializeCompiledInstanceSetPrototype {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
    id: string;
    model: string;
    weight: number;
  }

  interface IMaterializeCompiledInstanceSetCoreChunk {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
    index: number;
    start: number;
    count: number;
  }

  interface IMaterializeCompiledInstanceSetCorePrototype {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
    id: string;
    model: string;
    weight: number;
  }

  interface IMaterializeCompiledInstanceSetCore {
    projectionRadius: number;
    chunks: IMaterializeCompiledInstanceSetCoreChunk[];
    lod: IAutoMovieCompiledFormationLod[];
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
    layout: IAutoMovieInstanceSetLayout;
    route: IAutoMovieWorldRoute | null;
    anchor: IAutoMovieVector3;
    facingDeg: number;
    seed: number;
    variation: IAutoMovieInstanceVariation;
    prototypes?: IMaterializeCompiledInstanceSetCorePrototype[] | undefined;
    version: 1;
    id: string;
    count: number;
    model: string;
  }

  interface ISummarizeCompiledSlotChunksChunk {
    index: number;
    start: number;
    count: number;
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
  }

  interface ICreateSourceOracleDistanceLeft {
    x: number;
    y: number;
    z: number;
  }

  interface ICreateSourceOracleDistanceRight {
    x: number;
    y: number;
    z: number;
  }

  interface ICreateSourceOracleGroundHeightPoint {
    x: number;
    z: number;
  }

  /*
   * Bind one formation to the terrain its members stand on.
   *
   * The snapshot is the surfaces whose extent reaches the formation's own
   * footprint, in declared order. Reaching is decided on the ground plan alone: a
   * surface whose XZ extent misses the footprint box cannot be under any member,
   * so dropping it is sound, and keeping the rest whole is what lets a consumer
   * answer heights from the compiled record without the world beside it.
   *
   * The footprint is measured with no terrain, which is exactly right: relief
   * moves members up and down, never sideways, so the ground plan is the same
   * before and after. That flat pass is also the finished summary whenever
   * nothing relieves it, so a production on level ground pays for no extra work.
   */
  function groundFormation(
    formation: IAutoMovieFormationDesign,
    surfaces: readonly IAutoMovieWorldSurface[],
  ): IGroundFormationResult {
    const flat: IGroundFormationFlat = { ...formation, ground: [] };
    const footprint: IGroundFormationFootprint = summarizeCompiledSlotRange(
      0,
      formation.count,
      AutoMovieEnginePopulationFormation.prepareFormationSlotPosition(flat),
    );
    const ground: IAutoMovieWorldSurface[] = surfaces.filter(
      (surface: IAutoMovieWorldSurface): boolean =>
        reachesFootprint(surface.polygon, footprint.bounds),
    );
    return ground.length === 0
      ? { formation: flat, ground: [], footprint }
      : { formation: { ...formation, ground }, ground, footprint: null };
  }

  /*
   * Does a surface footprint's XZ extent reach a formation's XZ extent?
   */
  function reachesFootprint(
    polygon: IAutoMovieWorldSurface["polygon"],
    bounds: IAutoMovieCompiledFormation["bounds"],
  ): boolean {
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const point of polygon) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    }
    return (
      minX <= bounds.max.x &&
      maxX >= bounds.min.x &&
      minZ <= bounds.max.z &&
      maxZ >= bounds.min.z
    );
  }

  interface IMaterializeCompiledFormationGrounded {
    formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
    ground: IAutoMovieWorldSurface[];
    footprint: IAutoMoviePlacementSummary | null;
  }

  interface IMaterializeCompiledFormationChunk {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
    index: number;
    start: number;
    count: number;
    anonymousCount: number;
  }

  interface IMaterializeCompiledFormationSummary {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
  }

  interface IMaterializeCompiledFormationRepresentation {
    lod: IAutoMovieCompiledFormationLod[];
    projectionRadius: number;
  }

  interface IMaterializeCompiledFormationCoreChunk {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
    index: number;
    start: number;
    count: number;
    anonymousCount: number;
  }

  interface IMaterializeCompiledFormationCoreHeroeTransformScale {
    x: number;
    y: number;
    z: number;
  }

  interface IMaterializeCompiledFormationCorePhase {
    seed: number;
  }

  interface IGroundFormationResult {
    formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
    ground: IAutoMovieWorldSurface[];
    /*
     * The finished summary, or null when terrain still has to relieve it.
     */
    footprint: IAutoMoviePlacementSummary | null;
  }

  interface IGroundFormationFlatHeroOverride {
    slot: number;
    actor: string;
  }

  interface IGroundFormationFootprint {
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
  }

  interface IMaterializeCompiledFormationCoreHeroeTransform {
    translation: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IMaterializeCompiledFormationCoreHeroeTransformScale;
  }

  interface IGroundFormationFlat {
    ground: never[];
    id: string;
    model: string;
    count: number;
    layout: IAutoMovieFormationLayout;
    anchor: IAutoMovieVector3;
    facingDeg: number;
    seed: number;
    capabilities: AutoMovieFormationCapability[];
    heroOverrides: Array<IGroundFormationFlatHeroOverride>;
  }

  interface IMaterializeCompiledFormationCoreHeroe {
    slot: number;
    actor: string;
    transform: IMaterializeCompiledFormationCoreHeroeTransform;
  }

  interface IMaterializeCompiledFormationCore {
    projectionRadius: number;
    chunks: IMaterializeCompiledFormationCoreChunk[];
    heroes: IMaterializeCompiledFormationCoreHeroe[];
    lod: IAutoMovieCompiledFormationLod[];
    phase: IMaterializeCompiledFormationCorePhase;
    bounds: IAutoMovieFormationBounds;
    centroid: IAutoMovieVector3;
    version: 1;
    id: string;
    count: number;
    anonymousCount: number;
    model: string;
    layout: IAutoMovieFormationLayout;
    blocks?: IAutoMovieFormationDesign["blocks"];
    anchor: IAutoMovieVector3;
    ground: IAutoMovieWorldSurface[];
    facingDeg: number;
    seed: number;
  }
}
