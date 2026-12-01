import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

const HUMAN_STANCE_KNEE: number = 32;

/*
 * The root's height that flexes both knees `KNEE` degrees over the feet:
 * each leg's hip-to-ankle span at that flexion by the law of cosines on the
 * thigh and the shank, its vertical part over the foot's horizontal offset
 * from the hip, and the lower of the two legs.
 * Parameter body: The body.
 * Parameter root: The root's floor position, world metres.
 * Parameter yaw: The body's heading, degrees.
 * Parameter ankles: The ankles, world metres.
 * Returns: The root's height, metres.
 */
export function humanStanceSink(
  body: IAutoMovieMotionHumanBody,
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
): number {
  const t: number = body.measure.thigh;
  const k: number = body.measure.shank;
  const span: number = Math.sqrt(
    t * t + k * k + 2 * t * k * Math.cos((HUMAN_STANCE_KNEE * Math.PI) / 180),
  );
  let lowest: number = Number.POSITIVE_INFINITY;
  for (const side of ["left", "right"] as const) {
    const hip: IAutoMovieVector3 = humanFramePoint(
      { origin: { x: root.x, y: 0, z: root.z }, yaw },
      body.rest[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!,
    );
    const dx: number = hip.x - ankles[side].x;
    const dz: number = hip.z - ankles[side].z;
    const vertical: number = Math.sqrt(
      Math.max(0, span * span - dx * dx - dz * dz),
    );
    lowest = Math.min(lowest, ankles[side].y + vertical - hip.y);
  }
  return lowest;
}
