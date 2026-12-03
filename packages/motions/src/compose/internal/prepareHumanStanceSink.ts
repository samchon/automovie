import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * The root's height that flexes both knees `KNEE` degrees over the feet:
 * each leg's hip-to-ankle span at that flexion by the law of cosines on the
 * thigh and the shank, its vertical part over the foot's horizontal offset
 * from the hip, and the lower of the two legs.
 * Parameter body: The body.
 * Returns: The reader of the root's height, metres, from the root's floor
 * position, world metres, the body's heading, degrees, and the ankles, world
 * metres.
 */
export function prepareHumanStanceSink(
  body: IAutoMovieMotionHumanBody,
): (
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => number {
  const t: number = body.measure.thigh;
  const k: number = body.measure.shank;
  const span: number = Math.sqrt(
    t * t + k * k + 2 * t * k * Math.cos((HUMAN_STANCE_KNEE * Math.PI) / 180),
  );
  const left: ReturnType<typeof prepareLeg> = prepareLeg(
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
    span,
  );
  const right: ReturnType<typeof prepareLeg> = prepareLeg(
    body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!,
    span,
  );
  return (
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number =>
    Math.min(left(root, yaw, ankles.left), right(root, yaw, ankles.right));
}

const HUMAN_STANCE_KNEE: number = 32;

/*
 * The root's height at which a leg of a span, its hip joint at rest given,
 * stands on an ankle.
 */
function prepareLeg(
  rest: IAutoMovieVector3,
  span: number,
): (
  root: IAutoMovieVector3,
  yaw: number,
  ankle: IAutoMovieVector3,
) => number {
  return (
    root: IAutoMovieVector3,
    yaw: number,
    ankle: IAutoMovieVector3,
  ): number => {
    const hip: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: root.x, y: 0, z: root.z },
      yaw,
    })(rest);
    const dx: number = hip.x - ankle.x;
    const dz: number = hip.z - ankle.z;
    const vertical: number = Math.sqrt(
      Math.max(0, span * span - dx * dx - dz * dz),
    );
    return ankle.y + vertical - hip.y;
  };
}
