import { humanNativeRadialContactSeed } from "../internal/attachment/native-radial-contact/humanNativeRadialContactSeed";

/**
 * Where a cutter's seed line enters a host whose sections are star-shaped about a straight path: the point seed of a diff join, derived
 * from both sources before any loft, in place of a contact read off an earlier run's output.
 *
 * The host is read radially. A point `p` stands at the host station `s_h` of its projection on the host's path and at the host phase
 * `t_h = atan2(p . v, p . u)` of its offset in that station's section plane; it is inside when its in-plane distance from the path is
 * less than the host section's at the same station and phase, `f(p) = |p - o(s_h)|_plane - |h(s_h, t_h) - o(s_h)|_plane`. Along the
 * cutter's line the first sign change of `f`, refined by the engine's bracketed root, is the seed: the part's material station there and
 * the host's chart point `[s_h, t_h]`, with the phase in [0, 2 pi). On a host whose section point at `(s, t)` lies on the polar ray of `t`
 * the two seed points coincide; a relief that displaces a section off its ray leaves a residual, reported, which the engine's Newton
 * start absorbs.
 */
export namespace AutoMovieHumanNativeRadialContact {
  /** A point or direction in the figure's frame, mm. */
  export type V = [number, number, number];

  /** A section frame of a path: origin, and the section plane's unit u and v, figure frame. */
  export interface IFrame {
    /** The path point, mm. */
    origin: readonly number[];
    /** The section plane's first axis, unit. */
    u: readonly number[];
    /** The section plane's second axis, unit. */
    v: readonly number[];
  }

  /** The host: its straight path, its source point at a chart point, and its material domain. */
  export interface IHost {
    /** The path frame at a station, mm. */
    at: (station: number) => IFrame;
    /** The host source's point at `[station mm, phase rad]`, figure frame mm. */
    point: (station: number, phase: number) => readonly number[];
    /** The host source's station domain, mm. */
    domain: readonly [number, number];
  }

  /** The derived seed and its observation. */
  export interface IResult {
    /** The part's material station on its seed line, mm. */
    part: number;
    /** The host chart point `[station mm, phase rad]`, phase in [0, 2 pi). */
    host: [number, number];
    /** The part's point at the seed, figure frame mm. */
    point: V;
    /** The host's point at its chart point, figure frame mm. */
    target: V;
  }

  /**
   * The seed of a cutter line `line(s)`, s from `from` to `to` in material mm, entering `host`, scanned at `samples` equal steps.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The radial inside function of a star-shaped host about its straight path; the first sign change along the declared seed line is bracketed and refined by the engine's root owner.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan, one root, one chart reading.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A line that never crosses the host, a degenerate path or a host station outside its domain is refused; no stored contact or retry stands in.
   * @evidence contracts/development/implementation.md#efficient-algorithms samples + 1 inside evaluations plus at most 64 root iterations, each one host point read.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure derivation coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain numbers; nothing is retained.
   */
  export function seed(line: (s: number) => readonly number[], from: number, to: number, host: IHost, samples: number | undefined = undefined): IResult {
    return humanNativeRadialContactSeed(line, from, to, host, samples);
  }
}
