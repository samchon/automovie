import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFlightBody } from "./IFlightBody";

export function flightBody(
  { props, selection }: IPerformanceSnapshot,
  id: string,
  request?: Pick<IAutoMovieCompilerRequest, "model">,
): IAutoMovieResult<IFlightBody, IAutoMovieCompilerFinding, null> {
  type Product<K extends keyof IAutoMovieModelProducts> = IAutoMovieResult<
    IAutoMovieModelProducts[K], IAutoMovieCompilerFinding, null
  >;
  const prop: IPerformanceSnapshot["props"][number] | undefined = props.find((item) => item.id === id);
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
  const result: Product<"body"> = request.model.product(model, { type: "body" });
  if (!result.success) return result;
  const body: IAutoMovieModelProducts["body"] = result.value;
  if (body?.drag && body.drag.area > 0 && body.drag.coefficient > 0)
    return motionFailure("motion.flight", "service", id, "a drag-free body",
      "A body with quadratic air resistance requires a drag trajectory.");
  const solids: Product<"solids"> = request.model.product(model, { type: "solids" });
  if (!solids.success) return solids;
  const shapes: IAutoMoviePhysicalShape[] = Object.values(solids.value).flat();
  const shape: IAutoMoviePhysicalShape | undefined = shapes[0];
  if (shapes.length !== 1 || shape?.kind !== "sphere") return { success: true, value: { body } };
  const centre: IAutoMovieVector3 = shape.transform.position;
  if (!(shape.radius > 0 && shape.radius <= Number.MAX_VALUE))
    return motionFailure("motion.flight", "range", id, "a finite positive collision radius",
      "The released sphere has no representable extent.");
  if (body?.centerOfMass && (centre.x !== body.centerOfMass.x ||
      centre.y !== body.centerOfMass.y || centre.z !== body.centerOfMass.z))
    return motionFailure("motion.flight", "service", id, "a sphere centred on its mass",
      "An eccentric body needs an angular contact law.");
  return { success: true, value: {
    body, sphere: { centre: { ...centre }, radius: shape.radius },
    inertia() {
      // Newton f895949fd4a4 newton/_src/geometry/inertia.py:169-205,
      // newton/tests/test_inertia.py:109-133. A solid sphere has the same
      // moment about every diameter. Read the model's own compiled tensor.
      const moment: Product<"moment"> = request.model.product(model, {
        type: "moment", point: centre, direction: { x: 1, y: 0, z: 0 },
      });
      if (!moment.success) return moment;
      if (!body || !(body.mass > 0)) return motionFailure("motion.flight", "reference", id,
        "positive sphere mass", "The contact inertia has no mass basis.");
      return { success: true, value: moment.value / body.mass / shape.radius / shape.radius };
    },
    friction(surface) {
      if (surface.material === null) return motionFailure("motion.flight", "reference", surface.id,
        "a measured surface material", "The contact pair has no finish.");
      const pair: Product<"friction"> = request.model.product(model, {
        type: "friction", part: null, against: surface.material,
      });
      return pair.success ? { success: true, value: pair.value.kinetic } : pair;
    },
  } };
}
