import { AutoMovieEngineSwivelJointReadings } from "@automovie/engine";
import type { IAutoMovieAxisFrame } from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureMiddle } from "../bend-enclosure/prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "../bend-enclosure/prepareHumanBendEnclosureOuter";
import { humanBendStrainShare } from "../bend-strain/humanBendStrainShare";
import type { IArc } from "./IArc";
import type { ITerm } from "./ITerm";
import { prepareDistance } from "./prepareDistance";

/**
 * Prepare one axis's share of the strain: the least over an arc, 0 for an axis
 * that does not move.
 */
export function prepareTerm(
  neutral: number,
  frame: IAutoMovieAxisFrame | undefined,
  half: number | null,
): ITerm {
  const distance: (rig: IHumanBendEnclosureInterval, middle: boolean) => number =
    prepareDistance(neutral, frame);
  return (read: AutoMovieEngineSwivelJointReadings.IRead): IArc => {
    const middle: boolean = read.type === "middle";
    const enclose: (
      low: number,
      high: number,
    ) => IHumanBendEnclosureInterval | null =
      read.type === "middle"
        ? prepareHumanBendEnclosureMiddle(read.sine)
        : prepareHumanBendEnclosureOuter(read.y, read.x, read.turn);
    return (low: number, high: number): number | null => {
      const enclosed: IHumanBendEnclosureInterval | null = enclose(low, high);
      return enclosed === null
        ? null
        : half === null
          ? 0
          : humanBendStrainShare(distance(enclosed, middle), half);
    };
  };
}
