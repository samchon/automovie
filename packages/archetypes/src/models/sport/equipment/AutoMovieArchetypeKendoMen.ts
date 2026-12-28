import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { KENDO_MEN_REFERENCE } from "../../../internal/sport-implements/KENDO_MEN_REFERENCE";
import { KENDO_MEN_UNITS } from "../../../internal/sport-implements/KENDO_MEN_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createKendoMen } from "../../../internal/sport-implements/createKendoMen";
import { declareKendoMenPart } from "../../../internal/sport-parts/declareKendoMenPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The men, the helmet of kendo armour, with its grille, shoulder flaps and throat flap. */
export namespace AutoMovieArchetypeKendoMen {
  /**
   * The men, the helmet of kendo armour, with its grille, shoulder flaps and throat flap.
   *
   * It stands as worn by a body that faces `+Z`, `+Y` up and the wearer's left toward
   * `+X`. Its shoulder flaps lift with the arms and its throat flap gives way to a
   * thrust.
   *
   * Use `detail: "high"` for quilted flaps and grille bars with worked ends.
   *
   * @param params Its outer sizes, its padding and mass, and any lesser size that its
   *   author measured.
   * @param seed Not read, for nothing here is left to chance.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...armour } = params;
    return dressModel(
      createKendoMen(armour, seed),
      detail,
      SPORT_DRESSES.kendoMen,
    );
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the padded inside top, which rests on the head's crown.
   * - `men`: the top, the struck head region, facing up.
   * - `tsuki`: the throat flap, the thrust region, facing forward.
   * - `liftLeft` and `liftRight`: the hinges of the shoulder flaps, which lift outward.
   * - `throat`: the hinge of the throat flap, which gives way backward.
   */
  export type Affordance =
    | "wear"
    | "men"
    | "tsuki"
    | "liftLeft"
    | "liftRight"
    | "throat";

  /**
   * The free dimensions, metres, degrees and kilograms:
   *
   * - `width`: the shell across.
   * - `height`: from the throat flap's foot to the top.
   * - `depth`: front to back, with the grille.
   * - `padThickness`: the padding.
   * - `crownHeight`: the shell from the brow up.
   * - `grilleHeight`: the grille from the brow to its lowest bar.
   * - `grilleBulge`: how far the grille stands before the shell.
   * - `barDiameter`: a bar of the grille.
   * - `throatWidth`: the throat flap across.
   * - `throatSwing`: how far the throat flap gives way.
   * - `shoulderLength`: a shoulder flap down.
   * - `shoulderDepth`: a shoulder flap front to back.
   * - `shoulderSpread`: a shoulder flap's lean outward at rest.
   * - `shoulderSwing`: a shoulder flap's further lift.
   * - `mass`: the whole piece.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "padThickness"
    | "crownHeight"
    | "grilleHeight"
    | "grilleBulge"
    | "barDiameter"
    | "throatWidth"
    | "throatSwing"
    | "shoulderLength"
    | "shoulderDepth"
    | "shoulderSpread"
    | "shoulderSwing"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KENDO_MEN_UNITS;

  /** What a size is that neither its author nor a share of the piece gives. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...KENDO_MEN_REFERENCE,
    width: 0.24,
    height: 0.3,
    depth: 0.26,
    mass: 1.2,
    padThickness: 0.02,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `grille`: the bars before the face.
   * - `pad`: the quilted shell and its flaps.
   */
  export type Colored = "grille" | "pad";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.kendoMen;

  /** The parameters. A lesser size follows the outer ones when absent. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    width: number;
    height: number;
    depth: number;
    padThickness: number;
    mass: number;

    /**
     * The level bars of the grille; 14 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    bars?: number;

    /** How heavy each material is beside the others; the references when absent. */
    densities?: Readonly<Partial<Record<"pad" | "grille", number>>>;

    /** How the padding gives way to a strike; rigid when absent. */
    padding?: Omit<IAutoMovieModelYieldSqueeze, "type">;

    /** The model's id, unique in a scene; `kendoMen` when absent. */
    id?: string;
  }

  /** A kendo men helmet as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly bars?: number;
    readonly massKg?: PartMeasure;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a kendo helmet as one part exposing `wear`, `men`, `tsuki`, `liftLeft`, `liftRight` and `throat`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKendoMenPart(params);
  }
}
