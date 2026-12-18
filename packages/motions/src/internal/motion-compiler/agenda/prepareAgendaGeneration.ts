import type {
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaRoutesBinding,
} from "@automovie/interface";

import type { IAgendaGeneration } from "./IAgendaGeneration";
import { planMotionAgenda } from "./planMotionAgenda";

/**
 * Plan an agenda occurrence, or keep the previous plan of the same occurrence.
 *
 * The previous plan is kept only when it was planned from the same declared
 * agenda and the same routes binding: the same name, the same generation and
 * the same value. Otherwise the agenda is planned again. This is SciPy's
 * `MemoizeJac._compute_if_needed` (scipy e29dcb65a2,
 * `scipy/optimize/_optimize.py`): keep the value while the input equals the
 * one it was computed from, recompute when it does not. The binding's contract
 * makes its inputs immutable while in use and advances its generation on any
 * change, so the inputs compare by identity.
 *
 * @param agenda The declared stations, actors and objects.
 * @param routes The routes binding the walks are planned with.
 * @param previous The plan this occurrence kept from the last bind.
 * @returns The kept or new plan.
 */
export function prepareAgendaGeneration(
  agenda: IAutoMovieMotionAgenda,
  routes: IAutoMovieMotionAgendaRoutesBinding,
  previous?: IAgendaGeneration,
): IAgendaGeneration {
  if (
    previous !== undefined &&
    previous.agenda === agenda &&
    previous.routes.name === routes.name &&
    Object.is(previous.routes.generation, routes.generation) &&
    previous.routes.value === routes.value
  )
    return previous;
  return { agenda, routes, result: planMotionAgenda(agenda, routes.value) };
}
