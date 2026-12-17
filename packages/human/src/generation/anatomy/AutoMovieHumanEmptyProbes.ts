import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
} from "@automovie/interface";

import { humanEmptyProbesBetween } from "../../internal/native-body/empty-probes/humanEmptyProbesBetween";
import { humanEmptyProbesList } from "../../internal/native-body/empty-probes/humanEmptyProbesList";
import { humanEmptyProbesMiddle } from "../../internal/native-body/empty-probes/humanEmptyProbesMiddle";
import { humanEmptyProbesReflect } from "../../internal/native-body/empty-probes/humanEmptyProbesReflect";
import { humanEmptyProbesSplit } from "../../internal/native-body/empty-probes/humanEmptyProbesSplit";

/**
 * Points a figure's skin must leave empty, read from its families' own paths
 * and sections without realizing a skin.
 *
 * A cutter's path runs through space the finished skin is cut away from, so
 * its middle station is a probe. Between two families whose walls face each
 * other across a gap, such as the two legs below the crotch or two neighbouring
 * fingers, the midpoint between their facing walls is a probe once those walls
 * stand far enough apart that the realized skin cannot reach it: at least twice
 * the larger ring phase spacing of the two families there, since a ring's chord
 * strays from the wall it samples by less than one phase step. Wall points are
 * read on the families' original sections,
 * along the ray toward the other family's path, so the skin is measured
 * against the construction's intent.
 *
 * Every point is millimetres in the families' frame (forward +X, up +Y, left
 * +Z). A probe that cannot be placed keeps its name and says why, so a listing
 * names every probe the figure owes.
 */
export namespace AutoMovieHumanEmptyProbes {
  /**
   * One empty probe: placed at a point, or listed with the reason it could not
   * be placed.
   */
  export type IProbe = IPlaced | IUnplaced;

  /** A placed probe. */
  export interface IPlaced {
    /** Discriminates a placed probe. */
    type: "placed";
    /**
     * The probe's name, unique in its listing; a mirrored twin's ends in
     * `.mirror`.
     */
    name: string;

    /**
     * How the point was derived: the families, the stations and the measured
     * wall gap.
     */
    derivation: string;

    /** The point, millimetres in the families' frame. */
    point: AutoMovieVector3Tuple;
  }

  /** A probe that could not be placed. */
  export interface IUnplaced {
    /** Discriminates an unplaced probe. */
    type: "unplaced";
    /** The probe's name, unique in its listing. */
    name: string;

    /** Where the probe was sought. */
    derivation: string;

    /** Why no point qualifies, with the measured numbers. */
    reason: string;
  }

  /**
   * One side of a gap: a family as stored, or its twin across the median plane
   * `z = 0`, which the figure reflects and never fits on its own
   * (`AutoMovieHumanConicLoft.mirror`), so the twin's path and walls are the
   * stored family's reflected.
   */
  export interface ISide {
    /** The stored family. */
    family: IAutoMovieHumanConicLoft.IFamily;

    /** Whether this side is the family's reflected twin. */
    reflected: boolean;
  }

  /** A cutting family and the operation used to construct its cavity. */
  export interface ICutter {
    /** The original centre line and sections in calibration millimetres. */
    readonly family: IAutoMovieHumanConicLoft.IFamily;
    /** Also probe the reflection across the median plane. */
    readonly mirrored: boolean;
    /** Evaluate the same cutter that the host construction subtracts. */
    readonly cut: (
      family: IAutoMovieHumanConicLoft.IFamily,
    ) => IAutoMovieHumanConicLoft.IFamily;
  }

  /**
   * What a person's listing reads: its cutters, the family split below the
   * crotch into two legs, and its adjacent fingers.
   */
  export interface IListing {
    /**
     * The stored cutters, each with its mirroring and the cut the figure lofts
     * from it.
     */
    cutters: readonly ICutter[];

    /** The leg family; its twin is the other leg. */
    leg: IAutoMovieHumanConicLoft.IFamily;

    /**
     * The fingers in order across the hand, each pair of neighbours a gap; both
     * hands are listed, the second as the twin.
     */
    fingers: readonly IAutoMovieHumanConicLoft.IFamily[];
  }

  /**
   * Every empty probe of a person: one per cutter and side it is mirrored to,
   * one between the legs, and one between each pair of adjacent fingers on each
   * hand.
   *
   * @param listing The person's cutters, leg and fingers.
   * @returns The probes, cutters first, then the legs, then the fingers of the
   *   stored hand and of its twin.
   */
  export function list(listing: IListing): IProbe[] {
    return humanEmptyProbesList(listing);
  }

  /**
   * A cutter's probe: the origin of its path at the middle of its fields'
   * station domain, from its first knot to its last.
   *
   * @param name The probe's name.
   * @param family The family the figure cuts with, as `cut` returns it.
   * @returns The placed probe.
   */
  export function middle(
    name: string,
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IProbe {
    return humanEmptyProbesMiddle(name, family);
  }

  /**
   * The probe between two families that run side by side, at the middle of the
   * shorter one's path: the midpoint between their facing walls, where the
   * longer family's path comes nearest that station's path point.
   *
   * @param name The probe's name.
   * @param a One family.
   * @param b The other family.
   * @returns The probe, or the walls' gap and the required gap when they stand
   *   too close.
   */
  export function between(
    name: string,
    a: IAutoMovieHumanConicLoft.IFamily,
    b: IAutoMovieHumanConicLoft.IFamily,
  ): IProbe {
    return humanEmptyProbesBetween(name, a, b);
  }

  /**
   * The probe between two sides that part along a path from a common root,
   * such as the two legs below the crotch: at the station of `a`'s path
   * nearest its first knot where the facing walls first stand the required gap
   * apart, the midpoint between them.
   *
   * @param name The probe's name.
   * @param a The side whose path is walked from its first knot.
   * @param b The other side.
   * @returns The probe, or the widest gap found when none is wide enough.
   */
  export function split(name: string, a: ISide, b: ISide): IProbe {
    return humanEmptyProbesSplit(name, a, b);
  }

  /**
   * A probe's twin across the median plane `z = 0`: its point reflected and its
   * name followed by `.mirror`.
   *
   * @param probe The stored side's probe.
   * @returns The twin's probe.
   */
  export function reflect(probe: IProbe): IProbe {
    return humanEmptyProbesReflect(probe);
  }
}
