import { IAutoMovieResolvedBones } from "@automovie/interface";
import { prepareHumanCollidersNearest } from "../../collider-distance/prepareHumanCollidersNearest";

export interface IContactTarget {
  readonly contact: (t: number) => IAutoMovieResolvedBones;
  readonly nearest: ReturnType<typeof prepareHumanCollidersNearest>;
}
