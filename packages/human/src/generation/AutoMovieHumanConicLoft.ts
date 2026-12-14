import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftAxis } from "../internal/conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftCreate } from "../internal/conic/conic-loft/humanConicLoftCreate";
import { humanConicLoftEased } from "../internal/conic/conic-loft/humanConicLoftEased";
import { humanConicLoftMirror } from "../internal/conic/conic-loft/humanConicLoftMirror";
import { humanConicLoftPart } from "../internal/conic/conic-loft/humanConicLoftPart";
import { humanConicLoftPhaseCount } from "../internal/conic/conic-loft/humanConicLoftPhaseCount";
import { humanConicLoftReader } from "../internal/conic/conic-loft/humanConicLoftReader";
import { humanConicLoftSampled } from "../internal/conic/conic-loft/humanConicLoftSampled";
import { humanConicLoftSource } from "../internal/conic/conic-loft/humanConicLoftSource";

/**
 * A conic family as it is authored, and its generation through the engine's
 * view loft.
 *
 * A family is one part's tape wall: along a jointed path every section is an
 * `AutoMovieHumanConicSection` whose fields are natural cubics through their
 * values at a few shared station knots. A declared curvature match adjusts
 * the two conics at one anchor. Reliefs carry what lies inside the tape wall.
 */
export namespace AutoMovieHumanConicLoft {
  /**
   * The eased roll's angle and its first two derivatives along the station
   * (`IRoll.eases`).
   *
   * @evidence contracts/development/implementation.md#principled-implementation On a stretch the slope is `m S(x / a)` over the first ease, `m` between, `m S((L - x) / b)` over the last, `S` the quintic smoothstep whose integral over its window is half the window, so the angle is the closed-form integral and reaches the second value exactly with `m = d / (L - (a + b) / 2)`.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One stretch search and one polynomial per read.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Require finite nonnegative ease windows and enforce their disjointness on changing-angle stretches. Equal endpoint angles own an exact constant, so no ease window is read on that stretch.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the knot count per read; no solve.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The admission runs once at creation and the closure serves every read.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure borrows the roll's three arrays.
   * @evidence contracts/development/common.md#meaningful-documentation States the law, its units and each refusal.
   */
  export function eased(
    roll: IAutoMovieHumanConicLoft.IRoll,
  ): (station: number) => [number, number, number] {
    return humanConicLoftEased(roll);
  }

  /**
   * The part's path as the engine reads it, its chart turned by the part's
   * roll and its origin on the part's origin line.
   *
   * The origin line is applied last, in the rolled chart the section values are
   * written in. Absent, or with every shift zero, the result is the path's
   * own axis object, so a family without a line reads exactly as before the
   * line existed.
   */
  export function axis(
    family: Pick<
      IAutoMovieHumanConicLoft.IFamily,
      "centres" | "halves" | "up" | "roll" | "native"
    > &
      Partial<Pick<IAutoMovieHumanConicLoft.IFamily, "origin" | "knots">>,
  ): IAutoMovieViewAxis.IAxis {
    return humanConicLoftAxis(family);
  }

  /** The family's field vector at one station. */
  export function reader(
    family: Pick<IAutoMovieHumanConicLoft.IFamily, "knots" | "values">,
  ): (s: number) => number[] {
    return humanConicLoftReader(family);
  }

  /**
   * Read complete controls in the caller's actual cap/relief scope before
   * lofting. Native requests share the canonical source owner. Ordinary
   * requests use the existing source producer with turn-density sampling
   * absent; scalar functions retain the caller's explicit station grid and
   * actual caps.
   */
  export function source(
    family: IAutoMovieHumanConicLoft.IFamily,
    requested: number[] | undefined = undefined,
  ): IAutoMovieViewPart {
    return humanConicLoftSource(family, requested);
  }

