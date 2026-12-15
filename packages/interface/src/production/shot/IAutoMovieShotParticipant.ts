import type { IAutoMovieShotParticipantActor } from "./IAutoMovieShotParticipantActor";
import type { IAutoMovieShotParticipantFormation } from "../formation/IAutoMovieShotParticipantFormation";

/** An explicitly required performing actor or compact formation in a shot. */
export type IAutoMovieShotParticipant =
  | IAutoMovieShotParticipantActor
  | IAutoMovieShotParticipantFormation;
