import { IAutoMovieResolvedBones } from "@automovie/interface";

import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";

/** A target body's contact bones and nearest-collider reader. */
export interface IContactTarget {
  readonly contact: (t: number) => IAutoMovieResolvedBones;
  readonly nearest: ReturnType<typeof prepareHumanCollidersNearest>;
}
