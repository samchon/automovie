import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanGrooveFadeAdmitted } from "../../../internal/conic/groove-fade/humanGrooveFadeAdmitted";
import { humanGrooveFadeAnchors } from "../../../internal/conic/groove-fade/humanGrooveFadeAnchors";
import { humanGrooveFadeHolds } from "../../../internal/conic/groove-fade/humanGrooveFadeHolds";
import { humanGrooveFadeNarrowed } from "../../../internal/conic/groove-fade/humanGrooveFadeNarrowed";
import { humanGrooveFadeShare } from "../../../internal/conic/groove-fade/humanGrooveFadeShare";

/**
 * How a groove on a section's median ends along the path: by narrowing, its depth and its inflection's turn going down with its
 * width, so that every section on the way is a chain of conics.
 *
 * A median groove is three anchors a side: the crest beside it, the inflection on its flank and the floor on the median line. The crest
 * and the floor are extremes of the outline's reach, so their tangents run along the median; the inflection's tangent is turned inward
 * of them by `turn`. A conic joins two anchors only when their tangent lines meet between them. With the inflection halfway down and
 * halfway across the flank, its tangent meets the crest's and the floor's lines `depth / (2 tan turn)` either side of its own height,
 * which lies between the anchors exactly when `depth < half tan(turn)`.
 *
 * A groove ended by letting each of its fields go to a smooth section's on its own turns the inflection's tangent through the floor's
 * while the two are not in line, and no conic joins them there. Narrowed, the groove keeps its form: at width share `q` its half
 * width is `half q`, its depth `depth q^2` and its turn
 * `turn q`. The condition then reads `depth q < half tan(turn q)`, and since `tan x >= x` it holds at every `q` in `(0, 1]` whenever
 * `depth <= half turn`. Conic lofting ends a feature the same way: a bump "grows smaller" along the body while its end points keep
 * their tangents (Raymer's account of the method, read in a path handout).
 *
 * Limit: the section model's share bound keeps a groove's anchors apart, so a groove narrows to a remainder and does not vanish on one
 * layout; `share` ends at a stated least width, and the remainder's depth is `depth least^2`.
 */
export namespace AutoMovieHumanGrooveFade {
  /** A median groove at its full form. */
  export interface IGroove {
    /** The crest's distance from the median line, mm: the groove's half width. */
    half: number;

    /** How far the floor lies inside the line through the two crests, mm. */
    depth: number;

    /** The inflection's tangent's turn inward from the crest's, radians, in (0, pi / 2). */
    turn: number;
  }

  /** A groove's three anchors of one side in the section's chart. */
  export interface IAnchors {
    /** The crest. */
    crest: AutoMovieVector2Tuple;

    /** The inflection, halfway down and halfway across the flank. */
    inflection: AutoMovieVector2Tuple;

    /** The inflection's tangent's heading in the chart, radians. */
    heading: number;

    /** The floor, on the median line. */
    floor: AutoMovieVector2Tuple;
  }

  /**
   * The groove at a width share: its half width by `q`, its depth by `q^2`, its turn by `q`.
   *
   * @param groove The groove at its full form.
   * @param q The width share, in (0, 1].
   */
  export function narrowed(groove: IGroove, q: number): IGroove {
    return humanGrooveFadeNarrowed(groove, q);
  }

  /**
   * Whether a groove's two flank arcs are conics: its tangent lines meet between its anchors.
   *
   * @param groove The groove.
   */
  export function admitted(groove: IGroove): boolean {
    return humanGrooveFadeAdmitted(groove);
  }

  /**
   * Whether a groove stays admitted at every width share down to nothing.
   *
   * @param groove The groove at its full form.
   */
  export function holds(groove: IGroove): boolean {
    return humanGrooveFadeHolds(groove);
  }

  /**
   * A back median groove's anchors on the `+v` side of a section whose crests reach `back` mm behind the path.
   *
   * @param groove The groove.
   * @param back The crests' reach along `-u`, mm.
   */
  export function anchors(groove: IGroove, back: number): IAnchors {
    return humanGrooveFadeAnchors(groove, back);
  }

  /**
   * The width share along a run: whole up to `from`, down to `least` at `to` by the quintic smoothstep, `least` past it.
   *
   * @param station The station, mm.
   * @param from Where the groove starts to narrow, mm.
   * @param to Where it has narrowed to its remainder, mm, past `from`.
   * @param least The remainder's width share, in (0, 1].
   */
  export function share(
    station: number,
    from: number,
    to: number,
    least: number,
  ): number {
    return humanGrooveFadeShare(station, from, to, least);
  }
}
