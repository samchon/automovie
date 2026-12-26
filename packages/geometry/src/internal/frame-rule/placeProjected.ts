import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity, inverse, rotateVector } from "../rotation/quaternion";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import {
  add,
  addScaled,
  cross,
  dot,
  scale,
  subtract,
} from "../vectors/vector3";
import type { FrameDoubt } from "./FrameDoubt";
import type { IFrameMeeting } from "./IFrameMeeting";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameSurface } from "./IFrameSurface";
import type { IRuledFrame } from "./IRuledFrame";
import { fixFrame } from "./fixFrame";
import { meetFrameSurfaces } from "./meetFrameSurfaces";
import { relayFrames } from "./relayFrames";

/**
 * Dimensionless grazing / collinearity cutoff (`1e-6`, unit-vector inner product
 * and norm) bounding projection velocity sensitivity to `<= 10^6` across all
 * length scales; below this threshold the fallback branch runs and reports a `FrameDoubt`.
 */
const UNSETTLED: number = 1e-6;

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Lay a frame along a line onto the first surface that it meets, which carries it
 * whole.
 *
 * With `n` the normal, `e` the line, `a` the speed of its start and `b` that of the
 * surface at the place, the place moves with `v = a + t e`, where
 * `t = n.(b - a) / (n.e)`. The normal turns with the surface and with the place on
 * it, by `n'`. The frame turns with `n x n' + s n`, where `s` keeps `+Z` on the part
 * along the surface of the direction that it is laid from.
 *
 * What stands on a surface lies in it by up to `sunk`, on either side. A start that
 * has sunk in by no more stands on the surface, and its line meets it there.
 *
 * The inputs that `shares` counts are the start and then the surfaces. Where the
 * frame stays at its start, the start carries it.
 *
 * @param along Unit direction in world axes.
 * @reference Ericson (2004), "Real-Time Collision Detection", §5.3 (ray-plane
 *   projection); Murray, Li & Sastry (1994), "A Mathematical Introduction to
 *   Robotic Manipulation", §2 (tangent-plane frame velocity transport).
 */
export function placeProjected(
  of: IFramePlace,
  surfaces: readonly IFrameSurface[],
  along: IAutoMovieVector3,
  sunk: number,
): IRuledFrame {
  const give = (
    value: IFramePlace,
    carrier: number,
    doubt: FrameDoubt | null,
  ): IRuledFrame => ({
    value,
    shares: [of, ...surfaces].map((_, input) => (input === carrier ? 1 : 0)),
    doubt,
  });
  const met: IFrameMeeting | null = meetFrameSurfaces(
    of.at.position,
    along,
    surfaces,
    sunk,
  );
  if (met === null) return give(of, 0, "meets-nothing");
  const { normal, turn }: IFrameMeeting = met;
  const against: number = dot(normal, along);
  if (Math.abs(against) < UNSETTLED) return give(of, 0, "runs-along");

  const ahead: IAutoMovieVector3 = rotateVector(of.at.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const up: IAutoMovieVector3 = rotateVector(of.at.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const laid = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    addScaled(one, normal, -dot(normal, one));
  const share: IAutoMovieVector3 = laid(ahead);
  const stands: boolean = dot(share, share) < UNSETTLED * UNSETTLED;
  // A frame that was tipped until its +Z stood on the surface came there with its
  // +Y pointing back, or ahead where it hangs.
  const from: IAutoMovieVector3 = stands
    ? scale(up, dot(normal, ahead) > 0 ? -1 : 1)
    : ahead;
  const way: IAutoMovieVector3 = laid(from);
  const size: number = dot(way, way);
  const front: IAutoMovieVector3 = scale(way, 1 / Math.sqrt(size));
  const side: IAutoMovieVector3 = cross(normal, way);
  const position: IAutoMovieVector3 = addScaled(
    of.at.position,
    along,
    met.distance,
  );

  const follow = (
    linear: IAutoMovieVector3,
    tilt: IAutoMovieVector3,
    swing: IAutoMovieVector3,
  ): IFramePlace.ITwist => ({
    linear,
    angular: addScaled(
      cross(normal, tilt),
      normal,
      dot(addScaled(swing, tilt, -dot(normal, from)), side) / size,
    ),
  });
  const { link }: IFrameSurface = surfaces[met.surface]!;
  const { position: origin, rotation }: IAutoMovieRigidTransform = link.at;
  const value: IFramePlace = relayFrames(
    {
      position,
      rotation: quaternionFromBasis(cross(normal, front), normal, front),
    },
    [
      {
        of,
        rule: ({ linear, angular }) => {
          const speed: IAutoMovieVector3 = addScaled(
            linear,
            along,
            -dot(normal, linear) / against,
          );
          return follow(speed, turn(speed), cross(angular, from));
        },
      },
      {
        of: fixFrame(link, {
          position: rotateVector(inverse(rotation), subtract(position, origin)),
          rotation: identity(),
        }),
        rule: ({ linear, angular }) => {
          const speed: IAutoMovieVector3 = scale(
            along,
            dot(normal, linear) / against,
          );
          return follow(
            speed,
            add(cross(angular, normal), turn(subtract(speed, linear))),
            NONE,
          );
        },
      },
    ],
  );
  return give(value, 1 + met.surface, stands ? "stands-upright" : null);
}
