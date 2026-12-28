import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ FIELD_HOCKEY_STICK_REFERENCE } from "../../../internal/sport-implements/FIELD_HOCKEY_STICK_REFERENCE";
import { FIELD_HOCKEY_STICK_UNITS } from "../../../internal/sport-implements/FIELD_HOCKEY_STICK_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createFieldHockeyStickArchetype } from "../../../internal/sport-implements/createFieldHockeyStickArchetype";
import { declareFieldHockeyStickPart } from "../../../internal/sport-parts/declareFieldHockeyStickPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a field hockey stick. */
export namespace AutoMovieArchetypeFieldHockeyStick {
  /**
   * A field hockey stick, flat in front and rounded behind, whose head is bent
   * into a J.
   *
   * The shaft stands along +Y over the origin with the bend's foot on the ground.
   * The playing face points +Z and the toe points -X. Every stick is right-handed:
   * the Rules let only the side to the player's left be flat, with the toe pointing
   * away from the player.
   *
   * Use `detail: "high"` for the grip wound round the handle.
   *
   * @param params The measured weight and head, and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFieldHockeyStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFieldHockeyStick.Affordance,
    AutoMovieArchetypeFieldHockeyStick.Dimension
  > {
    const { detail, ...stick } = params;
    return dressModel(
      createFieldHockeyStickArchetype(stick, seed),
      detail,
      SPORT_DRESSES.fieldHockeyStick,
    );
  }
  /**
   * The sizes, metres unless stated:
   *
   * - `length`: from the ground to the handle's top.
   * - `head`, `toeLength`: the head's height, and its length from the heel's side to
   *   the toe's.
   * - `width`, `depth`: the stick's breadth and thickness at the head.
   * - `edge`, `ridge`: how thick it stands at its sides, and the breadth of its
   *   back.
   * - `handleDiameter`, `gripLength`: the round handle, down from its top.
   * - `across`, `gauge`: from one side of the face to the far side of the back, and
   *   the widest way across, which the Rules pass through a ring of 51 mm. Both
   *   follow from the others.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "toeLength"
    | "width"
    | "depth"
    | "edge"
    | "ridge"
    | "handleDiameter"
    | "gripLength"
    | "mass"
    | "across"
    | "gauge";

  /**
   * The affordance ids:
   *
   * - `blade`: the flat playing face at the lowest part of the bend, where the
   *   stick meets the ball. Its frame sits half the head's breadth over the
   *   ground, midway between heel and toe, with `+Y` out of the face along `+Z`
   *   and `+X` toward the toe. The contact is the head's length (`toeLength`)
   *   across and its breadth (`width`) deep.
   * - `grip`: the stick above the head, held by both hands. Its frame sits on the
   *   handle's axis midway between the head and the top, with `+X` up the stick
   *   and `+Y` toward `+Z`, the face's side. The hands close round the handle's
   *   diameter (`handleDiameter`), and any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The parts that have a color of their own:
   *
   * - `stick`: the head and the shaft.
   * - `grip`: the tape round the handle.
   */
  export type Colored = "grip" | "stick";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.fieldHockeyStick;

  /**
   * The identifier, the measured weight and head, and any size stated in place of
   * its reference. The edges are half of the stick's depth and the back's flat is
   * half of its breadth, where the author states neither.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "across" | "gauge">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `fieldHockeyStick` when absent. */
    id?: string;
    mass: number;
    toeLength: number;
  }

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FIELD_HOCKEY_STICK_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...FIELD_HOCKEY_STICK_REFERENCE,
    mass: 0.5,
    toeLength: 0.1,
  };

  /** A stick that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<
        Partial<Record<Exclude<Dimension, "mass" | "across" | "gauge">, PartMeasure>>
      > {
    /** The stick, kilograms; 0.5 when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a field hockey stick as one part whose bend stands on the ground at `base`, its face
   * toward `+Z` and its toe toward `-X`.
   *
   * Its sites are those of {@link Affordance}.
   *
   * @param params The sizes; those of {@link REFERENCE} and the shares of {@link IParams} when
   *   absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFieldHockeyStickPart(params);
  }
}
