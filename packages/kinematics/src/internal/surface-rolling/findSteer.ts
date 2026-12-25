import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { standingFrame } from "../least-work/standingFrame";
import type { IRollingPair } from "./IRollingPair";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { placeCarried } from "./placeCarried";
import { sweptLink } from "./sweptLink";
import { touchRound } from "./touchRound";

/**
 * Find the coordinate that steers a round side, or `null` where none does: the nearest turn
 * above it that is more upright on the plane than level, at rest.
 *
 * A turn that is level, such as that of a sprung arm, moves the round side up and down and
 * steers nothing.
 *
 * @param spin The coordinate that turns the round side about its own axis.
 */
export function findSteer(
  staging: IAutoMovieResolvedStaging,
  pair: IRollingPair,
  spin: number,
): ISteer | null {
  const { flat, round, surface } = pair;
  if (surface.rolls === null) return null;
  const { rig, start } = staging.bodies[round.body]!;
  const turning: number[] = [];
  for (let link: number = round.link; link > 0; link = rig.links[link]!.parent) {
    const { first, count } = rig.links[link]!;
    for (
      let coordinate: number = first + count -
      1;
      coordinate >= first;
      --coordinate
    )
      if (coordinate !== spin && rig.coordinates[coordinate]!.motion === "turn")
        turning.push(coordinate);
  }
  if (turning.length === 0) return null;

  const { rotateVector } = AutoMovieGeometryQuaternion;
  const plane: IAutoMovieRigidTransform | null = standingFrame(staging, flat);

  const around: IAutoMovieRigidTransform | null = start === null
    ? null
    : standingFrame(staging, start.in);
  const root: IAutoMovieRigidTransform = around === null
    ? (start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() })
    : AutoMovieGeometryRigidTransform.prepareCompose(around)(start!.place);
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
    root.rotation,
  );
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    pose: {
      body: round.body,
      root: { ...root, rotation },
      values: Float64Array.from(rig.coordinates, ({ rest }): number => rest),
      velocity: REST_VELOCITY,
      rates: new Float64Array(rig.coordinates.length),
    },
    want: { velocities: true, derivatives: Int32Array.of(round.link) },
  });
  if (!swept.success) return null;
  const change: Float64Array = swept.value.derivatives![0]!;
  const width: number = 6 + rig.coordinates.length;
  const { add, addScaled, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const read = (coordinate: number, first: 0 | 3): IAutoMovieVector3 => {
    const [x, y, z]: readonly number[] = [0, 1, 2].map(
      (row: number): number => change[(first + row) * width + 6 + coordinate]!,
    );
    return { x: x!, y: y!, z: z! };
  };

  const under: IPlaceState = {
    at: plane ?? { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    velocity: REST_VELOCITY,
  };
  const link: IPlaceState = sweptLink(swept.value, round.link);
  const place: IPlaceState = placeCarried(link, {
    at: round.transform,
    velocity: REST_VELOCITY,
  });
  const { arm, up } = touchRound(pair, placeSeenFrom(under, place));
  const normal: IAutoMovieVector3 = rotateVector(under.at.rotation, up);
  const coordinate: number | undefined = turning.find(
    (one: number): boolean => Math.abs(dot(normal, read(one, 3))) > Math.SQRT1_2,
  );
  if (coordinate === undefined) return null;

  const touch: IAutoMovieVector3 = subtract(
    add(place.at.position, rotateVector(under.at.rotation, arm)),
    link.at.position,
  );
  // Its speed for one radian of the turn is its distance from the axis.
  const speed: IAutoMovieVector3 = add(
    scale(read(coordinate, 0), AutoMovieGeometryMath.degrees(1)),
    cross(read(coordinate, 3), touch),
  );
  return {
    coordinate,
    trail: length(addScaled(speed, normal, -dot(speed, normal))),
  };
}

/** What steers a round side. */
interface ISteer {
  /** Number of the coordinate. */
  readonly coordinate: number;

  /** Metres along the plane of touch from its axis to the touch, at rest. */
  readonly trail: number;
}
