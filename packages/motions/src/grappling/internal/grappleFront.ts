import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * How far a grappler's front stands ahead of the hips with the trunk pitched
 * about the hip joint: a point at height h above the hip is carried forward by
 * h sin(pitch), and the front is the surface ahead of it, the chest's half
 * depth before the chest and the head's radius before the head. The staged
 * marks (`grapple.spacing`) and the sumo tachiai's contact gap
 * (`grappleSumo.keys`) read their bodies' fronts here.
 */
export namespace grappleFront {
  /*
   * Prepare the chest's front ahead of the hips.
   * Parameter body: The body.
   * Returns: The reader of the front, metres, by the trunk's pitch, degrees.
   */
  export function prepareChest(body: IChestBody): (pitch: number) => number {
    const m: typeof body.measure = body.measure;
    const height: number = m.chestHeight - m.hipHeight;
    return (pitch: number): number =>
      height * Math.sin((pitch * Math.PI) / 180) + m.chestDepth / 2;
  }

  /*
   * Prepare the head's front ahead of the hips.
   * Parameter body: The body.
   * Returns: The reader of the front, metres, by the trunk's pitch, degrees.
   */
  export function prepareHead(body: IHeadBody): (pitch: number) => number {
    const m: typeof body.measure = body.measure;
    const height: number = m.headHeight - m.headRadius - m.hipHeight;
    return (pitch: number): number =>
      height * Math.sin((pitch * Math.PI) / 180) + m.headRadius;
  }

  /** The `body` argument of `chest`. */
  export interface IChestBody {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "chestHeight" | "hipHeight" | "chestDepth"
    >;
  }

  /** The `body` argument of `head`. */
  export interface IHeadBody {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "headHeight" | "headRadius" | "hipHeight"
    >;
  }
}
