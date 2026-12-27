import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { compose, of } from "../rigid-transforms/transform";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IClearanceSolid } from "./IClearanceSolid";

export function clearanceSolid(
  name: string, placement: IAutoMovieTransform, form: Pick<IModelForm, "solid" | "frame">,
): IClearanceSolid {
  const { solid } = form;
  if (!solid)
    throw new RangeError(`Clearance requires a convex solid on ${name}`);
  for (const key of ["x", "y", "z"] as const)
    if (placement.scale[key] !== 1 || form.frame.scale[key] !== 1)
      throw new RangeError(`Clearance requires a rigid placement on ${name}`);
  const { translation: position, rotation }: IAutoMovieTransform = compose(
    compose(placement, form.frame),
    of(solid.transform.position, solid.transform.rotation),
  );
  const core: ISeparationCore = prepareSeparationCore({
    ...solid,
    transform: { position, rotation },
  });
  const { vertices, radius } = core;
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let at: number = 0; at < vertices.length; at += 3)
    for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
      min[key] = Math.min(min[key], vertices[at + axis]! - radius);
      max[key] = Math.max(max[key], vertices[at + axis]! + radius);
    }
  return { core, min, max };
}
