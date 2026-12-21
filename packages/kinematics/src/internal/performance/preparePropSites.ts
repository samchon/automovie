import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionHumanProp as Prop,
  IAutoMovieMotionHumanSheath as Sheath,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { flightBody } from "../projectile-flight/flightBody";
import { crossedSurface } from "../human-support/crossedSurface";
import type { IFlightBody } from "../projectile-flight/IFlightBody";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IRetainedProps } from "./retainedProps";
import { wornOrigin } from "./wornOrigin";
import { stageSheath } from "./stageSheath";

export function preparePropSites(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
): IAutoMovieResult<IRetainedProps, IAutoMovieCompilerFinding, null> {
  const { props, selection } = snapshot;
  const bodies = new Map<string, IFlightBody>();
  const spheres = new Map<string, NonNullable<IFlightBody["sphere"]>>();
  for (const id of snapshot.round ?? []) {
    const result = flightBody(snapshot, id, request);
    if (!result.success) return result;
    bodies.set(id, result.value);
    if (result.value.sphere) spheres.set(id, result.value.sphere);
  }
  const declarations = [...props];
  const participants = new Map<string, Prop>();
  const physical = new Set<string>();
  const pickups = new Map<string, Set<string>>();
  for (const { parts } of snapshot.timing.humans ?? []) for (const part of parts) {
    if (part.type === "gripOn" && part.props.take && !part.props.use && !part.props.freedom &&
        part.props.target.type === "site" && part.props.target.entity) {
      const { entity, site } = part.props.target;
      let handles = pickups.get(entity);
      if (!handles) pickups.set(entity, handles = new Set());
      handles.add(site);
    }
    const entity = part.type === "handClose" ? part.props.target.entity : crossedSurface(part);
    if (entity) physical.add(entity);
  }
  const sites = new Map<string, Map<string, Frame>>();
  const apertures = new Map<string, { width: number; height: number }>();
  for (const [index, prop] of props.entries()) {
    const { id, subject, mounted, held, worn, mate } = prop;
    if ([mounted, held, worn, mate, prop.fixed].filter(Boolean).length > 1 ||
        (mate?.type === "socket" && (mate.blade !== id || mate.carrier === id)))
      return motionFailure("motion.prop", "conflict", id, "a single placement authority",
        "The prop has incompatible initial attachments.", ["props", index]);
    if (!subject) {
      if (worn?.anchor !== undefined) return motionFailure("motion.prop", "reference", worn.anchor,
        "a named affordance on a worn model", "The worn prop has no model.", ["props", index, "worn", "anchor"]);
      continue;
    }
    const model: IAutoMovieCompilerModel.ISource = subject.type === "reference"
      ? { target: subject.target, id: subject.id, scope: subject.scope }
      : { target: subject.type, id: subject.id, scope: [...(selection.scope ?? []),
        { type: "performance", id: selection.id }, { type: "prop", id }] };
    const available = request.model.product(model, { type: "affordances" });
    if (!available.success) return available;
    const handles = pickups.get(id);
    const round = handles && !spheres.has(id) && available.value.some((site) =>
      handles.has(site.id) && site.kind === "handle" && site.symmetry === "round" && site.aperture);
    const solids = physical.has(id) || round ? request.model.product(model, { type: "solids" }) : undefined;
    if (solids && !solids.success) return solids;
    participants.set(id, { subject: id, frame: prop.frame, points: prop.points,
      ...(solids && { shapes: Object.values(solids.value).flat() }),
      affordances: available.value, worn: prop.worn, mounted: prop.mounted, held: prop.held, fixed: prop.fixed });
    const frames = new Map<string, Frame>();
    for (const item of available.value) {
      frames.set(item.id, { position: item.frame.translation, rotation: item.frame.rotation });
      if (prop.fixed && item.id === "mouth" && item.kind === "aperture" && item.width && item.height)
        apertures.set(id, { width: item.width, height: item.height });
    }
    sites.set(id, frames);
    if (worn?.anchor !== undefined) {
      const anchor = frames.get(worn.anchor);
      if (!anchor) return motionFailure("motion.prop", "reference", worn.anchor,
        "an affordance on the worn prop", "The attachment site does not exist.", ["props", index, "worn", "anchor"]);
      declarations[index] = { ...prop, worn: { subject: worn.subject, bone: worn.bone,
        offset: wornOrigin(worn.offset, anchor) } };
    }
  }
  const sheaths = new Map<string, Sheath.IStaging>();
  const occupied = new Set<string>();
  for (const [index, { mate, id }] of declarations.entries()) {
    if (mate?.type !== "socket") continue;
    if (occupied.has(mate.carrier)) return motionFailure("motion.prop", "conflict", mate.carrier,
      "one guide per carrier", "Two blades require the same slider.", ["props", index, "mate"]);
    occupied.add(mate.carrier);
    const carrier = participants.get(mate.carrier);
    const blade = participants.get(id);
    const staged = carrier && blade && stageSheath(carrier, blade, mate);
    if (!staged) return motionFailure("motion.prop", "parameter", id,
      "a carrier mouth and a blade with an axial tip, handle and positive clearance",
      "Cannot stage the blade in its carrier.", ["props", index, "mate"]);
    sheaths.set(id, staged);
    const frames = sites.get(mate.carrier)!;
    for (const item of staged.carrier.affordances!)
      if (!frames.has(item.id)) frames.set(item.id, { position: item.frame.translation, rotation: item.frame.rotation });
  }
  const bearingCourses = snapshot.timing.humans?.some((h) => h.parts.some((p) => p.type === "support" &&
    p.props.contacts?.some((c) => c.effector.type === "held"))) ? new Map() : undefined;
  return { success: true, value: { declarations, sites, bodies, spheres, sheaths, apertures, participants, bearingCourses } };
}
