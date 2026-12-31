import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareBinPartParams } from "../../../internal/architecture-parts/IDeclareBinPartParams";
import { declareBinPart } from "../../../internal/architecture-parts/declareBinPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BIN_UNITS } from "../../../internal/mounted-fixtures/BIN_UNITS";
import { createBinArchetype } from "../../../internal/mounted-fixtures/createBinArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { BIN_MODELS } from "../../../internal/street-fixtures/BIN_MODELS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a waste container with a hinged lid, on two wheels or as a dumpster. */
export namespace AutoMovieArchetypeBin {
  /**
   * A waste container standing on the ground: a two-wheeled bin or a front-load
   * dumpster.
   *
   * Each stands on `y = 0` with its front toward `+Z` and its lid hinged along
   * its back top edge. It is one of its maker's two models read, whole: the
   * model given, or one drawn from the seed; or one that its author measured,
   * where `source` is `specimen`. Both bodies are open shells. A
   * wheeled bin has its lid, a recess at its back foot with two wheels that
   * roll, and a `grip` bar behind its body by the sheet's difference of total
   * and bin depth, where it is gripped to tip the bin onto its wheels and haul
   * it. A dumpster's body is narrower at the base than at the lid, which slopes
   * from the higher back to the front, and a sleeve along each side of its upper
   * half takes a truck's fork. `lid` is the lid's hinge on both.
   *
   * A dumpster rests on its steel body: steel on concrete
   * (`AutoMovieArchetypeFriction`).
   *
   * @param params The kind, the model if the author fixes it, and the
   *   construction sizes that no sheet gives, estimated when absent.
   * @param seed The seed that draws the model when it is not given. Without a
   *   seed, an omitted model is reported.
   * @returns The container.
   */
  export function create(
    params: AutoMovieArchetypeBin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBin.Affordance,
    AutoMovieArchetypeBin.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createBinArchetype(physical, seed),
      detail,
      FITTING_DETAILS.bin,
    );
  }

  /* The bin's companion types and constants. */
  /**
   * The kinds of container:
   *
   * - `wheelieBin`: a two-wheeled bin with a haul handle behind its body.
   * - `dumpster`: a front-load dumpster, narrower at the base than at the lid.
   */
  export type Kind = "wheelieBin" | "dumpster";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    wheelieBin: true,
    dumpster: true,
  });

  /**
   * The affordance ids:
   *
   * - `lid`: the lid's hinge along the back top edge, its axis along `-X`.
   * - `face`: the front face, pushed to move the container; a dumpster's is what
   *   stands over its waist.
   * - `mouth`: the mouth under the lid, inside the walls.
   * - `grip`: a wheeled bin's handle behind its back, a bar.
   * - `wheel-left`, `wheel-right`: a wheeled bin's wheels, which roll about `+X`.
   * - `pocket-left`, `pocket-right`: the clear openings of a dumpster's fork
   *   pockets, passed along `Z`.
   */
  export type Affordance =
    | "lid"
    | "face"
    | "mouth"
    | "grip"
    | "wheel-left"
    | "wheel-right"
    | "pocket-left"
    | "pocket-right";

  /**
   * The models read, each picked whole:
   *
   * - `240L`, `360L`: SULO's 240 and 360 litre wheeled bins, for the `wheelieBin`
   *   kind.
   * - `2yd`, `3yd`: Wastequip's 2 and 3 cubic yard front-load containers, for the
   *   `dumpster` kind.
   */
  export type Model = keyof typeof BIN_MODELS.wheelieBin | keyof typeof BIN_MODELS.dumpster;

  /**
   * The dimensions, metres unless stated. Each model gives `width`, `depth` and
   * `height`, a wheeled bin's body's or a dumpster's length across the front
   * over its fork pockets, depth at the lid and height at the front; `top`, a
   * wheeled bin's height with its lid or a dumpster's height at the back;
   * `overallDepth`, a wheeled bin's depth with its handle; `baseDepth`, a
   * dumpster's depth at the base; `handle`, a wheeled bin's handle width;
   * `wheel`, its wheels' diameter; and `mass`, kilograms. The construction
   * sizes are estimates.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "top"
    | "overallDepth"
    | "baseDepth"
    | "handle"
    | "wheel"
    | "mass"
    | ConstructionDimension;

  /**
   * What no sheet gives: the shell's `wall`, the thickness of a wheeled bin's `bar`
   * and of its `axle`, half the bar's until stated, its `wheelWidth`, the height at which a dumpster's `waist` widens
   * toward the front, halfway up its front until stated, its `lidThickness` and the outer `pocketWidth` and
   * `pocketHeight` of its fork pockets, metres, and `lidTravel`, how far the lid
   * opens, degrees.
   */
  export type ConstructionDimension =
    | "wall"
    | "bar"
    | "axle"
    | "wheelWidth"
    | "waist"
    | "lidThickness"
    | "pocketWidth"
    | "pocketHeight"
    | "lidTravel";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BIN_UNITS;

  /** Each kind's models with their figures. */
  export const MODELS: Readonly<
    Record<
      Kind,
      Readonly<
        Partial<Record<Model, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = BIN_MODELS;

  /** The parameters: the kind, and the model if fixed. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IWheelieBinParams | IDumpsterParams);

  /** A wheelie bin with one of its litre-rated models. */
  export interface IWheelieBinParams
    extends ISharedParams,
      Partial<
        Record<
          | "wall" | "bar" | "axle" | "wheelWidth" | "lidTravel" | "width" | "depth"
          | "height" | "top" | "overallDepth" | "handle" | "wheel" | "mass",
          number
        >
      > {
    /** Selects a two-wheeled kerbside wheelie bin. */
    kind: "wheelieBin";

    /** Colors in place of the authored ones: of the body, and of wheels and axle. */
    colors?: Readonly<Partial<Record<"body" | "wheel", string>>>;

    /** The litre-rated model; drawn from the seed when absent. */
    model?: keyof typeof BIN_MODELS.wheelieBin;
  }

  /** A dumpster with one of its cubic-yard models. */
  export interface IDumpsterParams
    extends ISharedParams,
      Partial<
        Record<
          | "wall" | "waist" | "lidThickness" | "pocketWidth" | "pocketHeight" | "lidTravel"
          | "width" | "depth" | "height" | "top" | "baseDepth" | "mass",
          number
        >
      > {
    /** Selects a dumpster, the large lidded skip. */
    kind: "dumpster";

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"body" | "lid", string>>>;

    /** The cubic-yard model; drawn from the seed when absent. */
    model?: keyof typeof BIN_MODELS.dumpster;
  }

  /** The parameters both kinds of container share. */
  interface ISharedParams {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which container. */
    kind: Kind;

    /** Which of the kind's models; drawn from the seed when absent. */
    model?: Model;

    /**
     * `specimen` takes every size of the maker's sheet from the author and no
     * model; `published`, one of the models, when absent.
     */
    source?: "published" | "specimen";

    /** The model's id, unique in a scene; `bin` when absent. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a wheeled bin or dumpster as a reusable part. */
  export type IPartParams = IDeclareBinPartParams;

  /**
   * Declare a two-wheeled bin (with rolling wheel bands) or a front-load dumpster
   * (with fork pockets) as a composable part. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for treaded lids, gripped handles and moulded wheels.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareBinPart(params);
  }
}
