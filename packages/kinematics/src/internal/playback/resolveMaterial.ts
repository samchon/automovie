import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IReplayInput } from "./IReplayInput";
import { prepareGarmentDomain } from "./prepareGarmentDomain";

type Prop = IPerformanceSnapshot["props"][number];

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
}, Finding, null> {
  function missing(reason: string) {
    return motionFailure("motion.soft", "reference", prop.id, "a resolved material and its attachments", reason, path);
  }
  if (soft.type === "indexed-cloth" || soft.type === "lattice")
    return { success: true, value: { domain: soft } };
  if (soft.type === "clothFollow" && soft.cloth.type === "indexed-cloth")
    return { success: true, value: { domain: soft.cloth } };
  if (!source) return missing("Material preparation needs the model reader.");
  const { model, selection } = source;
  const scope = [...(selection.scope ?? []), { type: "performance" as const, id: selection.id }];
  if (soft.type === "clothFollow") {
    if (soft.cloth.type !== "layer") return missing("Unknown garment layer.");
    const fit = prepareGarmentDomain(model, reader, prop.id, soft.wearer, soft.cloth,
      [...path, "cloth"], [...scope, { type: "prop", id: prop.id }]);
    return fit.success ? { success: true, value: { domain: fit.value } } : fit;
  }
  const owner = soft.type === "cord" ? props.find((row) => row.id === soft.owner) : prop;
  const subject = owner?.subject;
  if (!owner || !subject) return missing("The material has no model owner.");
  const ref: Model.ISource = subject.type === "reference"
    ? { target: subject.target, id: subject.id, scope: subject.scope }
    : { target: subject.type, id: subject.id, scope: [...scope, { type: "prop", id: owner.id }] };
  const id = prop.id;
  let result: ReturnType<typeof Soft.cord>;
  let span: { length: number; last: number; sites: Map<number, string> } | undefined;
  if (soft.type === "textile") {
    const dimensions = model.product(ref, { type: "dimensions" });
    if (!dimensions.success) return dimensions;
    if (soft.columns === 1) {
      const sites = model.product(ref, { type: "affordances" });
      if (!sites.success) return sites;
      const firstEnd = sites.value.find((site) => site.id === "firstEnd")?.frame.translation;
      const secondEnd = sites.value.find((site) => site.id === "secondEnd")?.frame.translation;
      if (!firstEnd || !secondEnd) return missing("Both cord terminals must be measured.");
      result = Soft.textile({ id, textile: soft, root: prop.frame, dimensions: dimensions.value, firstEnd, secondEnd });
    } else {
      const features = model.product(ref, { type: "features" });
      if (!features.success) return features;
      const panel = features.value.find((row) => row.partId === "panel")?.frame;
      if (!panel) return missing("The cloth model has no panel frame.");
      let root = prop.frame;
      if (soft.staff !== undefined) {
        const staff = props.find((row) => row.id === soft.staff);
        if (!staff?.subject || staff === prop || !sameTextileModel(subject, staff.subject) || staff.soft)
          return missing("The hoist requires a separate rigid staff of the same model.");
        root = staff.frame;
      }
      result = Soft.textile({ id, textile: soft, root, dimensions: dimensions.value,
        panel: { position: panel.translation, rotation: panel.rotation } });
    }
  } else {
    const lines = model.product(ref, { type: "lines" });
    if (!lines.success) return lines;
    const line = lines.value.find((row) => row.id === soft.span);
    if (!line || line.length === null) return missing("The selected span has no rest length.");
    const sites = new Map<number, string>();
    const ends = [line.from, line.to];
    const features = ends.some((end) => end.type === "part" && end.part !== null)
      ? model.product(ref, { type: "features" }) : undefined;
    if (features && !features.success) return features;
    const fixed = features ? model.product(ref, { type: "fixedParts" }) : undefined;
    if (fixed && !fixed.success) return fixed;
    const sockets = ends.some((end) => end.type === "affordance")
      ? model.product(ref, { type: "affordances" }) : undefined;
    if (sockets && !sockets.success) return sockets;
    function point(end: IAutoMovieCompiledModel.ILineEnd, particle: number): IAutoMovieVector3 | undefined {
      if (end.type === "affordance") {
        if (end.overhang) return undefined;
        sites.set(particle, end.affordance);
        return sockets?.value?.find((row) => row.id === end.affordance)?.frame.translation;
      }
      if (end.part === null) return end.at;
      if (!fixed?.value?.includes(end.part)) return undefined;
      const frame = features?.value?.find((row) => row.partId === end.part)?.frame;
      return frame && Rigid.preparePoint({ position: frame.translation, rotation: frame.rotation })(end.at);
    }
    const from = point(line.from, 0);
    const to = point(line.to, soft.links);
    if (!from || !to) return missing("The span needs resolved endpoints without unbound part motion or overhang.");
    result = Soft.cord({ id, cord: soft, root: owner.frame, from, to, length: line.length, radius: line.radius });
    span = { length: line.length, last: soft.links, sites };
  }
  if (!result.success) return { success: false, value: null, errors: result.errors.map((issue) => ({
    ...issue, domain: "compiler", producer: "motion.soft", segments: [...path, issue.path],
    sources: [], iterations: [], feasible: issue.feasible ?? undefined, location: { subject: id, filmTime: 0 },
  })) };
  return { success: true, value: { domain: result.value, ...(span && { span }) } };
}

/** Inline panels and poles repeat the model under distinct prop owners.
 * Named references must identify the same declaration after lexical lookup. */
function sameTextileModel(a: NonNullable<Prop["subject"]>, b: NonNullable<Prop["subject"]>): boolean {
  if (a.id !== b.id || a.type !== b.type) return false;
  if (a.type !== "reference" || b.type !== "reference") return true;
  const left = a.scope ?? [];
  const right = b.scope ?? [];
  return a.target === b.target && left.length === right.length &&
    left.every(({ type, id }, i) => type === right[i]!.type && id === right[i]!.id);
}
