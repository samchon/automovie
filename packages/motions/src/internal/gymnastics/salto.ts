
import { name as saltoName } from "./salto/name";
import { interrupts as saltoInterrupts } from "./salto/interrupts";
import { RATE as SALTO_RATE } from "./salto/RATE";
import { APEX as SALTO_APEX } from "./salto/APEX";
import { plan as saltoPlan } from "./salto/plan";

/**
 * A salto: a jump whose flight turns the whole body head over heels about its
 * centre of mass, forward or backward, a whole number of times, and lands on
 * the feet (the salti of floor gymnastics, a diver's and a free-runner's
 * flip).
 *
 * A row of `jump`: the jump asked for `turns` somersaults its way, so the
 * performance's flight pass (`HumanPerformanceFlight`) turns the composed body
 * by the angular momentum that lands them, a tuck laid over the flight turning
 * it faster. A request the take-off cannot meet is the pass's refusal.
 *
 * Events: the jump's (`takeoff`, `apex`, `touchdown`, `settled`).
 *
 * The take-off's largest momentum is the flight pass's physical ceiling, and
 * the search must meet its turns within that ceiling. `RATE`, the provisional
 * rate other gymnastics laws still read, is not read here.
 */
export const salto = {
  name: saltoName,
  interrupts: saltoInterrupts,
  RATE: SALTO_RATE,
  APEX: SALTO_APEX,
  plan: saltoPlan,
};
