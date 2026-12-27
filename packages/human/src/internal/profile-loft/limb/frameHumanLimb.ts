import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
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
): IHumanLimbFrame {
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
    const angle: number = AutoMovieGeometryMath.atan2(
      bendSine(cross),
      V.dot(bones[i - 1]!, bones[i]!),
    );
    // A straight joint turns about any axis by nothing.
    const axis: AutoMovieVector3Tuple = V.unit(cross) ?? before;
    bends.push({ axis, angle });
    fronts.push(V.rotate(before, axis, angle));
  }
  // Section searches need the plane alone. Transport the front and side
  // only when drawing the section, keeping the same origin and normal.
  function read(place: number): IHumanRigFrame;
  function read(place: number, point: AutoMovieVector3Tuple): number;
  function read(
    place: number,
    point?: AutoMovieVector3Tuple,
  ): IHumanRigFrame | number {
    const joint: number = Math.round(place);
    const bend: { readonly axis: AutoMovieVector3Tuple; readonly angle: number } | undefined = bends[joint -
      1];
    let origin: AutoMovieVector3Tuple;
    let along: AutoMovieVector3Tuple;
    let ahead: AutoMovieVector3Tuple;
    if (bend) {
      const t: number = place - joint + 0.5;
      const angle: number = bend.angle *
        AutoMovieGeometryUnitStepOperations.smoothstep(t);
      const rest: number = 1 - t;
      origin = V.combine([
        [rest * rest / 2, joints[joint - 1]!],
        [0.5 + t - t * t, joints[joint]!],
        [t * t / 2, joints[joint + 1]!],
      ]);
      along = V.rotate(bones[joint - 1]!, bend.axis, angle);
      if (point) return V.dot(along, V.sub(point, origin));
      ahead = V.rotate(fronts[joint - 1]!, bend.axis, angle);
    } else {
      const bone: number = Math.min(
        bones.length - 1,
        Math.max(0, Math.floor(place)),
      );
      origin = V.combine([
        [bone + 1 - place, joints[bone]!],
        [place - bone, joints[bone + 1]!],
      ]);
      along = bones[bone]!;
      if (point) return V.dot(along, V.sub(point, origin));
      ahead = fronts[bone]!;
    }
    return { origin, along, front: ahead, side: V.cross(along, ahead) };
  }
  return Object.assign((place: number): IHumanRigFrame => read(place), {
    ahead: (point: AutoMovieVector3Tuple, place: number): number =>
      read(place, point),
  });
}

interface IHumanLimbFrame {
  (place: number): IHumanRigFrame;
  /** Signed distance from a point to the section plane, in millimetres. */
  ahead(point: AutoMovieVector3Tuple, place: number): number;
}

/** Preserve the scaled, compensated length of a bend's cross product, including shallow turns. */
function bendSine(cross: AutoMovieVector3Tuple): number {
  const scale: number = Math.max(
    Math.abs(cross[0]),
    Math.abs(cross[1]),
    Math.abs(cross[2]),
  );
  if (scale === 0) return 0;
  let sum: number = 0;
  let lost: number = 0;
  for (const component of cross) {
    const ratio: number = component / scale;
    const square: number = ratio * ratio - lost;
    const next: number = sum + square;
    lost = next - sum - square;
    sum = next;
  }
  return scale * Math.sqrt(sum);
}

function direct(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = V.unit(v);
  if (!unit) throw new RangeError("Two joints of a limb coincide.");
  return unit;
}
