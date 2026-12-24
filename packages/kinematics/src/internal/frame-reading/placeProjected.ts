import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySurfaceLineOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addWarnings } from "../staged-answers/addWarnings";
import type { IFramePlace } from "./IFramePlace";
import type { IFrameScene } from "./IFrameScene";
import { assumeFrame } from "./assumeFrame";
import { fixFrame } from "./fixFrame";
import { listLines } from "./listLines";
import { placeLink } from "./placeLink";
import { relayFrames } from "./relayFrames";

/** Below it the frame would move or turn a million times as fast as what it follows. */
const UNSETTLED: number = 1e-6;

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Lay a frame along a line onto the first surface that it meets.
 *
 * With `n` the normal, `e` the line, `v_o` the speed of its start and `v_s` that of the surface at
 * the place, the place moves with `v = v_o + t e` with `t = n·(v_s − v_o)/(n·e)`. The normal turns with
 * the surface and with the place on it: `n' = ω_s × n + W(v − v_s)`. The frame turns with
 * `n × n' + s n`, where `s = (r' − (n·r) n')·(n × k)/|k|²` keeps `+Z` on `k`, the part along the surface
 * of the direction `r` that it is laid from.
 *
 * What stands on a surface lies in it by up to the tolerance of the staging, on either side. A start that
 * has sunk in by no more stands on the surface, and its line meets it there.
 *
 * A line that meets nothing, or runs along the surface that it meets, leaves the frame where it
 * starts, and that is told.
 */
export function placeProjected(
  scene: IFrameScene, of: IFramePlace, bodies: Int32Array, along: IAutoMovieVector3,
): IAutoMovieStagingResult<IFramePlace> {
  const { add, addScaled, cross, dot, scale, subtract } = AutoMovieGeometryVector3;
  const { rotateVector } = AutoMovieGeometryQuaternion;
  const absent: readonly number[] = Array.from(bodies).filter(
    (body) => (scene.links[body] ?? null) === null,
  );
  const passed: readonly IAutoMovieStagingResult<IFramePlace>[] = absent.map(
    (body) =>
      assumeFrame(
        of,
        body,
        "A body with a place at this moment",
        `A frame is laid onto ${scene.bodies[body]!.rig.rig.id}, which has no place at this moment, so its line passes by it.`,
        "Place that body first, or name a body that is present.",
      ),
  );
  const met: IMet | null = meet();
  if (met === null)
    return addWarnings(assumeFrame(
      of, 0, "A surface on the way of the line", "A frame is laid onto a surface along a line, and the line meets none, so the frame stays where the line starts.",
      "Name a body that lies on the line, or another direction.",
    ), passed);
  const { normal, turn } = met;
  const against: number = dot(normal, along);
  if (Math.abs(against) < UNSETTLED)
    return addWarnings(assumeFrame(
      of, against, "A line that comes down onto the surface", "A frame is laid onto a surface along a line that runs along it, so its place there is not settled, and it stays where the line starts.",
      "State a direction toward the surface.",
    ), passed);

  const [ahead, up]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    rotateVector(of.at.rotation, { x: 0, y: 0, z: 1 }),
    rotateVector(of.at.rotation, { x: 0, y: 1, z: 0 }),
  ];
  const laid = (one: IAutoMovieVector3): IAutoMovieVector3 => addScaled(
    one,
    normal,
    -dot(normal, one),
  );
  const share: IAutoMovieVector3 = laid(ahead);
  const stands: boolean = dot(share, share) < UNSETTLED * UNSETTLED;
  // A frame that was tipped until its +Z stood on the surface came there with its +Y pointing back, or ahead where it hangs.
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
  const at: IAutoMovieRigidTransform = {
    position,
    rotation: AutoMovieGeometryMath.quaternionFromBasis(
      cross(normal, front),
      normal,
      front,
    ),
  };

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
  const { position: origin, rotation }: IAutoMovieRigidTransform = placeLink(
    scene,
    met.body,
    met.link,
  )!.at;
  const own: IFramePlace = fixFrame(placeLink(scene, met.body, met.link)!, {
    position: rotateVector(
      AutoMovieGeometryQuaternion.inverse(rotation),
      subtract(position, origin),
    ),
    rotation: AutoMovieGeometryQuaternion.identity(),
  });
  const value: IFramePlace = relayFrames(at, [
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
      of: own,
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
  ]);
  return addWarnings(
    stands
      ? assumeFrame(
          value,
          90,
          "A frame whose +Z does not stand on the surface",
          "A frame is laid onto a surface on which its +Z stands upright, so it has no direction along it, and its +Y gives one.",
          "Turn the frame from which the line starts.",
        )
      : { success: true, value },
    passed,
  );

  function meet(): IMet | null {
    let first: IMet | null = null;
    for (const body of bodies) {
      if (absent.includes(body)) continue;
      for (
        const { link, body: solid, inWorld } of
        listLines(scene.bodies[body]!.rig)
      ) {
        const place: IAutoMovieRigidTransform | null = inWorld
          ? null
          : placeLink(scene, body, link)!.at;
        const back: IAutoMovieRigidTransform | null = place &&
          AutoMovieGeometryRigidTransform.inverse(place);
        const start: IAutoMovieVector3 = back
          ? AutoMovieGeometryRigidTransform.preparePoint(back)(of.at.position)
          : of.at.position;
        const found: AutoMovieGeometrySurfaceLineOperations.ISurfaceMeeting | null =
          AutoMovieGeometrySurfaceLineOperations.meetSurfaceLine(
            solid,
            start,
            back ? rotateVector(back.rotation, along) : along,
            scene.tolerance,
          );
        if (
          found === null ||
          (first !== null &&
          first.distance <= found.distance)
        )
          continue;
        const outward = (one: IAutoMovieVector3): IAutoMovieVector3 => (place
          ? rotateVector(place.rotation, one)
          : one);
        const { bend }: AutoMovieGeometrySurfaceLineOperations.ISurfaceMeeting = found;
        first = {
          distance: found.distance, normal: outward(found.normal), body, link,
          turn: (one) => {
            const { x, y, z }: IAutoMovieVector3 = back ? rotateVector(back.rotation, one) : one;
            const row = (at: number): number => bend[at]! * x + bend[at + 1]! * y + bend[at + 2]! * z;
            return outward({ x: row(0), y: row(3), z: row(6) });
          },
        };
      }
    }
    return first;
  }
}

/** Where the line meets the surface, in world axes. */
interface IMet {
  readonly distance: number;
  readonly normal: IAutoMovieVector3;
  readonly body: number;
  readonly link: number;
  /** The change of the normal for a movement over the surface. */
  readonly turn: (along: IAutoMovieVector3) => IAutoMovieVector3;
}
