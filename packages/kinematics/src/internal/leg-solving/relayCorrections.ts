import type { IAutoMovieStagingResult } from "@automovie/interface";

import { askLed } from "../mass-leading/askLed";
import { lookUntil } from "../span-correcting/lookUntil";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ICorrected } from "./ICorrected";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { checkMovement } from "./checkMovement";
import { playMovement } from "./playMovement";

/**
 * Lay corrections that were solved on one movement on another one that goes the same way, and test it.
 *
 * Each solve would be asked the same again, so none is made. The test tells what the other movement
 * still gains, such as a load that its accelerations bring back over the contacts.
 *
 * @param start The other movement, without a correction of the spans of this step.
 * @param known The corrections with the last look at them.
 * @param distances Distances measured on the way to `start`.
 */
export function relayCorrections(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  known: ICorrected,
  distances: ILook["distances"] | null,
): IAutoMovieStagingResult<ICorrected> {
  const { works, look, rounds } = known;
  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...start,
    corrections: [...start.corrections, ...works.flatMap(({ corrections }) => corrections)],
  });
  if (!played.success) return played;
  const looked: IAutoMovieStagingResult<ILook> = checkMovement(
    timed,
    played.value,
    step,
    look,
    [],
    lookUntil(timed, targets, timed.cut === null ? [] : askLed(timed, step)),
    distances,
  );
  if (!looked.success) return looked;
  works.forEach(({ findings }) =>
    findings.forEach((finding) => timed.passes.tell(finding)),
  );
  return {
    success: true,
    value: { movement: played.value, works, look: looked.value, grown: 0, larger: [], rounds },
  };
}
