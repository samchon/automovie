import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { flightBody } from "../projectile-flight/flightBody";
import type { IFlightBody } from "../projectile-flight/IFlightBody";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IRetainedProps } from "./retainedProps";

export function wornOrigin(offset: Frame, anchor: Frame): Frame {
  const { position, rotation } = offset;
  return { position: V.subtract(position, Q.rotateVector(rotation, anchor.position)), rotation };
}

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
  const sites = new Map<string, Map<string, Frame>>();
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
    const frames = new Map<string, Frame>();
    for (const item of available.value)
      frames.set(item.id, { position: item.frame.translation, rotation: item.frame.rotation });
    sites.set(id, frames);
    if (worn?.anchor !== undefined) {
      const anchor = frames.get(worn.anchor);
      if (!anchor) return motionFailure("motion.prop", "reference", worn.anchor,
        "an affordance on the worn prop", "The attachment site does not exist.", ["props", index, "worn", "anchor"]);
      declarations[index] = { ...prop, worn: { subject: worn.subject, bone: worn.bone,
        offset: wornOrigin(worn.offset, anchor) } };
    }
  }
  return { success: true, value: { declarations, sites, bodies, spheres } };
}
