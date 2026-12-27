import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { IVesselInputs } from "../../../internal/container-geometry/IVesselInputs";
import { VESSEL_BUILDS } from "../../../internal/container-geometry/VESSEL_BUILDS";
import { VESSEL_COLORS } from "../../../internal/container-geometry/VESSEL_COLORS";
import { VESSEL_MODELS } from "../../../internal/container-geometry/VESSEL_MODELS";
import { VESSEL_UNITS } from "../../../internal/container-geometry/VESSEL_UNITS";
import { createDishArchetype } from "../../../internal/container-geometry/createDishArchetype";
import { declareBowlPart } from "../../../internal/container-parts/declareBowlPart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";

/** Constructs a ceramic model bowl with a supported interior and underside grip. */
export namespace AutoMovieArchetypeBowl {
  /**
   * Build an open ceramic bowl resting on its floor at model Y zero.
   *
   * The upward `edge` is the opening height. The `inside` rectangle lies on the
   * round floor, and the two-hand `body` grips from underneath.
   * Use `detail: "high"` for its foot ring, its swelling side and its rounded lip.
   *
   * @param params Optional scene ID, a complete bowl catalogue model or a
   *   specimen's own sizes, and build. The default ID is `bowl`.
   * @param seed Numeric seed for an omitted model. Without it an omitted model
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBowl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBowl.Affordance,
    AutoMovieArchetypeBowl.Dimension
  > {
    return createDishArchetype("bowl", params, seed);
  }

  /** Recorded bowl labels `ikea365`, `sunnyDay18` and `sunnyDayCereal`. */
  export type Model = keyof typeof VESSEL_MODELS.bowl;

  /**
   * Recorded outside span and rim height in metres, and model mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /** Upward `edge` and supported `inside`, plus a two-hand underside `body` grip. */
  export type Affordance = "body" | "inside" | "edge";

  /** Optional scene ID, a recorded bowl model or a specimen's sizes, and build. */
  export interface IParams extends Omit<
    IVesselInputs.IKindParams<"bowl">,
    "kind" | "model" | "lid"
  > {
    /** Selects one IKEA or Thomas bowl. A published bowl needs it without a seed. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(VESSEL_MODELS.bowl),
  } as const;

  /** What a bowl is made to, metres unless stated. */
  export type IBuild = IVesselInputs.IDishBuild;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = VESSEL_BUILDS.bowl;

  /** The color where the author states none, as `#rrggbb`. */
  export const COLORS: Readonly<IVesselInputs.IColors["bowl"]> = VESSEL_COLORS.bowl;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VESSEL_UNITS;

  /** The recorded sizes and masses. The IKEA 365+ mass is its packed weight. */
  export const MODELS: Readonly<Record<Model, IVesselInputs.Figures>> =
    VESSEL_MODELS.bowl;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, matter and mass of a bowl. */
  export interface IPartParams {
    /** The recorded bowl that gives the sizes its author leaves out; `ikea365` when absent. */
    readonly model?: Model;

    /** Outside diameter at the rim, metres. */
    readonly diameter?: PartMeasure;

    /** Height of the rim, metres. */
    readonly height?: PartMeasure;

    /** Thickness of the wall and the floor, metres; that of {@link BUILD} when absent. */
    readonly wall?: PartMeasure;

    /** What it is made of; ceramic when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Mass, kilograms. Absent, a recorded bowl has its own mass and any other one weighs by
     * its wall.
     */
    readonly kg?: number;
  }

  /**
   * Declare a bowl standing on the origin.
   *
   * It has `rest`, `inside`, `mouth`, `edge`, `leftGrip` and `rightGrip`, and `body`, which two
   * hands take from underneath.
   *
   * @param params What differs from the recorded bowl.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBowlPart(params);
  }
}
