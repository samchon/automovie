import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompiledModel,
  IAutoMovieCompilerScope,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieCompilerModel as Model,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { withoutValue } from "../query-answer/withoutValue";
import type { IReplayInput } from "./IReplayInput";
import { prepareGarmentDomain } from "./prepareGarmentDomain";

export function resolveMaterial(
  reader: Reader,
  props: IPerformanceSnapshot["props"],
  prop: Prop,
  soft: NonNullable<IAutoMovieMotionPerformance.IProp["soft"]>,
  path: (string | number)[],
  source?: { model: Pick<Model, "product">; selection: IPerformanceSnapshot["selection"] },
): IAutoMovieResult<{
  domain: IReplayInput["domain"];
  span?: { length: number; last: number; sites: ReadonlyMap<number, string> };
  /** Where the garment of a dressing layer is looked up. */
  scope?: IAutoMovieCompilerScope["scope"];
}, Finding, null> {
  function missing(reason: string) {
    return motionFailure(
      "motion.soft",
      "reference",
      prop.id,
      "a resolved material and its attachments",
      reason,
      path,
    );
  }
  if (soft.type === "indexed-cloth" || soft.type === "lattice")
    return { success: true, value: { domain: soft } };
  if (soft.type === "clothFollow" && soft.cloth.type === "indexed-cloth")
    return { success: true, value: { domain: soft.cloth } };
  if (!source) return missing("Material preparation needs the model reader.");
  const { model, selection } = source;
  const scope = [
    ...(selection.scope ?? []),
    { type: "performance" as const, id: selection.id },
  ];
  if (soft.type === "clothFollow") {
    if (soft.cloth.type !== "layer") return missing("Unknown garment layer.");
    const own: NonNullable<IAutoMovieCompilerScope["scope"]> = [
      ...scope,
      { type: "prop", id: prop.id },
    ];
    const fit = prepareGarmentDomain(
      model,
      reader,
      prop.id,
      soft.wearer,
      soft.cloth,
      [...path, "cloth"],
      own,
    );
    return fit.success
      ? { success: true, value: { domain: fit.value, scope: own } }
      : fit;
  }
  const owner = soft.type === "cord"
    ? props.find((row) => row.id === soft.owner)
    : prop;
  const subject = owner?.subject;
  if (!owner || !subject) return missing("The material has no model owner.");
  const ref: Model.ISource = subject.type === "reference"
    ? { target: subject.target, id: subject.id, scope: subject.scope }
    : {
        target: subject.type,
        id: subject.id,
        scope: [...scope, { type: "prop", id: owner.id }],
      };
  const id = prop.id;
  let result: ReturnType<typeof Soft.cord>;
  let span: { length: number; last: number; sites: Map<number, string> } | undefined;
  if (soft.type === "textile") {
    const dimensions = model.product(ref, { type: "dimensions" });
    if (!dimensions.success) return withoutValue(dimensions);
    if (soft.columns === 1) {
      const sites = model.product(ref, { type: "affordances" });
      if (!sites.success) return withoutValue(sites);
      const firstEnd = sites.value.find(
        (site) => site.id === "firstEnd",
      )?.frame.translation;
      const secondEnd = sites.value.find(
        (site) => site.id === "secondEnd",
      )?.frame.translation;
      if (!firstEnd || !secondEnd)
        return missing("Both cord terminals must be measured.");
      result =
        Soft.textile({ id, textile: soft, root: prop.frame, dimensions: dimensions.value, firstEnd, secondEnd });
    } else {
      const features = model.product(ref, { type: "features" });
      if (!features.success) return withoutValue(features);
      const panel = features.value.find((row) => row.partId === "panel")?.frame;
      if (!panel) return missing("The cloth model has no panel frame.");
      let root = prop.frame;
      if (soft.staff !== undefined) {
        const staff = props.find((row) => row.id === soft.staff);
        const staffRef: Model.ISource | undefined = staff?.subject
          ? staff.subject.type === "reference"
            ? {
                target: staff.subject.target,
                id: staff.subject.id,
                scope: staff.subject.scope,
              }
            : {
                target: staff.subject.type,
                id: staff.subject.id,
                scope: [...scope, { type: "prop", id: staff.id }],
              }
          : undefined;
        if (!staff?.subject || !staffRef || staff === prop || staff.soft ||
            (!sameTextileModel(subject, staff.subject) &&
              !sameTextileStaff(model, staffRef, dimensions.value, panel)))
          return missing("The hoist requires a separate rigid staff of the same model.");
        root = staff.frame;
      }
      result = Soft.textile({ id, textile: soft, root, dimensions: dimensions.value,
        panel: { position: panel.translation, rotation: panel.rotation } });
    }
  } else {
    const lines = model.product(ref, { type: "lines" });
    if (!lines.success) return withoutValue(lines);
    const line = lines.value.find((row) => row.id === soft.span);
    if (!line || line.length === null)
      return missing("The selected span has no rest length.");
    const sites = new Map<number, string>();
    const ends = [line.from, line.to];
    const features = ends.some(
      (end) => end.type === "part" && end.part !== null,
    )
      ? model.product(ref, { type: "features" })
      : undefined;
    if (features && !features.success) return withoutValue(features);
    const fixed = features
      ? model.product(ref, { type: "fixedParts" })
      : undefined;
    if (fixed && !fixed.success) return withoutValue(fixed);
    const sockets = ends.some((end) => end.type === "affordance")
      ? model.product(ref, { type: "affordances" })
      : undefined;
    if (sockets && !sockets.success) return withoutValue(sockets);
    function point(
      end: IAutoMovieCompiledModel.ILineEnd,
      particle: number,
    ): IAutoMovieVector3 | undefined {
      if (end.type === "affordance") {
        if (end.overhang) return undefined;
        sites.set(particle, end.affordance);
        return sockets?.value?.find(
          (row) => row.id === end.affordance,
        )?.frame.translation;
      }
      if (end.part === null) return end.at;
      if (!fixed?.value?.includes(end.part)) return undefined;
      const frame = features?.value?.find(
        (row) => row.partId === end.part,
      )?.frame;
      return frame &&
        Rigid.preparePoint({ position: frame.translation, rotation: frame.rotation })(end.at);
    }
    const from = point(line.from, 0);
    const to = point(line.to, soft.links);
    if (!from || !to)
      return missing("The span needs resolved endpoints without unbound part motion or overhang.");
    // A cord is a row of balls, and the radius is only how close they come to other bodies. A flat line lies on
    // them with its thickness. Left out: its width, so it neither rests on an edge nor covers more than a thread.
    const radius = line.section ? line.section.thickness / 2 : line.radius;
    if (radius === null)
      return missing("The selected span has neither a radius nor a section.");
    result =
      Soft.cord({ id, cord: soft, root: owner.frame, from, to, length: line.length, radius });
    span = { length: line.length, last: soft.links, sites };
  }
  if (!result.success) return { success: false, value: null, errors: result.errors.map((
    issue,
  ) => ({
    ...issue, domain: "compiler", producer: "motion.soft", segments: [...path, issue.path],
    sources: [], iterations: [], feasible: issue.feasible ?? undefined, location: { subject: id, filmTime: 0 },
  })) };
  return {
    success: true,
    value: { domain: result.value, ...(span && { span }) },
  };
}

