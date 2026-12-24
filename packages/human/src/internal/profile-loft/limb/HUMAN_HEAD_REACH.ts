import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Where the head's skin passes into the trunk's, in the trunk's bones: 3 is the
 * joint at the root of the neck and 4 the middle of the neck. The lengths are
 * shares of the neck's mean radius.
 *
 * Own: the band lies between the root of the neck and the skull, clear of the
 * jaw and of the shoulders.
 */
export const HUMAN_HEAD_REACH: IHumanLimbForm.IReach = {
  from: 2.83,
  root: 3.13,
  to: 3.89,
  near: 0.27,
  depth: 0.48,
  band: { from: 3.32, to: 3.89 },
};
