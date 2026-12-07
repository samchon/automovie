import type {
  IAutoMovieActionCall,
  IAutoMovieActionSynthesizer,
  IAutoMovieMotion,
} from "@automovie/interface";

import type { IShotSynthesisTable } from "./IShotSynthesisTable";
import { performShotActors } from "./performShotActors";

/**
 * Synthesize one admitted action for each actor it names, in the named order,
 * and enter the motions in the shot's table.
 *
 * The stage that admits or creates the action calls this once; readers then
 * index the table, as ozz-animation's `SamplingJob` reads keys its
 * `AnimationBuilder` prepared (`sampling_job.cc`).
 */
export function synthesizeShotAction(
  table: IShotSynthesisTable,
  action: IAutoMovieActionCall,
  synthesize: IAutoMovieActionSynthesizer,
): void {
  table.set(
    action,
    new Map(
      performShotActors(action).map(
        (actor: string): [string, IAutoMovieMotion | null] => [
          actor,
          synthesize(action, actor),
        ],
      ),
    ),
  );
}
