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

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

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
 * Returns: The root, world metres, over two ankle points, world metres, at a
 * heading, degrees.
 */
export function prepareStandRoot(
  body: IAutoMovieMotionHumanBody,
): (
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
) => IAutoMovieVector3 {
  const level: ReturnType<typeof prepareLevel> = prepareLevel(body);
  const quietLeft: IAutoMovieVector3 = {
    ...body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
    y: body.measure.ankleHeight,
  };
  const quietRight: IAutoMovieVector3 = {
    ...body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
    y: body.measure.ankleHeight,
  };
  const rested: IAutoMovieVector3 = level(
    { left: quietLeft, right: quietRight },
    0,
  );
  const left: ReturnType<typeof prepareReach> = prepareReach(
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
    rested,
    quietLeft,
  );
  const right: ReturnType<typeof prepareReach> = prepareReach(
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!,
    rested,
    quietRight,
  );
  return (feet, yaw) => {
    const placed: IAutoMovieVector3 = level(feet, yaw);
    const turned: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: placed, yaw });
    return {
      ...placed,
      y: Math.min(
        Math.min(placed.y, left(turned, feet.left)),
        right(turned, feet.right),
      ),
    };
  };
}

/*
 * The height a leg lets the root stand at over its ankle, with the quiet
 * stance's span.
 */
function prepareReach(
  hip: IAutoMovieVector3,
  rested: IAutoMovieVector3,
  quiet: IAutoMovieVector3,
): (
  turned: (local: IAutoMovieVector3) => IAutoMovieVector3,
  foot: IAutoMovieVector3,
) => number {
  const span: number = AutoMovieEngineVector3.distance(
    AutoMovieEngineVector3.add(rested, hip),
    quiet,
  );
  const squared: number = span * span;
  return (turned, foot) => {
    const at: IAutoMovieVector3 = turned(hip);
    const across: number = Math.hypot(at.x - foot.x, at.z - foot.z);
    return (
      foot.y + Math.sqrt(Math.max(0, squared - across * across)) - hip.y
    );
  };
}

/*
 * The root before the legs' reach: over the feet's midpoint, leaned, `STAND_DROP`
 * below the rest height.
 */
function prepareLevel(
  body: IAutoMovieMotionHumanBody,
): (
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
) => IAutoMovieVector3 {
  const l: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const r: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const middle: IAutoMovieVector3 = {
    x: (l.x + r.x) / 2,
    y: 0,
    z: (l.z + r.z) / 2,
  };
  const leaned: IAutoMovieVector3 = { x: 0, y: 0, z: body.upright.lean };
  const ankle: number = body.measure.ankleHeight;
  return (feet, yaw) => {
    const turned: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
    const mid: IAutoMovieVector3 = turned(middle);
    const lean: IAutoMovieVector3 = turned(leaned);
    return {
      x: (feet.left.x + feet.right.x) / 2 - mid.x + lean.x,
      y: (feet.left.y + feet.right.y) / 2 - ankle - STAND_DROP,
      z: (feet.left.z + feet.right.z) / 2 - mid.z + lean.z,
    };
  };
}
