import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { IEmbedded } from "../human-arm-trajectory-overlap/IEmbedded";

/** Reverse probes index body corners first, then exact obstacle shapes. */
export function nameEmbeddedArmPair(
  context: IContext,
  arm: number,
  station: number,
  pair: IEmbedded,
): string {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = context.frames[arm]![station]!;
  const part: number = pair.corner < frame.body.length
    ? frame.body[pair.corner]!.part
    : frame.shapes[pair.corner - frame.body.length]!.part;
  const owner: string = part < context.setups[arm]!.body.tangle.parts.length
    ? "the performer's"
    : "the external obstacle's";
  return `${owner} ${pair.bone} ${pair.short.toFixed(1)} mm inside the arm's ${pair.shape.bone} (collider part ${part})`;
}
