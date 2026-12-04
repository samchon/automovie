import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../compose/internal/HUMAN_GRIP_CANDIDATES_TURNS";
import {
  prepareHumanGraspPlacements,
} from "../../compose/internal/prepareHumanGraspPlacements";
import { prepareGraspUse } from "../../internal/grasp/prepareGraspUse";
import { pickUpPosture } from "./pickUpPosture";

/*
 * The grasp a pick up chooses from a stance (`pickUp`): the grip's turn and
 * tilt the arm reaches best, judged by the fit over the grasp, the lifted pose
 * and any use's pose. Without a use, the grip is taken as the archetype
 * declares it: turned only within its declared symmetry (`TURNS`), and tilted
 * only where a round handle lies diagonally across a power grip's palm
 * (`humanGripCandidatesTilts`).
 */
export namespace pickUpSearch {
  /*
   * The turns about the wrapped axis a grip is taken at without a use, degrees,
   * by its declared symmetry (`HUMAN_GRIP_CANDIDATES_TURNS`).
   */
  export const TURNS: Readonly<
    Record<NonNullable<IAutoMovieAffordance["symmetry"]>, readonly number[]>
  > = HUMAN_GRIP_CANDIDATES_TURNS;

  /*
   * A grasp chosen from its actual stance and hanging elbow hint.
   */
  export interface ISearched {
    /*
     * The grasp the arm reaches best.
     */
    chosen: IAutoMovieMotionHumanGrasp.IReach;

    /*
     * The elbow hint the arm hangs by, world metres.
     */
    bend: IAutoMovieVector3;

    /*
     * The body the arm reaches from.
     */
    stance: pickUpPosture.IStance;

    /* The use reader once a candidate first reached that key. */
    readUse: ReturnType<typeof prepareGraspUse> | undefined;

    /* The wider wrist family once a preceding search needed it. */
    expanded: ReturnType<typeof prepareHumanGraspPlacements> | undefined;
  }
}
