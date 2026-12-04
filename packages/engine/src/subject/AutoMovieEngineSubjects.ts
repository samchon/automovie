import {
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltSpace,
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieFormationSubjectReviewDescription,
  IAutoMovieInstanceSlot,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectBox,
  IAutoMovieSubjectChange,
  IAutoMovieSubjectDescription,
  IAutoMovieSubjectDiffFanout,
  IAutoMovieSubjectReviewUnit,
  IAutoMovieSubjectReviewViewpoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieCurrentSubjectReviewObservation,
  type IAutoMovieDescribeSubject,
  type IAutoMovieSubjectContribution,
  type IAutoMovieSubjectDiff,
  type IAutoMovieSubjectMemberSummary,
  type IAutoMovieSubjectReviewCoverage,
  type IAutoMovieSubjectReviewCurrentContext,
  type IAutoMovieSubjectReviewTarget,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineSubjectDiffDefaultTolerance } from "../constants/AutoMovieEngineSubjectDiffDefaultTolerance";
import { AutoMovieEngineSubjectMemberSampleLimit } from "../constants/AutoMovieEngineSubjectMemberSampleLimit";
import { AutoMovieEngineFraming } from "../film/AutoMovieEngineFraming";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEnginePopulationRuntime } from "../populationRuntime/AutoMovieEnginePopulationRuntime";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineSubjectDescriber } from "./AutoMovieEngineSubjectDescriber";
import { subjectMaterials } from "../internal/subject-geometry/subjectMaterials";
import { subjectPlacedBounds } from "../internal/subject-geometry/subjectPlacedBounds";

/** Address, describe, compare and compose subjects in compiled shots. */
export namespace AutoMovieEngineSubjects {
  /**
   * Return the stable address for a subject kind and its ids, as subject
   * description and diff spell it: `prototype:<model>`,
   * `prototype-part:<model>/<part>`, `element:<node>`,
   * `element-part:<node>/<part>`, `instance-set:<set>`,
   * `space:<environment>/<space>` and `building:<environment>/<building>`.
   * Ids are inserted verbatim and not escaped, so an id containing `/` can
   * make two subjects of one kind spell the same address.
   *
   * @param subject The subject kind followed by the ids that name it, in the
   *   order the address spells them.
   * @returns The subject's address.
   */
  export function address(...subject: AddressParts): string {
    return `${subject[0]}:${subject.slice(1).join("/")}`;
  }

  /** A subject kind followed by the ids that name it. */
  export type AddressParts =
    | [kind: "prototype", model: string]
    | [kind: "prototype-part", model: string, part: string]
    | [kind: "element", node: string]
    | [kind: "element-part", node: string, part: string]
    | [kind: "instance-set", set: string]
    | [kind: "space", environment: string, space: string]
    | [kind: "building", environment: string, building: string];

  /** Page subject member addresses in render-id order. */
  export function memberSummary(
    ids: readonly string[],
    offset: number,
  ): IAutoMovieSubjectMemberSummary {
    const sorted: string[] = [...ids].sort(
      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
    );
    const start: number = Math.min(offset, sorted.length);
    const items: string[] = sorted.slice(
      start,
      start + AutoMovieEngineSubjectMemberSampleLimit,
    );
    return {
      total: sorted.length,
      offset: start,
      items,
      omitted: sorted.length - items.length,
    };
  }

  /** Index model parts by their complete prototype-part address. */
  export function createPartIndex(
    models: ReadonlyMap<string, IAutoMovieModel>,
  ): (modelId: string, address: string) => IAutoMovieModelPart | undefined {
    const indexes: Map<string, Map<string, IAutoMovieModelPart>> = new Map();
    return (
      modelId: string,
      address: string,
    ): IAutoMovieModelPart | undefined => {
      let parts: Map<string, IAutoMovieModelPart> | undefined =
        indexes.get(modelId);
      if (parts === undefined) {
        const model: IAutoMovieModel | undefined = models.get(modelId);
        if (model === undefined) return undefined;
        parts = new Map();
        for (const part of model.parts) {
          const key: string = AutoMovieEngineSubjects.address(
            "prototype-part",
            model.id,
            part.id,
          );
          if (!parts.has(key)) parts.set(key, part);
        }
        indexes.set(modelId, parts);
      }
      return parts.get(address);
    };
  }

