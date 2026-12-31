import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareWoodStockPart } from "../../../internal/templates/woodStock/declareWoodStockPart";

/** Declares the wood a carpenter works on: a board and the sawhorse under it. */
export namespace AutoMovieArchetypeWoodStock {
  /** A plank to measure, mark, saw and sand, or a sawhorse that carries it. */
  export type Kind = "board" | "sawhorse";

  /**
   * Places and parting joint:
   *
   * - `top`: the upper face of either, facing `+Y`.
   * - `measureEnd`: the board's end at `+X`, facing out, where a tape hooks on.
   * - `farEnd`: the board's end at `-X`, facing out.
   * - `cutLine`: the middle of the line to cut on the board's top, its `+X` along the line.
   * - `cut`: what holds the two pieces together on that line until parted.
   * - `grip`: where the free hand presses the board's top down; moves with the offcut when nearer the measured end than the cut.
   * - `edge`: the board's long edge on the `+Z` side, from the far end to the line or measured end.
   * - `beamGrip`: a sawhorse's whole beam, gripped from above.
   */
  export type Affordance =
    | "top"
    | "measureEnd"
    | "farEnd"
    | "cutLine"
    | "cut"
    | "grip"
    | "edge"
    | "beamGrip";

  /** Measurements of the board: `cut` and `hold` lie in from the measured `+X` end. */
  export type BoardDimension = "length" | "width" | "thickness" | "cut" | "hold" | "mass";

  /** Measurements of the sawhorse; those of {@link Lesser} follow estimated shares when omitted. */
  export type SawhorseDimension =
    | "height"
    | "length"
    | "width"
    | "beamDepth"
    | "spread"
    | "legDiameter"
    | "mass"
    | Lesser;

  /** Lesser sawhorse sizes an author may leave to estimated shares. */
  export type Lesser = "legSpan" | "rungRise" | "rungDiameter";

  /** Every measurement of either kind. */
  export type Dimension = BoardDimension | SawhorseDimension;

  /** The sawhorse's measurements, the lesser ones optional. */
  export type ISawhorseMeasures = Readonly<
    Record<Exclude<SawhorseDimension, Lesser>, number> & Partial<Record<Lesser, number>>
  >;

  /** The authored color of each kind's wood. */
  export const COLORS: Readonly<Record<Kind, string>> = {
    board: "#c89f6a",
    sawhorse: "#b98d58",
  };

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    width: "m",
    thickness: "m",
    cut: "m",
    hold: "m",
    mass: "kg",
    height: "m",
    beamDepth: "m",
    spread: "m",
    legDiameter: "m",
    legSpan: "m",
    rungRise: "m",
    rungDiameter: "m",
  };

  /** One layout for each kind, in metres and kilograms. */
  export const REFERENCE: Readonly<{
    board: Readonly<Record<BoardDimension, number>>;
    sawhorse: ISawhorseMeasures;
  }> = {
    board: { length: 1.2, width: 0.14, thickness: 0.02, cut: 0.35, hold: 0.55, mass: 1.7 },
    sawhorse: {
      height: 0.62,
      length: 0.8,
      width: 0.09,
      beamDepth: 0.045,
      spread: 0.46,
      legDiameter: 0.035,
      mass: 5,
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: ["board", "sawhorse"] as Kind[] } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, places and mass of a board. Absent sizes are those of {@link REFERENCE}. */
  export interface IBoardPartParams
    extends Readonly<Partial<Record<Exclude<BoardDimension, "cut" | "hold" | "mass">, PartMeasure>>> {
    /** Selects the board, as an absent kind does. */
    readonly kind?: "board";

    /**
     * How far in from the measured end the line to cut lies, metres. When absent,
     * the board is whole with no `cutLine` and no `cut` joint.
     */
    readonly cut?: number;

    /** How far in from the measured end the hand presses, metres; no `grip` when absent. */
    readonly hold?: number;

    /**
     * Mass of the whole board, kilograms. When absent, the reference board takes
     * {@link REFERENCE}'s mass and any other board weighs by its wood.
     */
    readonly kg?: number;

    /** Color swatch overriding the kind default. */
    readonly color?: string;

    /** Per-kind color overrides. */
    readonly colors?: Readonly<Partial<Record<Kind, string>>>;
  }

  /** Sizes and mass of a sawhorse. Absent sizes are those of {@link REFERENCE} or estimated shares. */
  export interface ISawhorsePartParams
    extends Readonly<Partial<Record<Exclude<SawhorseDimension, "mass">, PartMeasure>>> {
    /** Selects the sawhorse. */
    readonly kind: "sawhorse";

    /**
     * Mass of the whole sawhorse, kilograms. When absent, the reference sawhorse takes
     * {@link REFERENCE}'s mass and any other one weighs by its wood.
     */
    readonly kg?: number;

    /** Color swatch overriding the kind default. */
    readonly color?: string;

    /** Per-kind color overrides. */
    readonly colors?: Readonly<Partial<Record<Kind, string>>>;
  }

  /** Kind, sizes and mass of a board or sawhorse. */
  export type IPartParams = IBoardPartParams | ISawhorsePartParams;

  /**
   * Declare a board or sawhorse standing on the origin with its length along `X`.
   *
   * Its port `base` is at the origin. A board exposes `top`, `measureEnd`, `farEnd`,
   * `edge`, and where stated `cutLine` and `grip`, with a zero-travel loose `cut` hinge
   * separating the retained board and offcut. A sawhorse exposes `top` and `beamGrip`
   * with a beam carried on four leaning legs and two rungs.
   *
   * @param params What differs from the reference object of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWoodStockPart(params, REFERENCE, COLORS);
  }
}
