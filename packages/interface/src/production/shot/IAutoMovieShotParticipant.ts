import type { IAutoMovieShotParticipantFormation } from "../formation/IAutoMovieShotParticipantFormation";
import type { IAutoMovieShotParticipantActor } from "./IAutoMovieShotParticipantActor";

/** An explicitly required performing actor or compact formation in a shot. */
export type IAutoMovieShotParticipant =
  | IAutoMovieShotParticipantActor
  | IAutoMovieShotParticipantFormation;
