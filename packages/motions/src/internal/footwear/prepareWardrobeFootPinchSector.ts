import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWardrobeFootPinchSector } from "./IWardrobeFootPinchSector";
import type { IWardrobeFootHandEnvelope } from "./prepare-wardrobe-foot-hand-envelope/IWardrobeFootHandEnvelope";

/**
 * Prepare a floor-clear heel-wall contact sector on the wrist's roll circle.
 * The fixed contact and bounded axial rotation form the pose region sampled
 * together with the elbow swivel.
 * @see https://doi.org/10.1177/0278364910396389
 */
export function prepareWardrobeFootPinchSector(
  wrist: IAutoMovieMotionHumanHand.IWrist,
  contact: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  groundY: number,
  envelope: Pick<IWardrobeFootHandEnvelope, "lowest">,
): IWardrobeFootPinchSector | undefined {
  const pivot = AutoMovieCoreVector3.add(
    wrist.point,
    AutoMovieCoreQuaternion.rotateVector(wrist.rotation, contact),
  );
  const up = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(wrist.rotation),
    { x: 0, y: 1, z: 0 },
  );
  const outward = AutoMovieCoreVector3.scale(contact, -1);
  const radial = AutoMovieCoreVector3.addScaled(
    outward,
    normal,
    -AutoMovieCoreVector3.dot(outward, normal),
  );
  const towardUp = AutoMovieCoreVector3.addScaled(
    up,
    normal,
    -AutoMovieCoreVector3.dot(up, normal),
  );
  const zenith = (180 / Math.PI) * Math.atan2(
    AutoMovieCoreVector3.dot(normal, AutoMovieCoreVector3.cross(radial, towardUp)),
    AutoMovieCoreVector3.dot(radial, towardUp),
  );
  const floor = groundY + AutoMovieCoreFilmTolerance.RIGID;
  const spin = AutoMovieCoreQuaternion.prepareAxisAngle(normal);
  function at(degrees: number): IAutoMovieMotionHumanHand.IWrist {
    if (degrees === 0) return wrist;
    const rotation = AutoMovieCoreQuaternion.multiply(
      wrist.rotation,
      spin(degrees),
    );
    return {
      point: AutoMovieCoreVector3.subtract(
        pivot,
        AutoMovieCoreQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    };
  }
  function clears(degrees: number): boolean {
    const candidate = at(degrees);
    return candidate.point.y + envelope.lowest(candidate.rotation) >= floor;
  }
  if (AutoMovieCoreVector3.length(towardUp) <= 1e-9)
    return clears(0) ? { wrist, turn: { from: -180, to: 180 } } : undefined;

  // Keep the anatomical upper sector around zenith. The extra five degrees
  // at each horizon admit shallow outward grips when the exact envelope clears.
  const below = zenith - 95;
  const above = zenith + 95;
  const preferred = Math.min(above, Math.max(below, 0));
  const seed = [preferred, zenith, (below + zenith) / 2, (above + zenith) / 2, below, above]
    .find(clears);
  if (seed === undefined) return undefined;
  function edge(endpoint: number): number {
    if (clears(endpoint)) return endpoint;
    return AutoMovieCoreMath.bracketedBisection(
      clears,
      seed!,
      endpoint,
      AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
      "lower",
    );
  }
  return {
    wrist: at(seed),
    turn: {
      from: Math.max(-180, edge(below) - seed),
      to: Math.min(180, edge(above) - seed),
    },
  };
}
