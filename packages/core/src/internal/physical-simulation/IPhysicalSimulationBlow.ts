import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** One authored blow, its segment and its impulse resolved. */
export interface IPhysicalSimulationBlow {
  struck: AutoMovieCoreXpbdBody;
  subject: string;
  point: IAutoMovieVector3;
  impulse: IAutoMovieVector3;
  softens: boolean;
  complianceSeconds: number;
}
