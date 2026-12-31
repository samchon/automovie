import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * A grounded toe with the material limits of each facing web.
 * The two faces can reach the same mean phalanx station at different
 * places on this toe. A missing contact stays unresolved.
 */
export interface IHumanToeSkin extends IHumanLimbTube {
  readonly towardHallux?: readonly [floor: number | undefined, exit: number | undefined];
  readonly towardLittle?: readonly [floor: number | undefined, exit: number | undefined];
}
