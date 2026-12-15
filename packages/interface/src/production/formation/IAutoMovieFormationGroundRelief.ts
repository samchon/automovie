import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFormationGrounding } from "./IAutoMovieFormationGrounding";

/** Terrain and staged anchor needed to measure formation placement relief. */
export namespace IAutoMovieFormationGroundRelief {
  /**
   * A formation's borrowed terrain and staged world anchor, used to measure a
   * member's terrain rise in metres.
   *
   * Relief, not absolute ground, keeps `anchor.y` as the staged height. A unit
   * staged a metre above its terrain keeps that metre up a hill. Level terrain
   * gives zero relief everywhere.
   *
   * Relief is zero when the formation declares no terrain, or when the point or
   * the anchor is over none. Terrain lookup uses the first containing surface
   * in declared order.
   *
   * The anchor's ground height is cached per formation record. Keep `anchor`
   * and `ground` unchanged once members were placed from it; a changed
   * placement is a new record.
   */
  export interface IFormation extends IAutoMovieFormationGrounding {
    /**
     * Staged world position in metres. Relief is measured against the ground
     * below its XZ coordinates; `y` keeps its staged offset.
     */
    anchor: IAutoMovieVector3;
  }
}
