import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandClear,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandWeb,
} from "@automovie/interface";

import { humanHandWebArcPoints } from "../../../internal/hand/hand-web/humanHandWebArcPoints";
import { humanHandWebCrestOf } from "../../../internal/hand/hand-web/humanHandWebCrestOf";
import { humanHandWebFirstOf } from "../../../internal/hand/hand-web/humanHandWebFirstOf";
import { humanHandWebRootOf } from "../../../internal/hand/hand-web/humanHandWebRootOf";

/**
 * The form's web geometry: each digit's root ring from its arcs of its
 * parent's ring, each web's crest, and the first section of a digit that
 * stands clear of its arcs and crests.
 */
export namespace AutoMovieHumanHandWeb {
  /** A digit's first ring at its web: its arcs of the parent's ring, closed by bridges. */
  export function rootOf(
    order: number,
    arcs: IAutoMovieHumanHandWeb.RootOfArcs,
    read: IAutoMovieHumanHandWeb.RootOfRead,
  ): AutoMovieVector3Tuple[] {
    return humanHandWebRootOf(order, arcs, read);
  }

  /**
   * A web's crest in the form, as the surface builds it: a round margin half its
   * pinches' chord past their middle, along the parent's own surface there.
   */
  export function crestOf(
    ring: IAutoMovieHumanHandWeb.CrestOfRing,
    outward: IAutoMovieHumanHandWeb.CrestOfOutward,
    from: number,
    to: number,
  ): IAutoMovieHumanHandClear {
    return humanHandWebCrestOf(ring, outward, from, to);
  }

  /** A child's arcs of its parent's ring, sampled, each to stand behind its first section. */
  export function arcPoints(
    ring: IAutoMovieHumanHandWeb.ArcPointsRing,
    arcs: IAutoMovieHumanHandWeb.ArcPointsArcs,
  ): IAutoMovieHumanHandClear[] {
    return humanHandWebArcPoints(ring, arcs);
  }

  /**
   * The first station of a digit whose section, square to its line, has every
   * point it must clear behind it by that point's margin: its arcs of the
   * parent's ring and its webs' crests, so every column of the web descends.
   */
  export function firstOf(
    d: IAutoMovieHumanHandDigit,
    clear: readonly IAutoMovieHumanHandClear[],
  ): number {
    return humanHandWebFirstOf(d, clear);
  }
}
