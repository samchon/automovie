
import { name as approachName } from "./approach/name";
import { interrupts as approachInterrupts } from "./approach/interrupts";
import { yields as approachYields } from "./approach/yields";
import { CLEARANCE as APPROACH_CLEARANCE } from "./approach/CLEARANCE";
import { HORIZON as APPROACH_HORIZON } from "./approach/HORIZON";
import { REST_STEP as APPROACH_REST_STEP } from "./approach/REST_STEP";
import { REST_MOVE as APPROACH_REST_MOVE } from "./approach/REST_MOVE";
import { REST_TURN as APPROACH_REST_TURN } from "./approach/REST_TURN";
import { BEND as APPROACH_BEND } from "./approach/BEND";
import { LAG as APPROACH_LAG } from "./approach/LAG";
import { plan as approachPlan } from "./approach/plan";

/*
 * Register the common chest-relative approach with the walk's cuts and yields.
 */
export const approach = {
  name: approachName,
  interrupts: approachInterrupts,
  yields: approachYields,
  CLEARANCE: APPROACH_CLEARANCE,
  HORIZON: APPROACH_HORIZON,
  REST_STEP: APPROACH_REST_STEP,
  REST_MOVE: APPROACH_REST_MOVE,
  REST_TURN: APPROACH_REST_TURN,
  BEND: APPROACH_BEND,
  LAG: APPROACH_LAG,
  plan: approachPlan,
};
