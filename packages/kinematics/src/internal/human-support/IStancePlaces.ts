import type { AutoMovieHumanLimb, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ITrunkHold } from "./ITrunkHold";
import type { prepareStanceFeet } from "./prepareStanceFeet";

/** Where every part of a supported body bears. */
export interface IStancePlaces {
  /** The height that the body stands on. */
  floor: number;

  /** The bearings that keep the place in which the body entered. */
  kept: ReadonlySet<IBearing>;

  /** The level frame of each sole as it lands. */
  levels: ReadonlyMap<IBearing, IAutoMovieRigidTransform>;

  /** How the soles stand on their places. Absent where no foot bears. */
  feet?: ReturnType<typeof prepareStanceFeet>;

  /** The world frame of each hand and the point that touches, in the hand's bone. */
  hands: ReadonlyMap<IBearing, { goal: IAutoMovieRigidTransform; contact: IAutoMovieVector3; face: IAutoMovieRigidTransform }>;

  trunk: ReadonlyMap<IBearing, ITrunkHold>;

  /** From the ankle to the hip and from the wrist to the shoulder on entry, world metres. */
  spans: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieVector3>;
}
