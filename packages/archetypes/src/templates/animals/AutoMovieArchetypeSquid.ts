import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { SQUID_BUILD } from "../../internal/templates/aquatic/squid-geometry/SQUID_BUILD";
import { SQUID_COLORS } from "../../internal/templates/aquatic/squid-geometry/SQUID_COLORS";
import { SQUID_REFERENCE } from "../../internal/templates/aquatic/squid-geometry/SQUID_REFERENCE";
import { SQUID_UNITS } from "../../internal/templates/aquatic/squid-geometry/SQUID_UNITS";
import type { PartMeasure } from "../../internal/templates/aquatic/animal-parts/PartMeasure";
import { declareSquidPart } from "../../internal/templates/aquatic/animal-parts/declareSquidPart";

/** Declares a squid swimming tail first. */
export namespace AutoMovieArchetypeSquid {

  /**
   * Places and controls:
   *
   * - `arm1`, `arm2` and so on: an arm's ball joint at the head, in even steps
   *   about `Z` from `+X`; `arm1Link2` is the joint between its first two links.
   * - `leftTentacle` and `rightTentacle`: a tentacle's ball joint at the
   *   head; `+X` is left. The joints along it are named alike.
   * - `leftFin` and `rightFin`: a fin's hinge along the mantle's axis. A positive
   *   turn raises its edge, and the fin bows the same way with it.
   *
   * The limbs swing and twist without a limit: a squid's limb has no bone and no
   * joint that would stop it. Positive flexion spreads a limb outward.
   */
  export type Affordance =
    | "leftFin"
    | "rightFin"
    | `${`arm${number}` | "leftTentacle" | "rightTentacle"}${"" | `Link${number}`}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `mantleLength`: from the mantle's opening to its tip.
   * - `mantleDiameter`: the mantle at its thickest.
   * - `finSpan`: both fins from edge to edge.
   * - `armLength`: each of the arms.
   * - `tentacleLength`: each of the two tentacles.
   * - `mass`: the animal without the water in its mantle, kilograms.
   */
  export type Dimension =
    | "mantleLength"
    | "mantleDiameter"
    | "finSpan"
    | "armLength"
    | "tentacleLength"
    | "mass";

  /** Measurements and structural counts checked by the model draw. */
  export type DrawKey = Dimension | "arms" | "armLinks" | "tentacleLinks" | "mantleStations";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number> {
    readonly detail?: "low" | "high";
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `squid`. */
    id?: string;

    /** What the squid is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `body`: the mantle with its fins, the head and the funnel.
   * - `limbs`: the arms and the tentacles.
   * - `eyes`: the eyes.
   */
  export type Colored = "body" | "limbs" | "eyes";

  /**
   * What a squid is made to, beside its measurements. A length without another
   * measure is a share of the mantle's diameter.
   */
  export interface IBuild {
    /**
     * The mantle's outline from its opening to its tip: the way along it as a
     * share of its length, and the radius there as a share of the greatest.
     *
     * @minItems 2
     */
    mantle: readonly (readonly [along: number, radius: number])[];

    /**
     * How much narrower the mantle is at the end of a jet, a share of its diameter.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    jet: number;

    /**
     * How far each fin beats up and down, degrees.
     *
     * @minimum 0
     */
    finBeat: number;

    /**
     * How much further its edge turns than its root at the end of a beat, degrees.
     *
     * @exclusiveMinimum 0
     */
    finBow: number;

    /** Where the fins begin, a share of the mantle's length. */
    finRoot: number;

    /** Where they are widest, a share of the mantle's length. */
    finWidest: number;

    /** Their thickness. */
    finThickness: number;

    /** The head's radius. */
    headRadius: number;

    /** The head's middle behind the mantle's opening. */
    headBack: number;

    /** An eye's radius. */
    eyeRadius: number;

    /** An eye's middle from the head's. */
    eyeOut: number;

    /** The funnel's radius. */
    funnelRadius: number;

    /** The middle of the funnel's root, along `Y` and `Z`. */
    funnelRoot: readonly [y: number, z: number];

    /** The middle of its mouth, along `Y` and `Z`. */
    funnelMouth: readonly [y: number, z: number];

    /** The limbs' roots behind the head's middle, a share of its radius. */
    mouth: number;

    /**
     * Its arms, without the tentacles.
     *
     * @type uint32
     */
    arms: number;

    /**
     * The straight links of an arm.
     *
     * @type uint32
     * @minimum 1
     */
    armLinks: number;

    /** An arm's radius. */
    armRadius: number;

    /** The arms' roots from the middle. */
    armRoot: number;

    /** The arms' tips from the middle. */
    armSpread: number;

    /**
     * The straight links of a tentacle.
     *
     * @type uint32
     * @minimum 1
     */
    tentacleLinks: number;

    /** A tentacle's radius. */
    tentacleRadius: number;

    /** The tentacles' roots from the middle. */
    tentacleRoot: number;

    /** The tentacles' tips from the middle. */
    tentacleSpread: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = SQUID_BUILD;

  /** The authored colors of the squid whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SQUID_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<DrawKey, AutoMovieModelUnit>> =
    SQUID_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SQUID_REFERENCE;

  /** Parameters for the pure declarative squid part template. */
  export interface IPartParams {
    readonly mantleLength?: PartMeasure;
    readonly mantleDiameter?: PartMeasure;
    readonly finSpan?: PartMeasure;
    readonly armLength?: PartMeasure;
    readonly tentacleLength?: PartMeasure;
    readonly arms?: number;
    readonly finRoot?: PartMeasure;
    readonly finBeat?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    /** Custom build overriding {@link BUILD} with multi-link limbs, funnel and bowed loft fins. */
    readonly build?: Partial<IBuild>;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    /** A rigid drawing cannot follow the mantle. Leave it out for high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a squid with fins, head, arms and tentacles. As `contraction` goes from 0 to 1,
   * the mantle and its `margin` port move inward by 30% of the radius at fixed length.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSquidPart(params);
  }
}
