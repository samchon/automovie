import type {
  IAutoMovieModelJointTravel,
  IAutoMovieMotionBranch,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jointTraits } from "../affordance-admission/jointTraits";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { squareOf } from "../scalar-arithmetic/squareOf";
import { cross, dot } from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { invertFrame } from "./invertFrame";
import { placementExtent } from "./placementExtent";

/**
 * The round bar that bends and weighs as what a turning joint carries out along its
 * `+X`.
 *
 * A section of the area `A` and the second moment `I` about its neutral line bends as a
 * round bar of the radius `2 √(I / A)` whose stiffness and density are scaled by the
 * ratio of the two areas. `I` and `A` are the second moment and the volume of the solids
 * over their length, so a round tube gives `π (R⁴ − r⁴) / 4` and a board `b h³ / 12`. The
 * width that meets the wind becomes the drag, and the leaves keep theirs.
 */
export function jointBeam(
  placed: ReadonlyMap<string, IModelPlacement>, joint: IAutoMovieModelJointTravel,
  frame: IAutoMovieTransform, beam: IAutoMovieModelJointTravel.IBeam,
): IAutoMovieMotionBranch {
  const { turns, way } = jointTraits(joint);
  if (!turns)
    throw new RangeError(`Joint ${joint.id} slides, so nothing bends on it`);
  if (
    beam.density <= 0 ||
    beam.stiffness <= 0 ||
    beam.leaves < 0 ||
    beam.damping <= 0 ||
    beam.damping >= 1
  )
    throw new RangeError(`Invalid beam material on ${joint.id}`);
  const inward: IAutoMovieTransform = invertFrame(frame);
  const parts: readonly IModelPlacement[] = joint.carries.flatMap((id) => {
    const part = placed.get(id);
    return part ? [{ ...part, frame: compose(inward, part.frame) }] : [];
  });
  /** The way it bends, square to the axis and to its own length. */
  const aside: IAutoMovieVector3 = cross(way, { x: 1, y: 0, z: 0 });
  const solids = parts.flatMap(({ frame: at, forms }) => forms.flatMap((
    form,
  ) => {
    if (!form.volume) return [];
    const { translation: position, rotation } = compose(at, form.frame);
    const { x, y, z } = rotateVector(inverse(multiply(rotation, form.inertiaRotation)), aside);
    const { unit } = form;
    return [{
      volume: form.volume,
      off: dot(preparePoint({ position, rotation })(form.centroid), aside),
      // The moments about two axes, less that about the third, are twice the spread along it.
      spread: (x * x * (unit.y + unit.z - unit.x) + y * y * (unit.z + unit.x - unit.y) + z * z * (unit.x + unit.y - unit.z)) / 2,
    }];
  }));
  const volume: number = solids.reduce((sum, solid) => sum + solid.volume, 0);
  if (!volume) throw new RangeError(`Beam ${joint.id} carries no solid`);
  const { min, max } = placementExtent(parts);
  if (max.x <= 0 || max.x <= min.x)
    throw new RangeError(`Beam ${joint.id} carries nothing out along the joint's +X`);
  const middle: number = solids.reduce((sum, { volume: v, off }) => sum + v * off, 0) /
    volume;
  const spread: number = solids.reduce((sum, solid) =>
    sum + solid.volume * (solid.spread + squareOf(solid.off - middle)), 0) / volume;
  const radius: number = 2 * Math.sqrt(spread);
  const share: number = volume / ((max.x - min.x) * Math.PI * radius * radius);
  const width: number = Math.abs(way.x) * (max.x -
    min.x) + Math.abs(way.y) * (max.y -
    min.y) +
    Math.abs(way.z) * (max.z - min.z);
  const drag: number = width / (2 * radius);
  return {
    length: max.x,
    radius,
    tip: radius,
    stiffness: beam.stiffness * share,
    density: beam.density * share,
    leaves: beam.leaves / drag,
    drag,
    damping: beam.damping,
  };
}