  /**
   * The engine's view part of a family.
   *
   * The engine reads a section as four guides on its box with conic pieces
   * between them. Those guide coordinates, touch offsets, piece points, tangent
   * angles and shoulders are not authored: at every requested station they are
   * resolved from the family's fields through
   * `AutoMovieHumanConicSection.resolve` and handed over as derived outlines
   * with one knot per station.
   *
   * @param family The authored definition.
   * @param stations Stations of the emitted layers and of the derived outlines,
   *   mm, increasing.
   * @param resolver The family's memoized section resolver; absent, a fresh
   *   one resolves every station on its own. Pass one resolver across a
   *   family's repeated builds so each shared station resolves once.
   */
  export function part(
    family: IAutoMovieHumanConicLoft.IFamily,
    requested: number[],
    resolver?: IHumanConicLoftResolver,
  ): IAutoMovieViewPart {
    return humanConicLoftPart(family, requested, resolver);
  }

  /**
   * Existing phase-density count, independent of scalar-source construction.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Keeps the original minimum48 and multiple8 rule from actual girth, pitch, phase and the finest relief columns.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Ordinary and invocation-owned sources call one phase-count formula.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Sampling inputs change only sampling, never scalar controls or source domains.
   * @evidence contracts/development/common.md#meaningful-documentation Girth/pitch use physical mm and phase windows use radians.
   * @evidence contracts/development/implementation.md#efficient-algorithms One linear relief-window pass, with no family or loft reconstruction.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work This pure count has no work across calls to coordinate.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
   */
  export function phaseCount(
    family: Pick<
      IAutoMovieHumanConicLoft.IFamily,
      "pitch" | "phase" | "reliefs"
    >,
    girth: number,
  ): number {
    return humanConicLoftPhaseCount(family, girth);
  }

  /**
   * Apply the existing phase-turn density rule to the actual original part. The
   * supplied stations are regular wall rings, including cap starts and
   * excluding collapsed poles/cap interiors. All emitted cap layers remain in
   * the supplied part's own stations.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Reuses the existing native loft/spacing owner on the supplied source, with the caller's pitch/phase/turn and real relief windows; scalar source generation is separate from mesh density.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure The ordinary and invocation-owned part factories call this one existing sampling rule.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A sampling request never replaces the source's scalar controls; a failed spacing loft retains the original part as the existing rule does, leaving actual admission to its consumer.
   * @evidence contracts/development/common.md#meaningful-documentation Names scalar-source separation and the actual caller sampling inputs.
   * @evidence contracts/development/implementation.md#efficient-algorithms Retains spaced's station-by-phase cost only when turn spacing is requested; the ordinary path returns immediately.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Both original and native-generated sources share the same phase-density implementation.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The temporary raw chain belongs to this synchronous sampling call and only its bounded phase list survives with the part.
   */
  export function sampled(
    family: Pick<
      IAutoMovieHumanConicLoft.IFamily,
      "turn" | "pitch" | "phase" | "reliefs"
    >,
    made: IAutoMovieViewPart,
    stations: readonly number[],
  ): IAutoMovieViewPart {
    return humanConicLoftSampled(family, made, stations);
  }

  /**
   * The family's twin across the median plane `z = 0`, as a family of its own.
   *
   * The path and the chart seed are reflected, and the roll negated. A
   * path's chart is `v = u x t`, so the reflected path charts the reflected
   * section with `v` negated, which also reverses its travel: the twin's
   * anchors are the original's in reverse order from the first, each extreme
   * with its `v` negated, and the arc after the twin's anchor `j` is the
   * original's arc before its anchor `K - j`. A feature point is read again on
   * the twin's frame from the reflected section at every knot. An inflection's
   * neighbours swap, so its share is `1 - t` and its turn `-d`, and the twin's
   * dependent anchors keep the original's order of resolution. A relief keeps
   * its stations and heights and takes the negated phase window, the reflected
   * axis and its columns in reverse.
   *
   * @param family A family whose layout is not itself a mirror layout.
   * @param name The twin's chain name.
   */
  export function mirror(
    family: IAutoMovieHumanConicLoft.IFamily,
    name: string,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanConicLoftMirror(family, name);
  }

  /** Loft a family through the engine. */
  export function create(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
    resolver?: IHumanConicLoftResolver,
  ): IAutoMovieViewLoft.IResult {
    return humanConicLoftCreate(family, stations, resolver);
  }
}
