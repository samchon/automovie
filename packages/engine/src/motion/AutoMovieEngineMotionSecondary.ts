import type { IAutoMovieSecondaryChain } from "@automovie/interface";

import { prepareSecondaryChain } from "./internal/secondary/prepareSecondaryChain";

/** Secondary motion: dangling chains that follow through behind their anchor. */
export namespace AutoMovieEngineMotionSecondary {
  /** The anchor's default knot spacing, seconds. */
  export const STEP: number = 1 / 240;

  /**
   * Prepare a dangling chain, such as a tail, a ponytail, an ear, a strap or an
   * antenna, to lag, overshoot and settle behind the body it hangs from, read
   * as a pure function of time.
   *
   * Each segment's tip is a damped harmonic oscillator about its rigid carriage
   * on the anchor, driven by that carriage's acceleration in the chain's centre
   * space and by the segment's extra gravity. The anchor is read once at knots
   * `step` apart and the drive is linear between them, so each interval has an
   * exact solution: the pose at a second is the same for repeated, shuffled and
   * any-rate reads, and the oscillator neither drifts nor loses stability with
   * the spacing. The chain starts at rest at `start`, settled under its gravity
   * alone as if its anchor had been still before; it holds that state before
   * `start`, and after `end` it settles under its gravity alone as if the
   * anchor had stopped there.
   *
   * A read keeps every segment at its rest length from the previous segment's
   * displayed tip and clears each collider in turn on that length sphere, from
   * the second's own placement only. A later collider can push a tip back into
   * an earlier one where both reach the same segment.
   *
   * The chain's structure, its centre space, per-joint stiffness, drag and
   * gravity and its sphere, capsule and plane colliders, follow Godot's spring
   * bone (scene/3d/spring_bone_simulator_3d.cpp, MIT); its Verlet drag is not
   * scaled by the frame step, so its result depends on the frame rate, and is
   * replaced here by the oscillator's exact response.
   *
   * @param props The chain, its anchor, centre space, colliders and interval.
   * @returns The prepared chain, or a refusal when the interval is empty, the
   *   knot step is not positive, or a joint has a nonpositive frequency, a
   *   negative damping ratio or zero length.
   */
  export function prepare(
    props: IAutoMovieSecondaryChain.IProps,
  ): IAutoMovieSecondaryChain.ISuccess | IAutoMovieSecondaryChain.IFailure {
    return prepareSecondaryChain(props, props.step ?? STEP);
  }
}
