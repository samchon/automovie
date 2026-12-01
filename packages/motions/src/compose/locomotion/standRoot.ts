import { STAND_DROP } from "./STAND_DROP";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readUpright } from "./standUpright";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * The root of a quiet stance over two ankle points : the pelvis
 * over the feet's midpoint as it stands over its rest feet, shifted forward by
 * the upright alignment's lean (`standUpright`), `STAND_DROP` below its rest height
 * above the mean ankle plane, and lowered where feet set wider or staggered
 * than the rest feet (a fighting stance kept from the entry) would hold a hip
 * farther from its ankle than the quiet stance does, so each leg spans its foot
 * with the quiet stance's knee, as a person settles into a wide stance. The
 * quiet stance itself is unchanged.
 * Parameter body: The body.
 * Parameter feet: Ankle points, world metres.
 * Parameter yaw: The heading, degrees.
 * Returns: The root, world metres.
 */
export function standRoot(
  body: IAutoMovieMotionHumanBody,
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
): IAutoMovieVector3 {
  const placed: IAutoMovieVector3 = level(body, feet, yaw);
  const quiet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: {
      ...body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
      y: body.measure.ankleHeight,
    },
    right: {
      ...body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
      y: body.measure.ankleHeight,
    },
  };
  const rested: IAutoMovieVector3 = level(body, quiet, 0);
  let y: number = placed.y;
  for (const side of ["left", "right"] as const) {
    const hip: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!;
    const span: number = AutoMovieEngineVector3.distance(
      AutoMovieEngineVector3.add(rested, hip),
      quiet[side],
    );
    const turned: IAutoMovieVector3 = humanFramePoint(
      { origin: placed, yaw },
      hip,
    );
    const across: number = Math.hypot(
      turned.x - feet[side].x,
      turned.z - feet[side].z,
    );
    y = Math.min(
      y,
      feet[side].y +
        Math.sqrt(Math.max(0, span * span - across * across)) -
        hip.y,
    );
  }
  return { ...placed, y };
}

/*
 * The root before the legs' reach: over the feet's midpoint, leaned, `STAND_DROP`
 * below the rest height.
 */
function level(
  body: IAutoMovieMotionHumanBody,
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
): IAutoMovieVector3 {
  const l: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const r: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const mid: IAutoMovieVector3 = humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw },
    { x: (l.x + r.x) / 2, y: 0, z: (l.z + r.z) / 2 },
  );
  const lean: IAutoMovieVector3 = humanFramePoint(
    { origin: { x: 0, y: 0, z: 0 }, yaw },
    { x: 0, y: 0, z: readUpright(body).lean },
  );
  return {
    x: (feet.left.x + feet.right.x) / 2 - mid.x + lean.x,
    y:
      (feet.left.y + feet.right.y) / 2 -
      body.measure.ankleHeight -
      STAND_DROP,
    z: (feet.left.z + feet.right.z) / 2 - mid.z + lean.z,
  };
}
