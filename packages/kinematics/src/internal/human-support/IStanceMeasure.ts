import type { AutoMovieHumanSide, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IGaitBody } from "../human-gait/IGaitBody";
import type { IGaitStance } from "../human-gait/IGaitStance";
import type { IStanceFoot } from "../human-gait/IStanceFoot";

/** What the gait laws and their reader need of one body as an action enters. */
export interface IStanceMeasure {
  /** The standing body, as it was measured in its rest. */
  body: IGaitBody;

  /** Where the root and the soles are on entry. */
  entry: IGaitStance;

  feet: Readonly<Record<AutoMovieHumanSide, IStanceFoot>>;

  /** Each leg's lengths, metres. */
  legs: Readonly<Record<AutoMovieHumanSide, { thigh: number; shin: number }>>;

  /** Each sole's frame in its ankle's. */
  soles: Readonly<Record<AutoMovieHumanSide, IAutoMovieRigidTransform>>;
}
