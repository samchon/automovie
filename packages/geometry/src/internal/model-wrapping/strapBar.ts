import type {
  IAutoMovieModelShapeStrap,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import { facing } from "../rigid-transforms/transform/facing";
import {
  addScaled,
  distance,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";

/**
 * One straight bar of a strap. A round one has `+Y` along the run and `+X` out of the part, a
 * flat one `+X` along the run and `+Y` out of the part.
 *
 * @param out Direction out of the part, of which the share across the run counts.
 */
export function strapBar(
  shape: IAutoMovieModelShapeStrap, a: IAutoMovieVector3, b: IAutoMovieVector3, out: IAutoMovieVector3,
): IModelForm {
  const run: number = distance(a, b);
  if (run <= 0) throw new RangeError("A bar needs distinct endpoints");
  const along: IAutoMovieVector3 = scale(subtract(b, a), 1 / run);
  const across: IAutoMovieVector3 = addScaled(out, along, -dot(out, along));
  const wide: number = length(across);
  // A direction along the run gives no side.
  const up: IAutoMovieVector3 = wide > weldDistance(1)
    ? normalize(across)
    : perpendicularFrame(along).u;
  const middle: IAutoMovieVector3 = addScaled(a, along, run / 2);
  return "radius" in shape
    ? primitiveForm(
        { type: "capsule", radius: shape.radius, height: run },
        facing(middle, along, up),
      )
    : primitiveForm(
        { type: "box", width: run, height: shape.thickness, depth: shape.width },
        facing(middle, up, along),
      );
}
