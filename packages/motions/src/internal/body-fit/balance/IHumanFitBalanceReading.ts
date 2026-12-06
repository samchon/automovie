import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import type {
  IReadingAnchorsItem,
} from "./i-human-fit-balance-reading/IReadingAnchorsItem";
import type {
  IReadingNormalsItem,
} from "./i-human-fit-balance-reading/IReadingNormalsItem";

/**
 * A posed body's balance.
 */
export interface IHumanFitBalanceReading {
  /**
   * The centre of mass, world metres; may share the same reading's positional
   * goal value and is not mutated by balance consumers.
   */
  com: IAutoMovieVector3;

  /**
   * A point on the floor each half-plane of the base of support passes
   * through: a hull's corners in order round it, a segment's first end thrice
   * and its second, or a point four times.
   */
  anchors: IReadingAnchorsItem[];

  /**
   * Each half-plane's unit inward direction, in the anchors' order.
   */
  normals: IReadingNormalsItem[];

  /**
   * Each half-plane's signed distance of the centre inside it, metres, in the
   * anchors' order.
   */
  inside: number[];

  /**
   * The base's corners as points riding the bones they bear through, in hull
   * order, where the bearing points' bones were given (`of`'s `owners`);
   * absent, the base is read as fixed in the world.
   */
  riders?: IHumanFitBalanceRider[];

  /**
   * Each half-plane's corners among `riders`, in the anchors' order, present
   * with `riders`.
   */
  through?: IHumanFitBalanceBaseThrough[];
}
