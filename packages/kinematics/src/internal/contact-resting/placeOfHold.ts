import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { placeLink } from "../frame-moving/placeLink";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "../mass-leading/IMassState";
import { massAt } from "../mass-leading/massAt";
import { holdOf } from "./holdOf";

/**
 * Compute the world centre of mass of `body` when `relation` holds its translation against a
 * bearer at `second`, keeping the body's current orientation from `beforeSecond`.
 *
 * Returns `null` when any translation direction is non-constant (`kept` or keyed) or either side
 * cannot be read yet.
 */
export function placeOfHold(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  relation: number,
  second: number,
  beforeSecond: number = second,
): IAutoMovieStagingResult<IAutoMovieVector3 | null> {
  const { passes, staging } = timed;
  const { frames } = staging.statements[relation]!;
  const [a, b] = frames.slice(0, 2);
  if (a?.type !== "fixed" || b?.type !== "fixed")
    return { success: true, value: null };
  const isFirst: boolean = a.body === body && (b.body !== body || a.link >= b.link);
  const [own, other]: readonly [IAutoMovieResolvedFrameFixed, IAutoMovieResolvedFrameFixed] =
    isFirst ? [a, b] : [b, a];
  if (own.body !== body) return { success: true, value: null };

  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  const shift: [number, number, number] = [0, 0, 0];
  for (const [axis, name] of (["x", "y", "z"] as const).entries()) {
    const direction: (typeof hold)[typeof name] = hold[name];
    if (direction === undefined) continue;
    if (direction.type !== "held" || typeof direction.value !== "number")
      return { success: true, value: null };
    shift[axis] = direction.value;
  }

  const bearerRead: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [other],
    second,
    "right",
  );
  if (!bearerRead.success) return bearerRead;
  const bearerFrame: IAutoMovieRigidTransform = bearerRead.value[0]!.at;

  const ownPose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: [body],
    second: beforeSecond,
    side: beforeSecond === timed.schedule.seconds[staging.bodies[body]!.from] ? "right" : "left",
  });
  if (!ownPose.success) return ownPose;
  const ownBody: IAutoMovieResolvedPose.IBody | undefined = ownPose.value.bodies[0];
  if (ownBody === undefined) return { success: true, value: null };
  const ownMass: IAutoMovieStagingResult<IMassState> = massAt(
    passes,
    staging,
    ownPose.value,
    [body],
  );
  if (!ownMass.success) return ownMass;
  const within: IAutoMovieStagingResult<IAutoMovieRigidTransform> = placeLink({
    passes,
    staging,
    body,
    link: own.link,
    pose: {
      bodies: [
        {
          body,
          root: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          values: ownBody.values,
          velocity: null,
          rates: null,
        },
      ],
    },
  });
  if (!within.success) return within;

  const ownLocal: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareCompose(
    within.value,
  )(own.transform).position;
  const bodyRot = ownBody.root.rotation;
  const comLocal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(bodyRot),
    AutoMovieGeometryVector3.subtract(
      ownMass.value.centre,
      ownBody.root.position,
    ),
  );
  const deltaLocal: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    comLocal,
    ownLocal,
  );
  const deltaWorld: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    bodyRot,
    deltaLocal,
  );
  const shiftVec: IAutoMovieVector3 = { x: shift[0], y: shift[1], z: shift[2] };
  const offsetWorld: IAutoMovieVector3 = isFirst
    ? AutoMovieGeometryVector3.scale(
        AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.multiply(
            bodyRot,
            AutoMovieGeometryRigidTransform.prepareCompose(within.value)(
              own.transform,
            ).rotation,
          ),
          shiftVec,
        ),
        -1,
      )
    : AutoMovieGeometryQuaternion.rotateVector(bearerFrame.rotation, shiftVec);
  return {
    success: true,
    value: AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.add(bearerFrame.position, offsetWorld),
      deltaWorld,
    ),
  };
}
