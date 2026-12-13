import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineDistalEndSwivelReadings } from "../../kinematics/AutoMovieEngineDistalEndSwivelReadings";
import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { prepareBoxExcludedSwivels } from "../joint-rom/prepareBoxExcludedSwivels";
import type { prepareBoxLeastSwivels } from "../joint-rom/prepareBoxLeastSwivels";
import type { prepareDistalEndSwivelArcs } from "../joint-rom/prepareDistalEndSwivelArcs";
import type { prepareDistalEndSwivelMiss } from "../joint-rom/prepareDistalEndSwivelMiss";
import type { prepareHingedSwivelFeasible } from "../joint-rom/prepareHingedSwivelFeasible";
import type { prepareImmobileAxisSwivels } from "../joint-rom/prepareImmobileAxisSwivels";
import type { IHingedEnd } from "./IHingedEnd";

import type { IHingedRotationModel } from "./IHingedRotationModel";

/** The immutable readers of a two-bone chain's joint limits and swivel charts. */
export interface IHingedCandidateModel {
  readonly rotation: IHingedRotationModel;
  readonly lowerBasis: IAutoMovieJointAxes;
  readonly lowerFrame: IAutoMovieRestFrame | undefined;
  readonly distal: boolean;
  readonly end: IHingedEnd;
  readonly along: IAutoMovieVector3 | null;
  readonly forward: 1 | -1;
  readonly distalAlongTwist: boolean;
  readonly upperRotated: boolean;
  readonly scoreUpper: (q: IAutoMovieQuaternion) => AutoMovieEngineKinematicsJointRotation.IScore;
  readonly feasible: ReturnType<typeof prepareHingedSwivelFeasible>;
  readonly excluded: ReturnType<typeof prepareBoxExcludedSwivels>;
  readonly least: ReturnType<typeof prepareBoxLeastSwivels>;
  readonly immobile: ReturnType<typeof prepareImmobileAxisSwivels>;
  readonly boxArcs: ReturnType<typeof prepareDistalEndSwivelArcs> | null;
  readonly endReadings: AutoMovieEngineDistalEndSwivelReadings.IReader | null;
  readonly boxMiss: ReturnType<typeof prepareDistalEndSwivelMiss> | null;
}
