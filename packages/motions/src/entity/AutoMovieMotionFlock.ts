import { AutoMovieEngineMotionCrowd } from "@automovie/engine";

/** Group flight or swimming with one world motion plan per animal. */
export namespace AutoMovieMotionFlock {
  /**
   * Stage a flock, school or swarm for the specified film interval.
   *
   * Bind each animal to the corresponding plan in input order. The zone radii
   * select its group behaviour and the seed fixes heading variation.
   */
  export function plan(
    props: AutoMovieEngineMotionCrowd.IFlock,
  ): ReturnType<typeof AutoMovieEngineMotionCrowd.flock> {
    return AutoMovieEngineMotionCrowd.flock(props);
  }
}