  /** Describe one building unit in a built environment. */
  export function describeBuilding(
    environment: IAutoMovieBuiltEnvironment,
    building: IAutoMovieBuildingUnit,
    boxes: readonly (readonly IAutoMovieSubjectBox[] | undefined)[],
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    const content: IAutoMovieSubjectBox[] = [];
    for (const id of AutoMovieEngineBuiltEnvironment.elementSubtree(
      environment.elements,
      [building.element],
    ))
      for (const box of boxes[
        environment.elements.findIndex(
          (element: IAutoMovieBuiltElement): boolean => element.id === id,
        )
      ] ?? [])
        content.push(box);
    const rooms: string[] = AutoMovieEngineBuiltEnvironment.spaceSubtree(
      environment.spaces,
      building.space,
    );
    for (const population of environment.populations ?? [])
      if (rooms.includes(population.space))
        content.push(
          AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
            population.set,
            population.prototypeBounds,
          ),
        );
    const address: string = AutoMovieEngineSubjects.address(
      "building",
      environment.id,
      building.id,
    );
    return {
      version: 1,
      revision,
      id: address,
      kind: "building",
      semanticKind: "building",
      name: building.id,
      prototype: null,
      placement: address,
      owner: null,
      model: null,
      space: null,
      transform: null,
      bounds: {
        declared: null,
        content: AutoMovieEngineFraming.unionSubjectBoxes(content),
        coordinateSpace: "world",
      },
      materials: [],
      members: memberSummary(
        [
          AutoMovieEngineSubjects.address(
            "element",
            `${environment.id}/${building.element}`,
          ),
          AutoMovieEngineSubjects.address(
            "space",
            environment.id,
            building.space,
          ),
        ],
        memberOffset,
      ),
    };
  }

  /** Describe one compiled instance set. */
  export function describeInstanceSet(
    set: IAutoMovieCompiledInstanceSet,
    models: ReadonlyMap<string, IAutoMovieModel>,
    space: string | null,
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    const model: string | null = set.lod[0]?.runtimeModel ?? null;
    const address: string = AutoMovieEngineSubjects.address(
      "instance-set",
      set.id,
    );
    const runtime: IAutoMovieModel | undefined =
      model === null ? undefined : models.get(model);
    const offset: number = Math.min(memberOffset, set.count);
    const items: string[] = Array.from(
      {
        length: Math.min(
          set.count - offset,
          AutoMovieEngineSubjectMemberSampleLimit,
        ),
      },
      (_: unknown, index: number): string => AutoMovieEnginePopulationRuntime.autoMovieInstanceAddress(set, offset + index),
    ).sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    return {
      version: 1,
      revision,
      id: address,
      kind: "instance-set",
      semanticKind: set.layout.kind,
      name: set.id,
      prototype: model === null
        ? null
        : AutoMovieEngineSubjects.address("prototype", model),
      placement: address,
      owner: space,
      model,
      space,
      transform: AutoMovieEngineTransform.of(
        structuredClone(set.anchor),
        yaw(set.facingDeg),
      ),
      bounds: {
        declared: null,
        content: structuredClone(set.bounds),
        coordinateSpace: "world",
      },
      materials: runtime === undefined ? [] : subjectMaterials(runtime),
      members: {
        total: set.count,
        offset,
        items,
        omitted: set.count - items.length,
      },
    };
  }

  /** Regenerate and describe one compact instance-set member. */
  export function describeInstance(
    set: IAutoMovieCompiledInstanceSet,
    slot: number,
    models: ReadonlyMap<string, IAutoMovieModel>,
    space: string | null,
    revision: string,
    points: (model: IAutoMovieModel) => readonly IAutoMovieVector3[],
  ): IAutoMovieSubjectDescription {
    const member: IAutoMovieInstanceSlot = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(set)(
      slot,
    );
    const prototype: string = member.prototype ?? "default";
    const choice: IAutoMovieCompiledInstancePrototype | undefined =
      set.prototypes?.find(
        (entry: IAutoMovieCompiledInstancePrototype): boolean =>
          entry.id === prototype,
      );
    const model: string | null =
      (choice?.lod ?? set.lod)[0]?.runtimeModel ?? null;
    const transform: IAutoMovieTransform = {
      translation: member.position,
      rotation:
        member.rotation ??
        AutoMovieEngineQuaternion.normalize(
          yaw(set.facingDeg),
        ),
      scale: member.scale3 ?? {
        x: member.scale,
        y: member.scale,
        z: member.scale,
      },
    };
    const runtime: IAutoMovieModel | undefined =
      model === null ? undefined : models.get(model);
    return {
      version: 1,
      revision,
      id: member.node,
      kind: "instance",
      semanticKind: prototype,
      name: member.node,
      prototype: model === null ? null : address("prototype", model),
      placement: member.node,
      owner: address("instance-set", set.id),
      model,
      space,
      transform,
      bounds: {
        declared: null,
        content:
          runtime === undefined
            ? null
            : subjectPlacedBounds(points(runtime), transform),
        coordinateSpace: "world",
      },
      materials: runtime === undefined ? [] : subjectMaterials(runtime),
      members: { total: 0, offset: 0, items: [], omitted: 0 },
    };
  }

  /** Describe one logical space in a built environment. */
  export function describeSpace(
    environment: IAutoMovieBuiltEnvironment,
    space: IAutoMovieBuiltEnvironment["spaces"][number],
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    const address: string = AutoMovieEngineSubjects.address(
      "space",
      environment.id,
      space.id,
    );
    const members: string[] = [];
    for (const child of environment.spaces)
      if (child.parent === space.id)
        members.push(AutoMovieEngineSubjects.address("space", environment.id, child.id));
    for (const element of environment.elements)
      if (element.space === space.id)
        members.push(
          AutoMovieEngineSubjects.address("element", `${environment.id}/${element.id}`),
        );
    for (const population of environment.populations ?? [])
      if (population.space === space.id)
        members.push(AutoMovieEngineSubjects.address("instance-set", population.set.id));
    return {
      version: 1,
      revision,
      id: address,
      kind: "space",
      semanticKind: space.kind,
      name: space.id,
      prototype: null,
      placement: address,
      owner:
        space.parent === null
          ? null
          : AutoMovieEngineSubjects.address("space", environment.id, space.parent),
      model: null,
      space: null,
      transform: null,
      bounds: {
        declared: AutoMovieEngineBuiltEnvironment.pointBounds(
          space.shell !== undefined
            ? space.shell.vertices
            : space.cells.flatMap(AutoMovieEngineBuiltEnvironment.convexCellVertices),
        ),
        content: AutoMovieEngineBuiltEnvironment.environmentSpaceContentBounds(environment, space.id),
        coordinateSpace: "world",
      },
      materials: [],
      members: memberSummary(members, memberOffset),
    };
  }

  /** Describe one stored or regenerable subject by its stable address. */
  export function describe(
    artifact: IAutoMovieSubjectArtifact,
    subjectId: string,
    props?: IAutoMovieDescribeSubject.IProps,
  ): IAutoMovieSubjectDescription {
    const memberOffset: number = props?.memberOffset ?? 0;
    if (memberOffset < 0)
      throw new Error(
        `Subject member offset must be a whole number of members from the first, but was ${memberOffset}.`,
      );
    return new AutoMovieEngineSubjectDescriber(artifact, memberOffset).describe(
      subjectId,
    );
  }

  /** List directly stored subjects, sorted by stable address. */
  export function describeAll(
    artifact: IAutoMovieSubjectArtifact,
  ): IAutoMovieSubjectDescription[] {
    return new AutoMovieEngineSubjectDescriber(artifact).inventory();
  }

  /** Compare two subject inventories without rendering either artifact. */
  export function diff(
    beforeArtifact: IAutoMovieSubjectArtifact,
    afterArtifact: IAutoMovieSubjectArtifact,
    tolerance: number = AutoMovieEngineSubjectDiffDefaultTolerance,
  ): IAutoMovieSubjectDiff {
    if (tolerance < 0)
      throw new RangeError("Subject diff tolerance must be non-negative.");
    const before: IRevision = indexRevision(beforeArtifact);
    const after: IRevision = indexRevision(afterArtifact);
    const ids: string[] = [
      ...new Set([...before.inventory.keys(), ...after.inventory.keys()]),
    ].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    const added: IAutoMovieSubjectChange[] = [];
    const removed: IAutoMovieSubjectChange[] = [];
    const moved: IAutoMovieSubjectChange[] = [];
    const reshaped: IAutoMovieSubjectChange[] = [];
    const unchanged: string[] = [];
    for (const id of ids) {
      const previous: IAutoMovieSubjectDescription | undefined =
        before.inventory.get(id);
      const next: IAutoMovieSubjectDescription | undefined =
        after.inventory.get(id);
      if (previous === undefined) {
        added.push(changeOf(null, next!, before, after));
        continue;
      }
      if (next === undefined) {
        removed.push(changeOf(previous, null, before, after));
        continue;
      }
      const placementChanged: boolean = !tolerantEqual(
        placementOf(previous),
        placementOf(next),
        tolerance,
      );
      const shapeChanged: boolean = !tolerantEqual(
        shapeOf(before, previous),
        shapeOf(after, next),
        tolerance,
      );
      if (!placementChanged && !shapeChanged) {
        unchanged.push(id);
        continue;
      }
      const change: IAutoMovieSubjectChange = changeOf(
        previous,
        next,
        before,
        after,
      );
      if (placementChanged) moved.push(change);
      if (shapeChanged) reshaped.push(change);
    }
    return {
      version: 1,
      fromRevision: beforeArtifact.revision,
      toRevision: afterArtifact.revision,
      tolerance,
      added,
      removed,
      moved,
      reshaped,
      unchanged: memberSummary(unchanged, 0),
    };
  }

  /** Fold current observation receipts against a resolved review unit. */
  export function foldReviewCoverage(
    unit: IAutoMovieSubjectReviewUnit,
    current: IAutoMovieSubjectReviewCurrentContext,
    viewpoints: readonly IAutoMovieSubjectReviewViewpoint[],
    observations: readonly IAutoMovieCurrentSubjectReviewObservation[],
  ): IAutoMovieSubjectReviewCoverage {
    validateCurrentContext(unit, current);
    validateViewpointPlan(viewpoints);
    const planned: string[] = viewpoints.map(
      (viewpoint: IAutoMovieSubjectReviewViewpoint): string => viewpoint.id,
    );
    const plannedSet: Set<string> = new Set(planned);
    const observedSet: Set<string> = new Set<string>();
    const staleSet: Set<string> = new Set<string>();
    const unplannedSet: Set<string> = new Set<string>();
    let foreign: number = 0;
    let duplicates: number = 0;
    for (const candidate of observations) {
      if (
        !isComplete(candidate) ||
        candidate.productionId !== current.productionId ||
        candidate.subject !== unit.description.id ||
        candidate.target.shot !== current.target.shot ||
        candidate.target.subject !== current.target.subject
      ) {
        ++foreign;
        continue;
      }
      if (!plannedSet.has(candidate.viewpoint)) {
        if (isCurrentObservationContext(candidate, current))
          unplannedSet.add(candidate.viewpoint);
        else ++foreign;
        continue;
      }
      if (!isCurrentObservationContext(candidate, current)) {
        staleSet.add(candidate.viewpoint);
        continue;
      }
      if (observedSet.has(candidate.viewpoint)) ++duplicates;
      else observedSet.add(candidate.viewpoint);
    }
    const observed: string[] = planned.filter((id: string): boolean =>
      observedSet.has(id),
    );
    const missing: string[] = planned.filter(
      (id: string): boolean => !observedSet.has(id),
    );
    const stale: string[] = planned.filter(
      (id: string): boolean => staleSet.has(id) && !observedSet.has(id),
    );
    return {
      state:
        planned.length === 0
          ? "indeterminate"
          : observed.length === planned.length
            ? "reviewed"
            : observed.length !== 0
              ? "partial"
              : stale.length !== 0
                ? "stale"
                : "not-run",
      planned,
      observed,
      missing,
      stale,
      unplanned: [...unplannedSet].sort(AutoMovieEngineText.compareCodeUnits),
      foreign,
      duplicates,
    };
  }

  /** Merge contributions in their authored order. */
  export function mergeContributions(
    contributions: readonly IAutoMovieSubjectContribution[],
  ): IAutoMovieSubjectContribution {
    const merged: IMerged = {};
    for (const contribution of contributions)
      for (const key of CONTRIBUTION_KEYS) {
        const values: IAutoMovieSubjectContribution[keyof IAutoMovieSubjectContribution] =
          contribution[key];
        if (values === undefined || values.length === 0) continue;
        append(merged, key, values);
      }
    return merged;
  }

  /** Resolve a review unit with its inspection-owned description. */
  export function resolveReviewUnit(
    artifact: IAutoMovieSubjectArtifact,
    target: IAutoMovieSubjectReviewTarget,
  ): IAutoMovieSubjectReviewUnit {
    const description:
      | IAutoMovieSubjectDescription
      | IAutoMovieFormationSubjectReviewDescription = target.subject.startsWith(
        "formation:",
      )
        ? formationDescription(artifact, target.subject)
        : describe(artifact, target.subject);
    return {
      version: 1,
      target,
      description,
      viewpointOwner: "inspection",
      deliveryEvidenceEligible: false,
    };
  }

  /*
   * World up, the axis an instance set's heading turns about.
   */
  const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

  /*
   * One revision indexed once for every comparison of a diff.
   */
  interface IRevision {
    artifact: IAutoMovieSubjectArtifact;
    inventory: Map<string, IAutoMovieSubjectDescription>;
    models: Map<string, IAutoMovieModel>;
    partOf: (modelId: string, address: string) => IAutoMovieModelPart | undefined;
    sets: Map<string, IAutoMovieCompiledInstanceSet>;
    records: Map<string, IAutoMovieBuildingUnit | IAutoMovieBuiltSpace>;
    usage: Map<string, IModelUsage> | null;
  }

  /*
   * Where one runtime model is drawn in a revision.
   */
  interface IModelUsage {
    elements: number;
    instances: number;
    sets: string[];
  }

  function indexRevision(artifact: IAutoMovieSubjectArtifact): IRevision {
    const models: Map<string, IAutoMovieModel> = new Map();
    const records: Map<string, IAutoMovieBuildingUnit | IAutoMovieBuiltSpace> =
      new Map();
    for (const model of artifact.compiled.models) models.set(model.id, model);
    for (const environment of artifact.compiled.builtEnvironments ?? []) {
      for (const model of environment.models) models.set(model.id, model);
      for (const space of environment.spaces)
        records.set(AutoMovieEngineSubjects.address("space", environment.id, space.id), space);
      for (const building of environment.buildings)
        records.set(
          AutoMovieEngineSubjects.address("building", environment.id, building.id),
          building,
        );
    }
    return {
      artifact,
      inventory: new Map(
        describeAll(artifact).map(
          (
            description: IAutoMovieSubjectDescription,
          ): [string, IAutoMovieSubjectDescription] => [
            description.id,
            description,
          ],
        ),
      ),
      models,
      partOf: createPartIndex(models),
      sets: new Map(
        artifact.compiled.instanceSets.map(
          (
            set: IAutoMovieCompiledInstanceSet,
          ): [string, IAutoMovieCompiledInstanceSet] => [
            AutoMovieEngineSubjects.address("instance-set", set.id),
            set,
          ],
        ),
      ),
      records,
      usage: null,
    };
  }

  function placementOf(description: IAutoMovieSubjectDescription): unknown {
    return {
      transform: description.transform,
      owner: description.owner,
      space: description.space,
      prototype: description.prototype,
    };
  }

  function shapeOf(
    revision: IRevision,
    description: IAutoMovieSubjectDescription,
  ): unknown {
    if (description.kind === "prototype")
      return revision.models.get(description.model!);
    if (description.kind === "part")
      return revision.partOf(description.model!, description.id);
    if (description.kind === "element")
      return {
        semanticKind: description.semanticKind,
        model: description.model,
        materials: description.materials,
        members: description.members,
      };
    if (description.kind === "instance-set") {
      const set: IAutoMovieCompiledInstanceSet = revision.sets.get(
        description.id,
      )!;
      return {
        count: set.count,
        model: set.model,
        prototypes: set.prototypes,
        layout: set.layout,
        route: set.route,
        seed: set.seed,
        variation: set.variation,
      };
    }
    // A building unit's shape is the unit record: which element hierarchy covers
    // it and which space tree indexes it. Its extent is not read here, because
    // the elements it is measured over report their own movement; a unit would
    // otherwise be reshaped every time one wall it owns moved a millimetre.
    return revision.records.get(description.id);
  }

  function changeOf(
    previous: IAutoMovieSubjectDescription | null,
    next: IAutoMovieSubjectDescription | null,
    before: IRevision,
    after: IRevision,
  ): IAutoMovieSubjectChange {
    const description: IAutoMovieSubjectDescription = (next ?? previous)!;
    return {
      id: description.id,
      kind: description.kind,
      before: previous,
      after: next,
      fanout: fanoutOf(description, previous, next, before, after),
    };
  }

  function fanoutOf(
    description: IAutoMovieSubjectDescription,
    previous: IAutoMovieSubjectDescription | null,
    next: IAutoMovieSubjectDescription | null,
    before: IRevision,
    after: IRevision,
  ): IAutoMovieSubjectDiffFanout {
    if (description.kind === "instance-set") {
      const from: IAutoMovieCompiledInstanceSet | undefined = before.sets.get(
        description.id,
      );
      const to: IAutoMovieCompiledInstanceSet | undefined = after.sets.get(
        description.id,
      );
      return {
        elements: 0,
        instances: 0,
        instanceSets: memberSummary([], 0),
        prototypeChanges:
          previous !== null &&
          next !== null &&
          from !== undefined &&
          to !== undefined
            ? changedPrototypeSelections(from, to)
            : 0,
      };
    }
    if (description.kind !== "prototype" && description.kind !== "part")
      return {
        elements: 0,
        instances: 0,
        instanceSets: memberSummary([], 0),
        prototypeChanges: 0,
      };
    const usage: IModelUsage | undefined = usageOf(
      next !== null ? after : before,
    ).get(description.model!);
    return {
      elements: usage?.elements ?? 0,
      instances: usage?.instances ?? 0,
      instanceSets: memberSummary(usage?.sets ?? [], 0),
      prototypeChanges: 0,
    };
  }

  /*
   * Every runtime model's elements, compact members and drawing sets in one
   * revision, computed on first use by regenerating each slot's selection once.
   */
  function usageOf(revision: IRevision): Map<string, IModelUsage> {
    if (revision.usage !== null) return revision.usage;
    const usage: Map<string, IModelUsage> = new Map();
    function entry(model: string): IModelUsage {
      let found: IModelUsage | undefined = usage.get(model);
      if (found === undefined) {
        found = { elements: 0, instances: 0, sets: [] };
        usage.set(model, found);
      }
      return found;
    }
    for (const node of revision.artifact.compiled.scene.nodes)
      entry(node.model).elements += 1;
    for (const set of revision.artifact.compiled.instanceSets) {
      const drawn: Set<string> = new Set();
      const selected = prepareSelectedPrototype(set);
      for (let slot: number = 0; slot < set.count; ++slot) {
        const model: string | null = selected(slot).model;
        if (model === null) continue;
        entry(model).instances += 1;
        drawn.add(model);
      }
      for (const model of drawn)
        entry(model).sets.push(AutoMovieEngineSubjects.address("instance-set", set.id));
    }
    revision.usage = usage;
    return usage;
  }

  function changedPrototypeSelections(
    before: IAutoMovieCompiledInstanceSet,
    after: IAutoMovieCompiledInstanceSet,
  ): number {
    let changed: number = Math.abs(before.count - after.count);
    const common: number = Math.min(before.count, after.count);
    const previous = prepareSelectedPrototype(before);
    const next = prepareSelectedPrototype(after);
    for (let slot: number = 0; slot < common; ++slot)
      if (
        previous(slot).key !== next(slot).key
      )
        ++changed;
    return changed;
  }

  /*
   * The prototype one compiled slot draws, keyed with the runtime model it draws.
   *
   * The draw is the instance member's own weighted selection, so a diff counts a
   * prototype change exactly where a regenerated member changes prototype. A diff
   * compares revisions nobody validated for it, so an explicit member naming a
   * prototype its table lacks is read as that missing prototype, which equals
   * only the same missing name in another revision, and draws no model.
   */
  function prepareSelectedPrototype(
    set: IAutoMovieCompiledInstanceSet,
  ): (slot: number) => ISelectedPrototypeResult {
    const select = AutoMovieEnginePopulationRuntime.prepareSelectInstancePrototype(
      set,
    );
    const transforms = set.layout.kind === "explicit"
      ? set.layout.transforms
      : undefined;
    const ids = transforms === undefined
      ? undefined
      : new Set(
          AutoMovieEnginePopulationRuntime.instancePrototypeChoices(set).map(
            (choice) => choice.id,
          ),
        );
    const selectedRows = new Map<ReturnType<typeof select>, ISelectedPrototypeResult>();
    return (slot) => {
      const explicit = transforms?.[slot]?.prototype;
      if (explicit !== undefined && !ids!.has(explicit))
        return { key: JSON.stringify(["missing", explicit]), model: null };
      const selected = select(slot, explicit);
      let result = selectedRows.get(selected);
      if (result === undefined) {
        const model = ("lod" in selected ? selected.lod : set.lod)[0]?.runtimeModel ?? null;
        result = { key: JSON.stringify(["selected", selected.id, model]), model };
        selectedRows.set(selected, result);
      }
      return result;
    };
  }

  /*
   * Structural equality with an absolute numeric tolerance. Two quaternion-shaped
   * records compare as rotations, so a sign flip is no change; arrays compare
   * element by element; records compare every key either side defines, ignoring
   * keys that are `undefined` on both.
   */
  function tolerantEqual(
    left: unknown,
    right: unknown,
    tolerance: number,
  ): boolean {
    if (typeof left === "number" && typeof right === "number")
      return Math.abs(left - right) <= tolerance;
    if (left === right) return true;
    if (
      left === null ||
      right === null ||
      left === undefined ||
      right === undefined
    )
      return false;
    if (isQuaternion(left) && isQuaternion(right)) {
      const leftLength: number = Math.hypot(left.x, left.y, left.z, left.w);
      const rightLength: number = Math.hypot(
        right.x,
        right.y,
        right.z,
        right.w,
      );
      if (leftLength === 0 || rightLength === 0)
        return (
          Math.abs(left.x - right.x) <= tolerance &&
          Math.abs(left.y - right.y) <= tolerance &&
          Math.abs(left.z - right.z) <= tolerance &&
          Math.abs(left.w - right.w) <= tolerance
        );
      const dot: number =
        (left.x * right.x +
          left.y * right.y +
          left.z * right.z +
          left.w * right.w) /
        (leftLength * rightLength);
      return 1 - Math.abs(dot) <= tolerance;
    }
    if (Array.isArray(left) && Array.isArray(right))
      return (
        left.length === right.length &&
        left.every((value: unknown, index: number): boolean =>
          tolerantEqual(value, right[index], tolerance),
        )
      );
    if (typeof left !== "object" || typeof right !== "object") return false;
    const leftRecord: Record<string, unknown> = left as Record<string, unknown>;
    const rightRecord: Record<string, unknown> = right as Record<string, unknown>;
    for (const key of new Set([
      ...Object.keys(leftRecord),
      ...Object.keys(rightRecord),
    ]))
      if (!tolerantEqual(leftRecord[key], rightRecord[key], tolerance))
        return false;
    return true;
  }

  function isQuaternion(
    value: unknown,
  ): value is { x: number; y: number; z: number; w: number } {
    if (value === null || typeof value !== "object" || Array.isArray(value))
      return false;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    return (
      Object.keys(record).length === 4 &&
      typeof record.x === "number" &&
      typeof record.y === "number" &&
      typeof record.z === "number" &&
      typeof record.w === "number"
    );
  }

  interface ISelectedPrototypeResult {
    key: string;
    model: string | null;
  }

  /*
   * Throw unless the context names exactly the resolved unit and a canonical
   * compile, plan and runtime.
   */
  function validateCurrentContext(
    unit: IAutoMovieSubjectReviewUnit,
    current: IAutoMovieSubjectReviewCurrentContext,
  ): void {
    if (
      current.target.subject !== unit.description.id ||
      current.target.shot !== unit.target.shot ||
      current.revision !== unit.description.revision ||
      AutoMovieEngineSha256DigestPattern.test(current.compileFingerprint) ===
        false ||
      AutoMovieEngineSha256DigestPattern.test(current.planIdentity) === false
    )
      throw new Error(
        "Subject review current context must exactly name the resolved unit, current compile, ordered plan, and canonical runtime.",
      );
  }

  /*
   * Throw unless every viewpoint has a unique id, a positive distance and a unit
   * direction.
   */
  function validateViewpointPlan(
    viewpoints: readonly IAutoMovieSubjectReviewViewpoint[],
  ): void {
    const ids: Set<string> = new Set<string>();
    for (const viewpoint of viewpoints) {
      if (ids.has(viewpoint.id))
        throw new RangeError(
          `Subject review viewpoint id "${viewpoint.id}" is duplicated.`,
        );
      ids.add(viewpoint.id);
      if (viewpoint.distance <= 0)
        throw new RangeError(
          `Subject review viewpoint "${viewpoint.id}" distance must be positive.`,
        );
      const direction: IAutoMovieVector3 = viewpoint.direction;
      const length: number = Math.hypot(direction.x, direction.y, direction.z);
      if (Math.abs(length - 1) > 1e-6)
        throw new RangeError(
          `Subject review viewpoint "${viewpoint.id}" direction must be a unit vector.`,
        );
    }
  }

  /*
   * Whether the observation's target names its own subject.
   */
  function isComplete(
    observation: IAutoMovieCurrentSubjectReviewObservation,
  ): boolean {
    return observation.target.subject === observation.subject;
  }

  /*
   * Whether an observation was captured in exactly the current revision, compile,
   * plan and runtime.
   */
  function isCurrentObservationContext(
    observation: IAutoMovieCurrentSubjectReviewObservation,
    current: IAutoMovieSubjectReviewCurrentContext,
  ): boolean {
    return (
      observation.revision === current.revision &&
      observation.compileFingerprint === current.compileFingerprint &&
      observation.planIdentity === current.planIdentity &&
      observation.captureRuntimeIdentity === current.captureRuntimeIdentity
    );
  }

  /*
   * Every contribution field, typed as a complete record so the compiler refuses
   * a field of IAutoMovieSubjectContribution that the merge would leave
   * out, and one it does not declare.
   */
  const CONTRIBUTION_FIELDS: Record<keyof IAutoMovieSubjectContribution, true> = {
    models: true,
    set: true,
    spaces: true,
    builtEnvironments: true,
    designReferences: true,
    designEvidence: true,
    designLineages: true,
    fluidDomains: true,
    softBodyDomains: true,
    softFurnishings: true,
    plantingDomains: true,
    plantingClusters: true,
    plantingInstallations: true,
    serviceNetworks: true,
    waterFeatures: true,
    props: true,
    actors: true,
    clips: true,
    formationMotions: true,
    formationSlotMotions: true,
    effectCues: true,
    landmarks: true,
    surfaces: true,
    routes: true,
    effectRecipes: true,
    effectZones: true,
    instanceSets: true,
  };

  /*
   * The fields of CONTRIBUTION_FIELDS, in the order they are merged.
   */
  const CONTRIBUTION_KEYS: readonly (keyof IAutoMovieSubjectContribution)[] =
    Object.keys(CONTRIBUTION_FIELDS) as (keyof IAutoMovieSubjectContribution)[];

  /*
   * The merged contribution under construction, each field a fresh array.
   */
  type IMerged = {
    [K in keyof IAutoMovieSubjectContribution]?: NonNullable<
      IAutoMovieSubjectContribution[K]
    >[number][];
  };

  /*
   * Append one contribution field's entries to the merged field of the same key,
   * creating that field's array on its first entries.
   */
  function append<K extends keyof IAutoMovieSubjectContribution>(
    merged: IMerged,
    key: K,
    values: readonly NonNullable<IAutoMovieSubjectContribution[K]>[number][],
  ): void {
    const bucket: NonNullable<IMerged[K]> = (merged[key] ??= []);
    bucket.push(...values);
  }

  function formationDescription(
    artifact: IAutoMovieSubjectArtifact,
    subject: string,
  ): Extract<IAutoMovieSubjectReviewUnit["description"], { kind: "formation" }> {
    const id: string = subject.slice("formation:".length);
    const formation: IAutoMovieCompiledFormation | undefined =
      artifact.compiled.formations.find(
        (candidate: IAutoMovieCompiledFormation): boolean => candidate.id === id,
      );
    if (formation === undefined)
      throw new Error(
        `Compiled subject "${subject}" does not exist in revision "${artifact.revision}".`,
      );
    const heroes: string[] = formation.heroes
      .map(
        (hero: IAutoMovieCompiledFormationHero): string =>
          `formation-slot:${formation.id}:${hero.slot}`,
      )
      .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    return {
      revision: artifact.revision,
      id: subject,
      kind: "formation",
      formation,
      members: {
        total: formation.count,
        offset: 0,
        items: heroes,
        omitted: formation.count - heroes.length,
      },
    };
  }
}
