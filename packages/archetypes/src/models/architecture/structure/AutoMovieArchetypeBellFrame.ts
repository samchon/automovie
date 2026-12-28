import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareBellFramePartParams } from "../../../internal/architecture-parts/IDeclareBellFramePartParams";
import { declareBellFramePart } from "../../../internal/architecture-parts/declareBellFramePart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BELL_FRAME_UNITS } from "../../../internal/mounted-fixtures/BELL_FRAME_UNITS";
import { createBellFrameArchetype } from "../../../internal/mounted-fixtures/createBellFrameArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a bell that swings in an open timber frame. */
export namespace AutoMovieArchetypeBellFrame {
  /**
   * A civic bell that swings in an open timber frame on a low plinth.
   *
   * The floor origin is centred under the bell, with the open front along `+Z`.
   * The hollow bell hangs on an axle across the frame and swings front to back,
   * and its clapper swings in it until it strikes the lip.
   *
   * @param params Source location, authored dimensions and an optional scene id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBellFrame.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBellFrame.Affordance,
    AutoMovieArchetypeBellFrame.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createBellFrameArchetype(physical, seed),
      detail,
      FITTING_DETAILS.bellFrame,
    );
  }

  /**
   * - `step`: the part of the plinth ahead of the front posts.
   * - `bell`: the bell's hinge about its axle, along `+X`.
   * - `clapper`: the clapper's hinge under the bell's crown, along `+X`; it
   *   rides the bell.
   * - `lip`: the front of the bell's lip, where a hand or a mallet strikes it.
   */
  export type Affordance = "step" | "bell" | "clapper" | "lip";

  /**
   * What the author measures, and what the compiler reads from it: how far the
   * clapper's ball lies below its hinge at the end of its travel (`clapperDrop`).
   */
  export type Dimension =
    | AuthoredDimension
    | OpenDimension
    | "clapperDrop";

  /**
   * `width` and `depth` between the outer faces of the posts, `height` of the
   * roof's ridge, `postWidth` of a square post and beam, `roofRise` from the
   * eaves to the ridge, `plinthHeight`, `stepDepth` of the plinth ahead of the
   * posts, the bell's `bellDiameter` at its mouth, `bellHeight` from its mouth
   * to its crown, `bellWall` and `clapperLength` from under the crown to the
   * middle of its ball, metres; `bellTravel` and `clapperTravel`, the swing
   * either way, degrees; and the scenic `mass`, kilograms.
   */
  export type AuthoredDimension =
    | "width"
    | "depth"
    | "height"
    | "postWidth"
    | "roofRise"
    | "plinthHeight"
    | "stepDepth"
    | "bellDiameter"
    | "bellHeight"
    | "bellWall"
    | "bellTravel"
    | "clapperLength"
    | "clapperTravel"
    | "mass";

  /**
   * What an author may state, in metres: `eaves`, how far the roof stands out over
   * the posts on every side (`postWidth`).
   */
  export type OpenDimension = "eaves";

  /**
   * The bell's drawn form and its ironwork, as shares of the radius of its mouth,
   * and of its height where the name says so.
   */
  export interface IBellForm {
    /** From the crossbeam down to the axle: the crown turns under the beam. */
    drop: number;

    /** From the axle down to the bell's crown. */
    yoke: number;

    /** Radius of the crown. */
    crown: number;

    /** Radius where the shoulder meets the flare. */
    waist: number;

    /** The flare's height, as a share of the bell's height. */
    flareHeight: number;

    /** Radius of the thickened lip. */
    lip: number;

    /** The lip's height, as a share of the bell's height. */
    lipHeight: number;

    /** Radius of the clapper's ball. */
    ball: number;

    /** Radius of the clapper's rod. */
    rod: number;

    /** Radius of the axle, its hangers and the yoke. */
    iron: number;

    /** From the middle of the axle to either hanger. */
    hanger: number;
  }

  /** Source location, author-supplied dimensions and an optional model id. */
  export interface IParams
    extends
      Record<AuthoredDimension, number>,
      Partial<Record<OpenDimension, number>>,
      Detail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The bell's form; an estimated one stands in for each share left out. */
    bell?: Partial<IBellForm>;

    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"plinth" | "timber" | "canopy" | "bell" | "lip" | "iron", string>>>;
  }

  /** Model lengths are metres, turns are degrees and mass is kilograms. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BELL_FRAME_UNITS;

  /** Reference measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    width: 1.55,
    depth: 1.3,
    height: 2.75,
    postWidth: 0.14,
    roofRise: 0.4,
    plinthHeight: 0.22,
    stepDepth: 0.38,
    bellDiameter: 0.81,
    bellHeight: 0.65,
    bellWall: 0.02,
    bellTravel: 40,
    clapperLength: 0.714,
    clapperTravel: 28,
    mass: 155,
  } as const;

  /** Parameters for declaring a swinging civic bell frame as a reusable part. */
  export type IPartParams = IDeclareBellFramePartParams;

  /**
   * Declare a civic bell in an open timber frame as a composable part with nested
   * `bell` and `clapper` hinges, `step` and `lip` sites. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for chamfered timbers, axle sleeves and bell lip.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareBellFramePart(params);
  }
}
