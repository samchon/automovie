import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A grip-to-prop offset, fixed or read at each displayed hand. */
export type HumanGripOffset<Live extends unknown[]> =
  | IAutoMovieRigidTransform
  | ((hand: IAutoMovieRigidTransform, ...live: Live) => IAutoMovieRigidTransform);
