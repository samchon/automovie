import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { fingerWrap } from "./fingerWrap";
import type { IClosingHand } from "./IClosingHand";
import type { IPinch } from "./IPinch";
import { thumbWrap } from "./thumbWrap";

/**
 * Prepare the pose in which a hand's thumb and index finger meet pad to pad, and
 * where in the hand they meet.
 *
 * The index is half bent and the thumb goes to its pad. Where the thumb's ranges
 * end short of it, the index comes to meet the thumb, in turns: alternating
 * projection between what either tip can reach. Each round brings the pads
 * nearer by more than a film can show or ends the search, so a hand whose pads
 * cannot meet stops where they are nearest.
 */
export function preparePinch({ digits, knuckle }: Pick<IClosingHand, "digits" | "knuckle">): IPinch {
  const index = digits.get("Index")!, thumb = digits.get("Thumb")!;
  const apart: number = index.links.at(-1)!.radius + thumb.links.at(-1)!.radius;
  const tipOf = (cores: readonly (readonly [Vector, Vector])[]): Vector => cores.at(-1)![1];
  /** The way out of the index finger's pad: the way its tip goes when the last joint bends. */
  function padOf(joints: readonly IAutoMovieJointPose[]): Vector {
    const last: IAutoMovieJointPose = joints.at(-1)!;
    const [a, b] = index.place([...joints.slice(0, -1), { ...last, flexion: (last.flexion ?? 0) + 90 }]).at(-1)!;
    return V.normalize(V.subtract(b, a));
  }
  let finger: readonly IAutoMovieJointPose[] = fingerWrap(index, 0.5)[1]!;
  let opposed: readonly IAutoMovieJointPose[] = thumbWrap(thumb, knuckle)[1]!;
  let normal: Vector = padOf(finger);
  let tip: Vector = tipOf(index.place(finger));
  for (let miss: number = Infinity;;) {
    const wanted: Vector = V.addScaled(tip, normal, apart);
    opposed = thumb.aim(opposed, wanted);
    const reached: Vector = tipOf(thumb.place(opposed));
    const next: number = V.distance(reached, wanted);
    if (next <= Film.FILM_REFINEMENT || miss - next < Film.FILM_REFINEMENT) break;
    miss = next;
    finger = index.aim(finger, V.addScaled(reached, normal, -apart));
    normal = padOf(finger);
    tip = tipOf(index.place(finger));
  }
  const [from, to] = index.place(finger).at(-1)!;
  const socket: IAutoMovieRigidTransform = {
    position: V.addScaled(tip, normal, index.links.at(-1)!.radius),
    rotation: Rotation.aimPlane({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, normal, V.normalize(V.subtract(to, from)), 0),
  };
  return { index: finger, thumb: opposed, socket };
}
