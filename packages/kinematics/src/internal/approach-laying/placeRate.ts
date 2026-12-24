import type { ICurveTerm } from "./ICurveTerm";
import type { IUnitStep } from "./IUnitStep";
import { placeStep } from "./placeStep";
import { readTerm } from "./readTerm";

/**
 * A movement that changes the rate at a target and not its value: the difference of two
 * steps that both meet it, one at half of its time and one at its end.
 *
 * At its begin it has neither value nor rate nor acceleration. It goes back by up to 0.198
 * of the rate times the seconds on its way and runs on by 0.547 of it behind the target,
 * for a step that is fastest in the middle. The two shares are a choice: of six pairs the
 * greatest way back lay between 0.144 and 0.208.
 *
 * @param rate The rates times the seconds of the movement.
 */
export function placeRate(
  step: IUnitStep,
  begin: number,
  seconds: number,
  rate: Float64Array,
): readonly ICurveTerm[] {
  const [done, speed] = readTerm(step, 0.5, "left");
  const size: Float64Array = rate.map(
    (value) => (value * done) / (0.5 * speed),
  );
  return [
    placeStep(step, begin, seconds, 0.5, size),
    placeStep(
      step,
      begin,
      seconds,
      1,
      size.map((value) => -value),
    ),
  ];
}
