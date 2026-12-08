import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareStandRootLevel as prepareLevel } from "./prepareStandRootLevel";
import { prepareStandRootReach as prepareReach } from "./prepareStandRootReach";

/**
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
