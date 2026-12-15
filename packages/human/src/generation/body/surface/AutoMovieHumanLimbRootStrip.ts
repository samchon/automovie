import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

import { humanLimbRootStrip } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStrip";
import { humanLimbRootStripBasis } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStripBasis";
import { humanLimbRootStripEdge } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStripEdge";
import { humanLimbRootStripJet } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStripJet";
import { humanLimbRootStripPrepareJet } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStripPrepareJet";
import { humanLimbRootStripUnder } from "../../../internal/body-anatomy/limb-root-strip/humanLimbRootStripUnder";

/**
 * A limb's root strip: the skin between the trunk's ring, which the trunk owns,
 * and the limb's first own section, shared by the arm at its scye and the leg
 * at the crotch (`docs/techniques/surface-composition.md`, Transition strips;
 * `docs/techniques/seam-registry.md`).
 *
 * Each column of the strip is the quintic Hermite span in the strip's share `w`
 * from the trunk's ring point to the limb's own section point. At the ring it
 * copies the trunk's published jet down across the ring (the point, and the
 * first and second derivatives per millimetre of the trunk's station), and at
 * the limb's section it copies the limb law's own jet along the run, each end
 * reparametrized to the column's chord. So the strip continues each column of
 * the trunk with its tangent and curvature vector (G2) and arrives on the
 * limb's own surface the same way, and neither piece is faded into the other.
 *
 * The strip reads the two published jets; it reads neither the trunk's chain
 * nor the limb's tube, so the limb chain that composes it decides where its own
 * sections end.
 */
export namespace AutoMovieHumanLimbRootStrip {
  /**
   * The strip from the trunk's ring to the limb's own section.
   *
   * @param input The two ends' jets and the run.
   * @returns The strip.
   */
  export function strip(
    input: IAutoMovieHumanLimbRootStrip.IInputs,
  ): IAutoMovieHumanLimbRootStrip.IStrip {
    return humanLimbRootStrip(input);
  }

  /**
   * An owner ring's jet where the ray from a centre toward a point's level
   * projection meets the ring's outline, the jets interpolated along the
   * outline's edge there. The strip pairs each column by this crossing, so a
   * column runs from the owner's ring to the limb's own point along one ray,
   * whatever order the owner's own phases run in: paired by phase index, the
   * foot's ring and the leg's section ran in opposite orders on one side and
   * twisted the ankle into an hourglass.
   *
   * @param centre The ring's centre, mm.
   * @param ring The ring's jets, closed, in outline order.
   * @param toward A point of the limb's own section.
   * @returns The jet at the crossing; the first jet where no edge is crossed.
   */
  export function under(
    centre: AutoMovieVector3Tuple,
    ring: readonly IAutoMovieHumanLimbRootStrip.IJet[],
    toward: AutoMovieVector3Tuple,
  ): IAutoMovieHumanLimbRootStrip.IJet {
    return humanLimbRootStripUnder(centre, ring, toward);
  }

  /**
   * The quintic Hermite basis at a share: the weights of the start point, its
   * first and second derivatives, the end's second and first derivatives and
   * the end point, each derivative per unit share.
   *
   * @param t Share of the span.
   * @returns The six weights.
   */
  export function basis(t: number): number[] {
    return humanLimbRootStripBasis(t);
  }

  /**
   * The jet of a smooth curve along its run, read by central differences of its
   * points a step either side.
   *
   * @param at The curve's point at a run, mm.
   * @param run Where the jet is read, mm.
   * @param step Half the span the differences are read over, mm.
   * @returns The point and its first and second derivatives per mm.
   */
  export function jet(
    at: IAutoMovieHumanLimbRootStrip.JetAt,
    run: number,
    step: number,
  ): IAutoMovieHumanLimbRootStrip.IJet {
    return humanLimbRootStripJet(at, run, step);
  }

  /** Bind the central difference stencil before reading its phases. */
  export function prepareJet(
    station: (s: number) => (phase: number) => AutoMovieVector3Tuple,
    run: number,
    step: number,
  ): (phase: number) => IAutoMovieHumanLimbRootStrip.IJet {
    return humanLimbRootStripPrepareJet(station, run, step);
  }

  /**
   * The jet of a smooth curve at its end, read by one-sided differences of
   * third order into it, since nothing exists past the end.
   *
   * @param at The curve's point at a run, mm.
   * @param run Where the jet is read, mm: the curve's end.
   * @param step Step of the differences, mm, signed into the curve.
   * @returns The point and its first and second derivatives per mm.
   */
  export function edge(
    at: IAutoMovieHumanLimbRootStrip.EdgeAt,
    run: number,
    step: number,
  ): IAutoMovieHumanLimbRootStrip.IJet {
    return humanLimbRootStripEdge(at, run, step);
  }
}
