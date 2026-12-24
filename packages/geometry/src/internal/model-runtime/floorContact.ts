import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axis, compose, facing } from "../rigid-transforms/transform";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { addScaled, cross, dot, subtract } from "../vectors/vector3";
import { NoFloorContact } from "./NoFloorContact";
import { modelSolidCore } from "./modelSolidCore";

/**
 * Find where a part first touches the floor as it turns about an axis.
 *
 * Every solid is the hull of its core points widened by one radius, so its lowest point
 * lies one radius under the lowest core point. The vertical component of Rodrigues'
 * formula gives the turn at which each core point comes down to that height, and the
 * first of all wins.
 *
 * @param tell Hears of a part that lies under the floor before it turns, whose lowest
 *   point then answers, and of a solid that is missing. Without it either throws.
 */
export function floorContact(
  frame: IAutoMovieTransform, forms: readonly IModelForm[], about: IAutoMovieTransform, most: number = 360,
  tell: (reason: string) => void = (reason) => {
  throw new RangeError(reason);
},
): IAutoMovieTransform {
  if (most <= 0 || most > 360) throw new RangeError("Invalid floor turn");
  const direction: IAutoMovieVector3 = axis(about, "x");
  const solids = forms.flatMap(({ solid, frame: own }) =>
    solid ? [{ solid, own }] : [],
  );
  if (!solids.length) throw new RangeError("A floor contact needs a solid");
  if (solids.length < forms.length)
    tell("A shape without a solid cannot touch the floor, so the others do");
  let first: number = Infinity;
  let deepest: number = Infinity;
  let touching: { point: IAutoMovieVector3; radius: number } | undefined;
  const period: number = Math.PI * 2;
  for (const { solid, own } of solids) {
    const placed: IAutoMovieTransform = compose(frame, own);
    const point = preparePoint({
      position: placed.translation,
      rotation: placed.rotation,
    });
    const { points, radius } = modelSolidCore(solid);
    for (const local of points) {
      const p: IAutoMovieVector3 = point(local);
      const low: number = p.y - radius;
      if (low <= 0) {
        if (low < deepest) touching = { point: p, radius };
        deepest = Math.min(deepest, low);
        first = 0;
        continue;
      }
      const arm: IAutoMovieVector3 = subtract(p, about.translation);
      const axial: number = direction.y * dot(direction, arm);
      const a: number = arm.y - axial;
      const b: number = cross(direction, arm).y;
      const c: number = radius - about.translation.y - axial;
      const reach: number = hypotBinary64(a, b);
      if (Math.abs(c) > reach || !reach) continue;
      const phase: number = atan2Binary64(b, a);
      const offset: number = acosBinary64(c / reach);
      for (const root of [phase - offset, phase + offset]) {
        const angle: number = (root < 0 ? root + period : root) *
          (180 /
          Math.PI);
        if (angle <= most && angle < first) {
          touching = { point: p, radius };
          first = angle;
        }
      }
    }
  }
  if (!touching)
    throw new NoFloorContact("Nothing reaches the floor in the declared turn");
  // Placing a part on the floor may round it as far under as a mesh welds.
  if (deepest < -placeWeldDistance([touching.point]))
    tell(`The part lies ${-deepest} m under the floor before it turns, so its lowest point answers`);
  const out: IAutoMovieVector3 = rotateVector(
    prepareAxisAngle(direction)(-first),
    { x: 0, y: -1, z: 0 },
  );
  return facing(
    addScaled(touching.point, out, touching.radius),
    out,
    direction,
  );
}