type Prop = IPerformanceSnapshot["props"][number];

/** Inline panels and poles repeat the model under distinct prop owners.
 * Named references must identify the same declaration after lexical lookup. */
function sameTextileModel(
  a: NonNullable<Prop["subject"]>,
  b: NonNullable<Prop["subject"]>,
): boolean {
  if (a.id !== b.id || a.type !== b.type) return false;
  if (a.type !== "reference" || b.type !== "reference") return true;
  const left = a.scope ?? [];
  const right = b.scope ?? [];
  return a.target === b.target && left.length === right.length &&
    left.every(({ type, id }, i) => type === right[i]!.type && id === right[i]!.id);
}

/** Distinct named references (e.g. "flag" and "staff") match when both models
 * share identical flag/staff dimensions and panel attachment frame. */
function sameTextileStaff(
  model: Pick<Model, "product">,
  staffRef: Model.ISource,
  flagDimensions: Readonly<Partial<Record<string, number>>>,
  flagPanel: {
    readonly translation: IAutoMovieVector3;
    readonly rotation: { readonly x: number; readonly y: number; readonly z: number; readonly w: number };
  },
): boolean {
  const staffDims = model.product(staffRef, { type: "dimensions" });
  if (!staffDims.success) return false;
  const b = staffDims.value;
  if (flagDimensions.staffLength === undefined || flagDimensions.staffDiameter === undefined ||
      b.staffLength !== flagDimensions.staffLength || b.staffDiameter !== flagDimensions.staffDiameter ||
      b.width !== flagDimensions.width || b.length !== flagDimensions.length)
    return false;
  const staffFeatures = model.product(staffRef, { type: "features" });
  if (!staffFeatures.success) return false;
  const staffPanel = staffFeatures.value.find(
    (row) => row.partId === "panel",
  )?.frame;
  if (!staffPanel) return false;
  const ptA = flagPanel.translation;
  const ptB = staffPanel.translation;
  const rA = flagPanel.rotation;
  const rB = staffPanel.rotation;
  return ptA.x === ptB.x && ptA.y === ptB.y && ptA.z === ptB.z &&
    rA.x === rB.x && rA.y === rB.y && rA.z === rB.z && rA.w === rB.w;
}
