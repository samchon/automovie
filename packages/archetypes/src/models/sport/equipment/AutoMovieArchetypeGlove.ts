import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { declareGlovePart } from "../../../internal/sport-parts/declareGlovePart";
import { GLOVE_COLORS } from "../../../internal/wearable-geometry/GLOVE_COLORS";
import { GLOVE_KINDS } from "../../../internal/wearable-geometry/GLOVE_KINDS";
import { GLOVE_REFERENCE } from "../../../internal/wearable-geometry/GLOVE_REFERENCE";
import { GLOVE_UNITS } from "../../../internal/wearable-geometry/GLOVE_UNITS";
import { createGloveArchetype } from "../../../internal/wearable-geometry/createGloveArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a fielder's glove or a catcher's mitt of baseball. */
export namespace AutoMovieArchetypeGlove {
  /**
   * The kinds of baseball glove:
   *
   * - `fielder`: a fielder's glove.
   * - `catcher`: a catcher's mitt.
   */
  export type Kind = "fielder" | "catcher";

  /** One stall that a finger, or several together, lies in. */
  export interface IStall {
    /** The stall's part; its tip is this id followed by `Tip`. */
    readonly id: string;

    /** The dimension that measures it from the wrist's end to its tip. */
    readonly length: "length" | "middleLength" | "ringLength" | "littleLength";
  }

  /**
   * The affordance ids:
   *
   * - `hand`: the wrist opening, its `+Y` out of it toward `-Z`.
   * - `pocket`: the catching face on the palm, in the corner between the web and
   *   the fingers, facing up.
   * - `fold`: the hinge that shuts the glove.
   */
  export type Affordance = "hand" | "pocket" | "fold";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the wrist's end to the tip of the first finger, or of the
   *   mitt's finger section.
   * - `width`: across the palm at the fingers' base.
   * - `thickness`: the closed glove on its back; open, it lies half as high.
   * - `mass`: kilograms.
   * - `middleLength`, `ringLength`, `littleLength`: the other stalls of a glove
   *   with more than one, as a fielder's has, each from the wrist's end to its tip.
   * - `thumbLength`, `thumbWidth`: the thumb, from the wrist's end and across.
   * - `heelLength`: from the wrist's end to the crotch, where the web begins.
   * - `fingerRoot`: from the wrist's end to where the fingers leave the palm.
   * - `tipLength`, `tipShare`: a finger's narrowing end and its last section as
   *   a share of the finger's own.
   * - `corner`: what each edge of a finger is cut by.
   * - `leather`: one side's leather with its padding.
   * - `webTop`, `webBottom`: from the first finger to the thumb at the web's top
   *   and at the crotch.
   * - `webDepth`, `webThickness`, `webGap`: the web from the crotch to its top,
   *   its leather, and what lies open between two of its straps.
   * - `strapWidth`, `backOpening`: the strap over the wrist and the opening
   *   between it and the glove's back.
   * - `pocketWidth`, `pocketLength`: the pocket across and along the palm; a half
   *   of the width and a third of the length where not given.
   * - `foldAngle`: degrees the glove shuts by; 180 lays the thumb on the palm.
   */
  export type Dimension =
    | "thickness"
    | "length"
    | "width"
    | "mass"
    | "middleLength"
    | "ringLength"
    | "littleLength"
    | "thumbLength"
    | "thumbWidth"
    | "heelLength"
    | "fingerRoot"
    | "tipLength"
    | "tipShare"
    | "corner"
    | "leather"
    | "webTop"
    | "webBottom"
    | "webDepth"
    | "webThickness"
    | "webGap"
    | "strapWidth"
    | "backOpening"
    | "pocketWidth"
    | "pocketLength"
    | "foldAngle";

  /**
   * The parts that have a color of their own:
   *
   * - `leather`: the palm, the back, the stalls and the strap.
   * - `web`: the straps between the thumb and the first finger.
   */
  export type Colored = "leather" | "web";

  /** The authored colors of a ball glove whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = GLOVE_COLORS;

  /**
   * The parameters: the kind, the closed thickness, the mass, and any other
   * dimension the author measures. A mitt also needs its width.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    thickness: number;
    /** Which glove. */
    kind: Kind;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * The stalls from the thumb's side on, which share the width equally; those of
     * its kind when absent. So a glove may join two fingers or leave one out.
     */
    stalls?: readonly IStall[];

    /** The hand that wears it, the left when absent. */
    hand?: "left" | "right";

    /** Straps of the web between the thumb and the first finger, five when absent. */
    webStraps?: number;

    /**
     * Whether the Official Baseball Rules bound the sizes, as they do when
     * absent. A `free` glove, such as a child's or one for softball, has its
     * author's sizes.
     */
    rules?: "official" | "free";

    /** The model's id, unique in a scene; `glove` when absent. */
    id?: string;
  }

  /**
   * A baseball glove: a fielder's glove or a catcher's mitt.
   *
   * It lies on its back on the floor, the pocket up, the fingers toward `+Z`
   * and the wrist opening toward `-Z`, the middle of its palm across and of its
   * length along over the origin. `hand` is
   * the wrist opening the hand slides into, its `+Y` out of the opening;
   * `pocket` the catching face a ball comes to, facing up. A glove is worn on
   * the hand (`IHumanProp.worn`), so a catch reads the pocket where the hand
   * carries it.
   *
   * The hinge `fold` shuts it: the thumb, its heel and the web turn over the
   * palm about the palm's edge beside the first finger.
   *
   * Use `detail: "high"` for leather panels turned in at their sewn edges.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGlove.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGlove.Affordance,
    AutoMovieArchetypeGlove.Dimension
  > {
    const { detail, ...glove } = params;
    return dressModel(
      createGloveArchetype(glove, seed),
      detail,
      SPORT_DRESSES.glove,
    );
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = GLOVE_KINDS;

  /** Each dimension's unit, which its limit and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GLOVE_UNITS;

  /** What a glove measures where its author says nothing, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    fielder: { ...GLOVE_REFERENCE.fielder, mass: 0.6, thickness: 0.07 },
    catcher: {
      ...GLOVE_REFERENCE.catcher,
      mass: 0.8,
      thickness: 0.09,
      width: 0.18,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A baseball glove as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly hand?: "left" | "right";
    readonly stalls?: readonly IStall[];
    readonly webStraps?: number;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a baseball glove or catcher's mitt as one part exposing `hand`, `pocket` and `fold`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGlovePart(params);
  }
}
