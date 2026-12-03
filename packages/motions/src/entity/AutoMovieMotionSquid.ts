import { AutoMovieEngineMotionJet } from "@automovie/engine";

/** Jet swimming for a squid mantle. */
export namespace AutoMovieMotionSquid {
  /** The mantle and funnel dimensions, pulse timing and straight world course. */
  export type IJet = AutoMovieEngineMotionJet.IProps;

  /**
   * Swim by repeated mantle contraction and refill on a straight course.
   *
   * Supply the mantle cavity's rest radius and axial depth, and the funnel
   * opening radius, in metres. The kernel treats the cavity as a
   * half-ellipsoid of fixed depth with a fixed opening. Give the pulse period
   * in seconds and the contraction, refill and radial closing as shares.
   * The first contraction starts at the settled inlet speed.
   *
   * Read `at(t)` for the world frame, +Z in the travel direction. Bind the
   * mantle end toward +Z for mantle-first travel and the arms toward +Z for
   * arms-first travel. Use `closing(t)` for normalized mantle contraction.
   * Each pulse publishes `contract<k>`, `refill<k>` and `coast<k>`, starting
   * at `k = 0`. The frame holds at the endpoints outside the plan window.
   * Steering in one run needs a variable-direction jet primitive. Escape jets
   * from rest or hyperinflation need an entry state beyond the settled cycle.
   *
   * @param props Mantle and funnel dimensions, timing, water and world placement.
   * @returns The prepared swim or the jet kernel's refusal and correction.
   * @see {@link AutoMovieEngineMotionJet.prepare} for admission and the pulse model.
   * @see {@link https://doi.org/10.1093/icb/icad086 | York et al., mantle contraction and jet direction}
   */
  export function jet(
    props: IJet,
  ): ReturnType<typeof AutoMovieEngineMotionJet.prepare> {
    return AutoMovieEngineMotionJet.prepare(props);
  }
}
