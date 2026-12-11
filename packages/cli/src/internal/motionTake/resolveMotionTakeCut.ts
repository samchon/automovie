import {
  AutoMovieEngineEditorial,
  AutoMovieEngineMotionTake,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  IAutoMovieCut,
  IAutoMovieMotionTakeAnchor,
} from "@automovie/interface";

import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";
import type { verifyMotionTakeEditPrefix } from "./verifyMotionTakeEditPrefix";

/**
 * Admit the registered edit and resolve one exact occurrence through the
 * editorial owner.
 *
 * @param source The take source's edit and authored shots.
 * @param selection The saved anchor or the selected output time.
 * @returns The cut sequence, its prepared timeline and the resolved anchor.
 * @throws {Error} When the editorial owner refuses the edit or the selection.
 */
export function resolveMotionTakeCut(
  { edit, shots }: Pick<IAutoMovieCliMotionTakeSource, "edit" | "shots">,
  selection: Parameters<
    typeof AutoMovieEngineMotionTake.resolveMotionTakeAnchor
  >[2],
): Parameters<typeof verifyMotionTakeEditPrefix>[0] & {
  anchor: IAutoMovieMotionTakeAnchor;
} {
  const cut: IAutoMovieCut = AutoMovieEngineEditorial.cutSequence(edit, [
    ...shots,
  ]);
  if (!cut.success)
    throw new Error(
      `take-anchor: edit was refused ${JSON.stringify(cut.errors)}`,
    );
  if (cut.value === null)
    throw new Error("take-anchor: edit has no admitted cut sequence");
  const { sequence } = cut.value;
  const prepared: ReturnType<
    typeof AutoMovieEnginePlayback.preparePlaybackTimeline
  > = AutoMovieEnginePlayback.preparePlaybackTimeline(sequence, shots);
  return {
    sequence,
    shots,
    prepared,
    anchor: AutoMovieEngineMotionTake.resolveMotionTakeAnchor(
      sequence,
      prepared,
      selection,
    ),
  };
}
