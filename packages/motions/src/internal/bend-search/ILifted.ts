import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";

/** A rest-relative interval as clinical degrees. */
export type ILifted = (
  rig: IHumanBendEnclosureInterval,
) => IHumanBendEnclosureInterval;
