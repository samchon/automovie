import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFlightBody } from "./IFlightBody";

export function flightBody(
  { props, selection }: IPerformanceSnapshot,
  id: string,
  request?: Pick<IAutoMovieCompilerRequest, "model">,
): IAutoMovieResult<IFlightBody, IAutoMovieCompilerFinding, null> {
  const prop = props.find((item) => item.id === id);
  if (!prop) return motionFailure("motion.flight", "reference", id, "a declared released prop",
    "No prop owns the release.");
  if (prop.soft || prop.softSpan || prop.tethers?.length || prop.tracks?.length)
    return motionFailure("motion.flight", "service", id, "a free rigid prop",
      "A constrained, articulated or deforming prop requires its own flight law.");
  const { subject } = prop;
  if (!subject) return { success: true, value: { body: null } };
  if (!request) return motionFailure("motion.flight", "service", id, "the released prop's model products",
    "The body and collision geometry cannot be read.");
  const model: IAutoMovieCompilerModel.ISource = subject.type === "reference"
    ? { target: subject.target, id: subject.id, scope: subject.scope }
    : { target: subject.type, id: subject.id, scope: [...(selection.scope ?? []),
      { type: "performance", id: selection.id }, { type: "prop", id }] };
  const result = request.model.product(model, { type: "body" });
  if (!result.success) return result;
  const body = result.value;
  if (body?.drag && body.drag.area > 0 && body.drag.coefficient > 0)
    return motionFailure("motion.flight", "service", id, "a drag-free body",
      "A body with quadratic air resistance requires a drag trajectory.");
  const solids = request.model.product(model, { type: "solids" });
  if (!solids.success) return solids;
  const shapes = Object.values(solids.value).flat();
  const shape = shapes[0];
  if (shapes.length !== 1 || shape?.kind !== "sphere") return { success: true, value: { body } };
  const centre = shape.transform.position;
  if (body?.centerOfMass && (centre.x !== body.centerOfMass.x ||
      centre.y !== body.centerOfMass.y || centre.z !== body.centerOfMass.z))
    return motionFailure("motion.flight", "service", id, "a sphere centred on its mass",
      "An eccentric body needs an angular contact law.");
  return { success: true, value: {
    body, sphere: { centre: { ...centre }, radius: shape.radius },
    friction(surface) {
      if (surface.material === null) return motionFailure("motion.flight", "reference", surface.id,
        "a measured surface material", "The contact pair has no finish.");
      const pair = request.model.product(model, { type: "friction", part: shape.id, against: surface.material });
      return pair.success ? { success: true, value: pair.value.kinetic } : pair;
    },
  } };
}
