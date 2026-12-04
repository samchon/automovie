import { AutoMovieEngineMotionJet } from "@automovie/engine";
import { jet as jetImplementation } from "../internal/nonhuman-propulsion/squid";

/** Jet swimming for a squid mantle. */
export namespace AutoMovieMotionSquid {
  /** The mantle and funnel dimensions, pulse timing and initial world course. */
  export interface IJet extends AutoMovieEngineMotionJet.IProps {
    /** The later pulse whose thrust reverses, a zero-based index from 1 to `count - 1`. */
    reverseAt?: number;
  }

  /**
   * Swim by repeated mantle contraction and refill, with an optional reversal.
   *
   * Supply the mantle cavity's rest radius and axial depth, and the funnel
   * opening radius, in metres. The kernel treats the cavity as a
   * half-ellipsoid of fixed depth with a fixed opening. Give the pulse period
   * in seconds and the contraction, refill and radial closing as shares.
   * The first contraction starts at the settled inlet speed.
   *
   * Read `at(t)` for the world frame, +Z on the initial course. Bind the
   * mantle end toward +Z for mantle-first travel and the arms toward +Z for
   * arms-first travel. An authored reversal keeps that attitude and directs
   * thrust the other way from the named pulse onward. The incoming velocity
   * carries into that pulse and slows before the body can travel backward.
   * Use `closing(t)` for normalized mantle contraction.
   * Each pulse publishes `contract<k>`, `refill<k>` and `coast<k>`, starting
   * at `k = 0`. The frame holds at the endpoints outside the plan window.
   * Oblique steering and an escape jet from rest or hyperinflation need
   * separate motion.
   *
   * @param props Mantle and funnel dimensions, timing, water and world placement.
   * @returns The prepared swim or the jet kernel's refusal and correction.
   * @mechanics delegated
   * @see {@link AutoMovieEngineMotionJet.prepare} for admission and the pulse model.
   * @see {@link https://doi.org/10.1093/icb/icad086 | York et al., mantle contraction and jet direction}
   * @see {@link https://doi.org/10.1093/icb/icn043 | Bartol et al., arms-first and tail-first jetting}
   */
  export function jet(
    props: IJet,
  ): ReturnType<typeof AutoMovieEngineMotionJet.prepare> {
    return jetImplementation(props);
  }
}
