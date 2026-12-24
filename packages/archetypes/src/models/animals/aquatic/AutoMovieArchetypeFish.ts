import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FISH_BANDS } from "../../../internal/fish-geometry/FISH_BANDS";
import { FISH_BUILD } from "../../../internal/fish-geometry/FISH_BUILD";
import { FISH_SEGMENTS } from "../../../internal/fish-geometry/FISH_SEGMENTS";
import { FISH_UNITS } from "../../../internal/fish-geometry/FISH_UNITS";
import { declareFish } from "../../../internal/fish-geometry/declareFish";

/** Constructs a trout-sized fish whose body the body-and-tail law bends. */
export namespace AutoMovieArchetypeFish {
  /**
   * A rainbow trout (Oncorhynchus mykiss) held straight, its snout at the
   * origin and its body along `-Z`, as the chain wave laws read a body: head
   * at the origin, `+Z` ahead. Its deepest section touches `Y = 0`.
   *
   * The body from snout to caudal peduncle is one link between each two of the
   * stated sections, all of equal length, each an eight-sided cell deeper than
   * it is wide, as a trout is compressed. The head's link rides the model's root
   * and carries the pectoral fins, each on a hinge along its root; each later link
   * hangs on a hinge, `segment1`
   * on, at its joint with the link ahead, about `+Y`, riding the hinge ahead of
   * it. The dorsal fin rides the link under it and the caudal fin the last, so
   * the last link runs to the tail's tip. The hinges form one
   * chain in that order, from the head to the tail. The mass is the author's or, for a trout, FishBase's length-weight relation at the drawn
   * length. `sizes: "specimen"` declares a fish of another kind.
   *
   * @param params Authored profile in metres, optional total length and build.
   * @param seed Draw the length when it is absent.
   * @returns A model declaration for the compiler.
   * @throws RangeError when the widths and depths differ in number, or the
   *   dorsal fin stands on no link behind the head's.
   */
  export function create(
    params: AutoMovieArchetypeFish.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFish.Affordance,
    AutoMovieArchetypeFish.Dimension
  > {
    return declareFish(params, seed);
  }

  /**
   * The links of a body of seven sections, from snout to caudal peduncle. A body
   * of other sections has one link fewer than it has sections.
   */
  export const SEGMENTS: number = FISH_SEGMENTS;

  /**
   * The hinge ahead of each link but the head's, `segment1` behind the head to
   * the one ahead of the tail's link; each bends the body behind it the build's
   * `bend` either way. `leftPectoral` and `rightPectoral` turn a pectoral fin
   * about its root by the build's `finBeat` either way, a positive turn up.
   */
  export type Affordance =
    | "leftPectoral"
    | "rightPectoral"
    | `segment${number}`;

  /** Snout to the caudal fin's tip, total length, metres. */
  export type DrawnDimension = "length";

  /** The drawn length, the peduncle's place, metres, and the mass, kilograms. */
  export type Dimension = DrawnDimension | "mass" | "peduncle";

  /**
   * Section sizes in metres at equal steps from snout to peduncle.
   *
   * @minItems 3
   */
  export type Profile = readonly number[];

  /** The model id and any fixed length. */
  export interface IParams extends Partial<Record<DrawnDimension, number>> {
    /** The source location and scene model id, which defaults to fish. */
    location: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * Whether the length is the rainbow trout's published one or a specimen's,
     * which the author states with its mass; published when absent.
     */
    sizes?: "published" | "specimen";
    /** Total mass, kilograms; a trout's follows its length when absent. */
    mass?: number;
    /** Distance from the snout to the caudal peduncle, metres. */
    peduncle: number;
    /** Full widths and depths at the sections, equally many of both. */
    widths: Profile;
    depths: Profile;
    /** Tail span and fin dimensions, metres. */
    caudalSpread: number;
    dorsalHeight: number;
    pectoralLength: number;
    finThickness: number;
    /** What the fish is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** What a fish is made to, beside its measures. */
  export interface IBuild {
    /** The turn of each hinge to either side, degrees. */
    bend: number;

    /**
     * How far a pectoral fin beats up and down, degrees.
     *
     * @minimum 0
     */
    finBeat: number;

    /**
     * The section the dorsal fin begins at, counted from the snout's 0.
     *
     * @type uint32
     * @minimum 1
     */
    dorsal: number;

    /** The dorsal fin's peak behind its beginning, a share of its link. */
    dorsalPeak: number;

    /** The pectoral fins' roots below the axis, a share of the half depth there. */
    pectoralRoot: number;

    /** The colour of the head. */
    headColor: string;

    /** The colour of the body behind it. */
    flankColor: string;

    /** The colour of the fins. */
    finColor: string;
  }

  /** One authored build. */
  export const BUILD: Readonly<IBuild> = FISH_BUILD;

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FISH_UNITS;

  /** The rainbow trout's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = FISH_BANDS;
}
