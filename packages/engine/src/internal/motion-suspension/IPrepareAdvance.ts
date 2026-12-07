import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";

import type { ILine } from "./ILine";
import type { IAdvance } from "./IAdvance";

export type IPrepareAdvance = (
  state: IDampedOscillatorState,
  line: ILine,
) => IAdvance;
