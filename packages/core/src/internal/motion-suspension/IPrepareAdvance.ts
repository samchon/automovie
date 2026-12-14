import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";
import type { IAdvance } from "./IAdvance";
import type { ILine } from "./ILine";

export type IPrepareAdvance = (
  state: IDampedOscillatorState,
  line: ILine,
) => IAdvance;
