import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A low obstacle as a stepping-over act reads it: the middle of its near side
 * on the floor, its height and its depth.
 *
 * The near side is the obstacle's `edge` contact, a kerb's top front edge
 * (`AutoMovieArchetypeKerb.create`), or without one its `top`, a hurdle's top
 * bar edge (`AutoMovieArchetypeHurdle.create`): a ledge along its `+X` with `+Y`
 * up, its height the edge's above the prop's base. Its depth is the `top`
 * face's depth behind a kerb's edge, or a hurdle's `bar` thickness, that bar's
 * aperture.
 */
export namespace HumanObstacle {
  /*
   * An obstacle where it stands.
   */
  export interface IObstacle {
    /*
     * The middle of its near side on the floor, world metres.
     */
    at: IAutoMovieVector3;

    /*
     * Its height, metres.
     */
    height: number;

    /*
     * Its depth across the near side, metres.
     */
    depth: number;
  }
}
