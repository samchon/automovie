import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IVesselInputs } from "../../../internal/container-geometry/IVesselInputs";
import { VESSEL_BANDS } from "../../../internal/container-geometry/VESSEL_BANDS";
import { VESSEL_BUILDS } from "../../../internal/container-geometry/VESSEL_BUILDS";
import { VESSEL_COLORS } from "../../../internal/container-geometry/VESSEL_COLORS";
import { VESSEL_UNITS } from "../../../internal/container-geometry/VESSEL_UNITS";
import { createVaseArchetype } from "../../../internal/container-geometry/createVaseArchetype";
import { declareVasePart } from "../../../internal/container-parts/declareVasePart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";

/** Constructs an upright glass vase with a body grasp and supported interior. */
export namespace AutoMovieArchetypeVase {
  /**
   * Build an open glass vase with its bottom at model Y zero.
   *
   * The round `body` grip faces `-X` at half height. Both opening `edge` and the
   * supported inside floor point toward `+Y`.
   * Use `detail: "high"` for its hollowed foot and its beaded lip.
   *
   * @param params Optional scene ID and finite outside span and height in
   *   metres or mass in kilograms. The ID defaults to `vase`.
   * @param seed Numeric seed for omitted values. Without it an omitted value is
   *   reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeVase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVase.Affordance,
    AutoMovieArchetypeVase.Dimension
  > {
    return createVaseArchetype(params, seed);
  }
  /**
   * Outside width and rim height in metres, and recorded packed mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /** Upward `edge` and floor `inside`, plus a lateral mid-body `body` grasp. */
  export type Affordance = "body" | "inside" | "edge";

  /** Optional scene ID, outside sizes, mass and build. */
  export type IParams = Omit<
    IVesselInputs.IKindParams<"vase">,
    "kind" | "model" | "lid"
  >;

  /** What a vase is made to, metres unless stated. */
  export type IBuild = IVesselInputs.IWellBuild;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = VESSEL_BUILDS.vase;

  /** The color where the author states none, as `#rrggbb`. */
  export const COLORS: Readonly<IVesselInputs.IColors["vase"]> = VESSEL_COLORS.vase;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VESSEL_UNITS;

  /** The published height; the author states the rest. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    VESSEL_BANDS.vase;

  /**
   * Reference diameter and mass for a vase at its published height when no
   * specimen is measured: 155 mm diameter and 1.2 kg mass. Pass them explicitly
   * to `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Record<"diameter" | "mass", number>> = {
    diameter: 0.155,
    mass: 1.2,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Sizes, matter and mass of a vase. Absent, the height is the published one and the rest
   * that of {@link REFERENCE}.
   */
  export interface IPartParams {
    /** Outside diameter at the rim, metres. */
    readonly diameter?: PartMeasure;

    /** Height of the rim, metres. */
    readonly height?: PartMeasure;

    /** Thickness of the wall and the floor, metres; that of {@link BUILD} when absent. */
    readonly wall?: PartMeasure;

    /** What it is made of; glass when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Mass, kilograms. Absent, the default vase has the mass of {@link REFERENCE} and any
     * other one weighs by its wall.
     */
    readonly kg?: number;
  }

  /**
   * Declare a vase standing on the origin.
   *
   * It has `rest`, `inside`, `mouth`, `edge`, `leftGrip`, `rightGrip` and `body`, the wall that
   * one hand holds.
   *
   * @param params What differs from the default vase.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareVasePart(params, {
      ...REFERENCE,
      height: VESSEL_BANDS.vase.height.value,
    });
  }
}
