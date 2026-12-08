import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The hip a planted leg stands from at an asked pitch: the push's own hip,
 * lowered along gravity as the posture's lowering lowers it to reach that
 * pitch's ankle (`lowerHumanPosture`, the planted leg's least knee bend
 * `HUMAN_POSTURE_KNEE`). The heel rule is a stance's, and read at an
 * unlowered hip beyond the leg's reach it has no lean to read: a gate that
 * kept the asked pitch there and the rule's pitch within reach switched
 * between the two where the hip crossed the reach, a 5 degree step of the
 * long jump's take-off foot 0.09 s into its push. Read at the hip the leg
 * stands from, the asked ankle is always within reach and the rule is
 * continuous through the push.
 * Parameter short: The lowering one leg asks of the root at the least knee bend
 * (`prepareHumanPostureShort`).
 * Returns: The reader of the hip the leg stands from, world metres, at the
 * push's unlowered take-off hip joint and the take-off ankle at the asked
 * pitch, world metres; undefined for an ankle horizontally beyond the leg's
 * reach, which no lowering helps.
 */
export function prepareJumpPushStanding(
  short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
  ): IAutoMovieVector3 | undefined => {
    const drop: number = short(hip, ankle);
    if (drop === -Infinity) return undefined;
    return drop > 0 ? { ...hip, y: hip.y - drop } : hip;
  };
}
