import { AutoMovieEngineMotionJet } from "@automovie/engine";
import { pulse as pulseImplementation } from "../internal/nonhuman-propulsion/jellyfish";

/** Jet swimming for a jellyfish bell. */
export namespace AutoMovieMotionJellyfish {
  /** The bell dimensions, pulse timing and straight world course. */
  export type IPulse = AutoMovieEngineMotionJet.IProps;

  /**
   * Swim along a straight course with repeated bell pulses.
   *
   * Give rest radius, depth and opening radius in metres, loaded mass in
   * kilograms and drag per metre. Give pulse period in seconds and contraction,
   * refill and closing as shares. The first pulse enters at its settled inlet
   * speed. Each cycle contracts, refills and then coasts for the time left.
   *
   * Read `at(t)` for the world frame with +Z along the swim direction. Use
   * `closing(t)` to drive the bell's radial excursion from rest to full authored
   * closing. The plan publishes `contract0`, `refill0`, `coast0` and the
   * corresponding instants for later pulses. The frame holds at the endpoints
   * outside the plan window. Wake-driven rowing and tentacle motion require
   * separate wake and appendage primitives.
   *
   * @param props The bell geometry, water, timing and world placement.
   * @returns The prepared swim or the jet kernel's refusal and correction.
   * @see {@link AutoMovieEngineMotionJet.prepare} for admission and the pulse model.
   * @see {@link https://doi.org/10.1017/jfm.2013.434 | Alben, Miller and Peng, jet-propelled swimming}
   */
  export function pulse(
    props: IPulse,
  ): ReturnType<typeof AutoMovieEngineMotionJet.prepare> {
    return pulseImplementation(props);
  }
}
