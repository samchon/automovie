import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";

/**
 * Sections across a limb. Their middle follows the quadratic B-spline that the
 * joints control, so it is straight half way along a bone and rounds each
 * joint. The sections turn with it from one middle of a bone to the next, which
 * keeps them from meeting on the inner side of a short bone's bend. The front
 * axis turns with them without a twist.
 *
 * @param joints At least two joints of the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @returns Frame at a place counted in bones from the first joint. It goes on along the end bones.
 */
export function frameHumanLimb(
  joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
): (place: number) => IHumanRigFrame {
  const bones: AutoMovieVector3Tuple[] = joints.slice(1).map((joint, i) =>
    direct(V.sub(joint, joints[i]!)),
  );
  const fronts: AutoMovieVector3Tuple[] = [
    direct(
      V.combine([
        [1, front],
        [-V.dot(front, bones[0]!), bones[0]!],
      ]),
    ),
  ];
  const bends: { readonly axis: AutoMovieVector3Tuple; readonly angle: number }[] = [];
  for (let i: number = 1; i < bones.length; ++i) {
    const before: AutoMovieVector3Tuple = fronts[i - 1]!;
    const cross: AutoMovieVector3Tuple = V.cross(bones[i - 1]!, bones[i]!);
    const angle: number = Math.atan2(
      Math.hypot(...cross),
      V.dot(bones[i - 1]!, bones[i]!),
    );
    // A straight joint turns about any axis by nothing.
    const axis: AutoMovieVector3Tuple = V.unit(cross) ?? before;
    bends.push({ axis, angle });
    fronts.push(rotate(before, axis, angle));
  }
  return (place) => {
    const bone: number = Math.min(
      bones.length - 1,
      Math.max(0, Math.floor(place)),
    );
    const origin: AutoMovieVector3Tuple = V.combine([
      [bone + 1 - place, joints[bone]!],
      [place - bone, joints[bone + 1]!],
    ]);
    const joint: number = Math.round(place);
    const bend: { readonly axis: AutoMovieVector3Tuple; readonly angle: number } | undefined = bends[joint -
      1];
    if (!bend) return frame(origin, bones[bone]!, fronts[bone]!);
    const t: number = place - joint + 0.5;
    const angle: number = bend.angle * t * t * (3 - 2 * t);
    const middle: AutoMovieVector3Tuple = V.combine([
      [(1 - t) ** 2 / 2, joints[joint - 1]!],
      [0.5 + t - t * t, joints[joint]!],
      [t * t / 2, joints[joint + 1]!],
    ]);
    return frame(
      middle,
      rotate(bones[joint - 1]!, bend.axis, angle),
      rotate(fronts[joint - 1]!, bend.axis, angle),
    );
  };
}

function frame(
  origin: AutoMovieVector3Tuple,
  along: AutoMovieVector3Tuple,
  front: AutoMovieVector3Tuple,
): IHumanRigFrame {
  return { origin, along, front, side: V.cross(along, front) };
}

function direct(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = V.unit(v);
  if (!unit) throw new RangeError("Two joints of a limb coincide.");
  return unit;
}

/** Rodrigues' rotation about a unit axis. */
function rotate(
  v: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  angle: number,
): AutoMovieVector3Tuple {
  const c: number = Math.cos(angle);
  return V.combine([
    [c, v],
    [Math.sin(angle), V.cross(axis, v)],
    [(1 - c) * V.dot(axis, v), axis],
  ]);
}
