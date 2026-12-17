import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSeed,
  IAutoMovieHumanConicLoft,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../internal/conic/conic-loft/IHumanConicLoftResolver";
import type { IHumanConstructionPhaseTimer } from "../../internal/construction-cache/IHumanConstructionPhaseTimer";
import { humanRootMergeExtend } from "../../internal/root-attachment/root-merge/humanRootMergeExtend";
import { humanRootMergeJoin } from "../../internal/root-attachment/root-merge/humanRootMergeJoin";
import { humanRootMergeRegister } from "../../internal/root-attachment/root-merge/humanRootMergeRegister";
import { humanRootMergeSize } from "../../internal/root-attachment/root-merge/humanRootMergeSize";

/**
 * A part that leaves another part's end: both lofts run past each other and the
 * engine merges them along the curve where they cross, under a G2 blend.
 *
 * The parent's own family closes as a dome past the last place its skin shows
 * (`IFamily.tips`): a palm between the fingers, a forefoot between the toes. Each child is lofted
 * back along its own bone into the parent and closes there (`extend`). The
 * dome's skin left between two children is the web, and the blend round each
 * child is its knuckle, its side of the web and its flexion crease (`merge`).
 * Nothing else is authored: a web's depth is the dome's height between its two
 * digits, and it moves with either of them.
 *
 * The same three steps build a hand's fingers, a foot's toes and a thumb on its
 * hand. HM08, the base mesh MakeHuman and MPFB2 share, draws the same
 * arrangement as quads: the lines of a digit's back and of its pulp run on into
 * its limb, and the lines of its two sides turn back in the web to its
 * neighbour. Here the first pair crosses the blend and the second lies on the
 * dome.
 */
export namespace AutoMovieHumanRootMerge {
  /** A child's end inside its parent. */
  export interface IRoot {
    /**
     * The station the child's own sections are carried back to, mm: before its
     * first knot, beside its joint with the parent.
     */
    station: number;

    /**
     * The reaches of the section there as shares of the child's first section's:
     * toward `+u`, `+v`, `-u` and `-v`. Under 1 the side dives under the
     * parent's skin.
     */
    reach: [number, number, number, number];

    /** How far behind that station the buried end closes, mm. */
    bury: number;
  }

  /**
   * Where a side of one of a child's sections stands against its parent's skin:
   * a child that lies along its parent crosses it almost tangentially, and a
   * section stored as its own size stands proud of one person's parent and
   * under another's.
   */
  export interface IPlace {
    /** The section, by its knot of the extended child (`extend`). */
    knot: number;

    /** The side: 0 to 3 toward `+u`, `+v`, `-u` and `-v`. */
    side: 0 | 1 | 2 | 3;

    /** How far that side's extreme stands outside the parent's skin, mm. */
    proud: number;

    /**
     * Whether the place is the middle of the arc after that side instead of its
     * extreme. The arc's shoulder is then solved, within `[0.3, 0.62]`, on a
     * section whose quarters are single arcs.
     */
    arc?: boolean;
  }

  /**
   * The child with the named extremes moved along their own rays from the
   * child's path, each until it stands its distance outside the parent.
   *
   * The parent is read as its own lofted wall, one ring a millimetre, cast
   * against as triangles. A requested side or arc must meet the wall and
   * retain a positive reach, or registration fails before publishing the child.
   */
  export function register(
    child: IAutoMovieHumanConicLoft.IFamily,
    parent: IAutoMovieHumanConicLoft.IFamily,
    places: readonly IPlace[],
    resolver?: IHumanConicLoftResolver,
    phaseTimer?: IHumanConstructionPhaseTimer,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanRootMergeRegister(child, parent, places, resolver, phaseTimer);
  }

  /**
   * The child carried back along its own path into the parent and closed
   * there.
   */
  export function extend(
    family: IAutoMovieHumanConicLoft.IFamily,
    root: IRoot,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanRootMergeExtend(family, root);
  }

  /** What one merge joins. */
  export interface IMerge {
    /** The merge's name. */
    name: string;

    /** The parent's subtree. */
    host: IAutoMovieConstructionNode;

    /** The parent's face the child leaves. */
    hostFace: string;

    /** The child's leaf. */
    part: IAutoMovieConstructionNode;

    /** The child's face. */
    partFace: string;

    /**
     * The blend's greatest chord on the child, mm, at the child's phases
     * `2 pi k / n`: wide where the child runs on from its parent, as over a
     * knuckle, narrow in a web.
     */
    chords: readonly number[];

    /** Parent chords in the same units and phase convention, defaulting to `chords`. */
    hostChords?: readonly number[];

    /** The child's size against the one the chords are stated for (`size`). */
    scale: number;

    /**
     * The share of the tighter radius every chord keeps to
     * (`IAutoMovieConstructionCurvatureWidth.share`); absent, the chords stand
     * as given. A wall under fine reliefs reads its own ripple as curvature.
     */
    share?: number;

    /** Whether the child lies along its parent and crosses it nearly tangentially. */
    along: boolean;

    /** Whether the child is the reflected one, whose phases run the other way. */
    mirrored: boolean;

    /**
     * Columns round the blend; absent, a digit's 144. A multiple of 4.
     *
     * @multipleOf 4
     */
    columns?: number;

    /** Rows of the blend from rail to rail; absent, a digit's 8. */
    rows?: number;

    /**
     * Optional explicit seed overriding the default station-line search.
     * Absent, searches `16` lines from station share `0` to
     * `0.7`.
     */
    seed?: IAutoMovieConstructionSeed;
  }

  /** One child merged onto its parent. */
  export function merge(props: IMerge): IAutoMovieConstructionJoin {
    return humanRootMergeJoin(props);
  }

  /**
   * A child's size where it leaves its parent: the mean reach of its first
   * section's four extremes, mm.
   */
  export function size(family: IAutoMovieHumanConicLoft.IFamily): number {
    return humanRootMergeSize(family);
  }
}
