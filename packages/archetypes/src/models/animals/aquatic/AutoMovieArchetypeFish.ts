import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration } from "@automovie/interface";

import { FISH_BANDS } from "../../../internal/fish-geometry/FISH_BANDS";
import { FISH_SEGMENTS } from "../../../internal/fish-geometry/FISH_SEGMENTS";
import { FISH_UNITS } from "../../../internal/fish-geometry/FISH_UNITS";
import { declareFish } from "../../../internal/fish-geometry/declareFish";

/** Constructs a trout-sized fish whose body the body-and-tail law bends. */
export namespace AutoMovieArchetypeFish {
  /**
   * A rainbow trout (Oncorhynchus mykiss) held straight, its snout at the
   * origin and its body along `-Z`, as the chain wave laws read a body: head
   * at the origin, `+Z` ahead. Its belly touches `Y = 0`.
   *
   * The body from snout to caudal peduncle is `SEGMENTS` links of equal
   * length, each an eight-sided cell deeper than it is wide, as a trout is
   * compressed. The head's link rides the model's root and carries the
   * pectoral fins; each later link hangs on a hinge, `segment1` to
   * `segment5`, at its joint with the link ahead, about `+Y`, riding the hinge
   * ahead of it. The dorsal fin rides the link under it and the caudal fin the
   * last, so the last link runs to the tail's tip. `AutoMovieCoreEntity
   * .fromModel(fish)` lowers the hinges to the rig's chain in that order, and
   * `AutoMovieMotionFish.bodyTail` prepares its wave on those links. The mass
   * is FishBase's length-weight relation for the species at the drawn length.
   *
   * @param params Authored profile in metres and optional total length.
   * @param seed Draw the length when it is absent.
   * @returns A model declaration for the compiler.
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

  /** The links of the body from snout to caudal peduncle, head to tail. */
  export const SEGMENTS: number = FISH_SEGMENTS;

  /**
   * The hinge ahead of each link but the head's, `segment1` behind the head
   * to `segment5` ahead of the tail's link; each bends the body behind it 45
   * degrees either way.
   */
  export type Affordance = `segment${number}`;

  /** Snout to the caudal fin's tip, total length, metres. */
  export type DrawnDimension = "length";

  /** The drawn length and mass, kilograms. */
  export type Dimension = DrawnDimension | "mass" | "peduncle";

  /** Section sizes in metres from snout to peduncle. */
  export type Profile = readonly [number, number, number, number, number, number, number];

  /** The model id and any fixed length. */
  export interface IParams extends Partial<Record<DrawnDimension, number>> {
    /** The source location and scene model id, which defaults to fish. */
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Distance from the snout to the caudal peduncle, metres. */
    peduncle: number;
    /** Full widths and depths at the seven stations, deepest at station two. */
    widths: Profile;
    depths: Profile;
    /** Tail span and fin dimensions, metres. */
    caudalSpread: number;
    dorsalHeight: number;
    pectoralLength: number;
    finThickness: number;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FISH_UNITS;

  /** The rainbow trout's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = FISH_BANDS;
}
