import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { FISH_BANDS } from "../../internal/templates/aquatic/fish-geometry/FISH_BANDS";
import { FISH_BUILD } from "../../internal/templates/aquatic/fish-geometry/FISH_BUILD";
import { FISH_COLORS } from "../../internal/templates/aquatic/fish-geometry/FISH_COLORS";
import { FISH_UNITS } from "../../internal/templates/aquatic/fish-geometry/FISH_UNITS";
import type { PartMeasure } from "../../internal/templates/aquatic/animal-parts/PartMeasure";
import { declareFishPart } from "../../internal/templates/aquatic/animal-parts/declareFishPart";

/** Constructs a trout-sized fish whose body the body-and-tail law bends. */
export namespace AutoMovieArchetypeFish {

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

  /** Lengths in metres, mass in kilograms, section count and dorsal station. */
  export type Dimension = DrawnDimension | "mass" | "peduncle" | "dorsal" | "sections";

  /** The body's full size where it is cut across, metres. */
  export interface ISection {
    width: number;
    depth: number;
  }

  /** The model id and any fixed length. */
  export interface IParams
    extends Partial<Record<DrawnDimension, number>> {
    readonly detail?: "low" | "high";
    /** The source location and scene model id, which defaults to fish. */
    location?: IAutoMovieCompilerLocation;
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
    /**
     * The body at equal steps from the snout to the peduncle.
     *
     * @minItems 3
     */
    sections: readonly ISection[];
    /** Tail span and fin dimensions, metres. */
    caudalSpread: number;
    dorsalHeight: number;
    pectoralLength: number;
    finThickness: number;
    /** What the fish is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `head`: the head.
   * - `flanks`: the body behind it.
   * - `fins`: the fins.
   */
  export type Colored = "head" | "flanks" | "fins";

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

    /**
     * The flat sides round the body.
     *
     * @type uint32
     * @minimum 3
     */
    sides: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = FISH_BUILD;

  /** The authored colors of the trout whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FISH_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FISH_UNITS;

  /** The rainbow trout's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = FISH_BANDS;

  /** Reference body profile and fin measurements in metres. */
  export const REFERENCE = {
    peduncle: 0.21,
    sections: [
      { width: 0.012, depth: 0.022 },
      { width: 0.025, depth: 0.046 },
      { width: 0.038, depth: 0.07 },
      { width: 0.034, depth: 0.062 },
      { width: 0.027, depth: 0.049 },
      { width: 0.019, depth: 0.037 },
      { width: 0.014, depth: 0.025 },
    ],
    caudalSpread: 0.076,
    dorsalHeight: 0.025,
    pectoralLength: 0.025,
    finThickness: 0.002,
  } as const;

  /** Parameters for the pure declarative fish part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly peduncle?: PartMeasure;
    readonly sections?: readonly { readonly width: PartMeasure; readonly depth: PartMeasure }[];
    readonly caudalSpread?: PartMeasure;
    readonly dorsalHeight?: PartMeasure;
    readonly pectoralLength?: PartMeasure;
    readonly finThickness?: PartMeasure;
    readonly bend?: PartMeasure;
    readonly finBeat?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable fish part assembly with articulated body segments and pectoral fins. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFishPart(params, REFERENCE);
  }
}
