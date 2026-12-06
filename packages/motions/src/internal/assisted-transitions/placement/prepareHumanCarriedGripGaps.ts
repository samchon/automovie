import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import type { IHumanCarriedCouplingFitRead } from "./IHumanCarriedCouplingFitRead";
import type { IHumanCarriedGripGapsPlantedContact } from "../IHumanCarriedGripGapsPlantedContact";
import { prepareHumanCarriedGripGapsGap } from "../prepareHumanCarriedGripGapsGap";
import { prepareHumanCarriedStraddleGaps } from "../prepareHumanCarriedStraddleGaps";
import type { Grip } from "./prepare-human-carried-grip-gaps/Grip";
import type { Gaps } from "./prepare-human-carried-grip-gaps/Gaps";
import type { Gap } from "./prepare-human-carried-grip-gaps/Gap";
import { prepareHand } from "./prepare-human-carried-grip-gaps/prepareHand";
import { none } from "./prepare-human-carried-grip-gaps/none";
import {
  preparePlanted,
} from "./prepare-human-carried-grip-gaps/preparePlanted";

/**
 * Prepare the fixed palm geometry once for every active hand in the key-pose
 * fit.
 * Returns: Each active hand's gap past its arm on a reading, then the planted
 * contact's two and the straddle's, metres.
 */
export function prepareHumanCarriedGripGaps(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
  row: IAutoMovieMotionHumanCarried.IRow,
  grips: Grip,
  sides: readonly AutoMovieHumanSide[],
  planted?: IHumanCarriedGripGapsPlantedContact,
): Gaps {
  const hands: readonly Gap[] = sides.map((side: AutoMovieHumanSide): Gap => {
    const left: boolean = side === "left";
    const hold: IAutoMovieMotionHumanCarried.IHold | null = left
      ? row.holds[0]
      : row.holds[1];
    return prepareHand(
      prepareHumanCarriedGripGapsGap(bearer, side, hold?.shape),
      borne.surfaces.regions[(left ? grips[0] : grips[1])!],
      hold?.fingers,
    );
  });
  const heights: Gaps =
    planted === undefined ? none : preparePlanted(borne, planted);
  const knees: Gaps =
    row.straddles === true
      ? prepareHumanCarriedStraddleGaps(bearer, borne)
      : none;
  return (reading: IHumanCarriedCouplingFitRead): number[] => [
    ...hands.map((hand: Gap): number => hand(reading)),
    ...heights(reading),
    ...knees(reading),
  ];
}
