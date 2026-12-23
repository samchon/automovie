import type { IAutoMovieStagingInfluenceField } from "./IAutoMovieStagingInfluenceField";
import type { IAutoMovieStagingInfluenceFluid } from "./IAutoMovieStagingInfluenceFluid";
import type { IAutoMovieStagingInfluenceForce } from "./IAutoMovieStagingInfluenceForce";
import type { IAutoMovieStagingInfluenceImpulse } from "./IAutoMovieStagingInfluenceImpulse";
import type { IAutoMovieStagingInfluenceTie } from "./IAutoMovieStagingInfluenceTie";

/** The law of an influence. */
export type IAutoMovieStagingInfluenceLaw =
  | IAutoMovieStagingInfluenceForce
  | IAutoMovieStagingInfluenceImpulse
  | IAutoMovieStagingInfluenceField
  | IAutoMovieStagingInfluenceFluid
  | IAutoMovieStagingInfluenceTie;
