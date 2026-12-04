import type {
  IAutoMovieHumanSurfaceContext,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import * as implementation from "../internal/body-surface/humanBodySurfaceRead";

/** The body surface's readers: a chain by name, a ring's vertices, an end's height and the interval and circular arithmetic of phases. */
export namespace AutoMovieHumanBodySurfaceRead {
  /** Calibration chain by name; a missing chain is a calibration defect. */
  export function chain(
    context: IAutoMovieHumanSurfaceContext,
    name: string,
  ): IAutoMovieLoftChain {
    return implementation.chain(context, name);
  }

  /**
   * Group name `<chain>/<k>` of the band between two station heights: k is
   * the principal interval containing the band's middle height.
   */
  export function interval(
    target: IAutoMovieLoftChain,
    lower: number,
    upper: number,
  ): string {
    return implementation.interval(target, lower, upper);
  }

  /** Forward phase distance from a to b in `[0, 2pi)`. */
  export function forward(a: number, b: number): number {
    return implementation.forward(a, b);
  }

  /** Shortest circular distance between two phases. */
  export function circular(a: number, b: number): number {
    return implementation.circular(a, b);
  }

  /** Height of a chain's bottom or top principal layer in mm. */
  export function endHeight(
    target: IAutoMovieLoftChain,
    end: "bottom" | "top",
  ): number {
    return implementation.endHeight(target, end);
  }

  /** Read a retained true tip through the public Point0 owner. Stale or clipped ownership propagates its original failure; no private source domain or guessed endpoint is used. */
  export function capHeight(
    target: IAutoMovieLoftChain,
    end: "bottom" | "top",
  ): number | null {
    return implementation.capHeight(target, end);
  }

  /**
   * Create ring vertices and record their loft coordinates.
   *
   * @returns The new vertex indices, in phase order.
   */
  export function ringVertices(
    context: IAutoMovieHumanSurfaceContext,
    target: IAutoMovieLoftChain,
    station: number,
    phases: readonly number[],
  ): number[] {
    return implementation.ringVertices(context, target, station, phases);
  }
}
