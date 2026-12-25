import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBowArchetype } from "../../internal/archery-geometry/createBowArchetype";
import { STAGE_HAND_BOW_PROP_KINDS } from "../../internal/stage-prop-geometry/STAGE_HAND_BOW_PROP_KINDS";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

/** Declares a bow that is drawn by hand. */
export namespace AutoMovieArchetypeStageHandBowProp {
  /**
   * A bow held in one hand and drawn with the other: its limbs bend as the string
   * comes back, and an arrow lies on its `rest` with its nock on the string.
   *
   * `kind` names a build; `build` states any part of it otherwise, such as a
   * riser or a surface of its own.
   *
   * @param params The kind, its model or its author's sizes, and the scene id.
   * @param seed Resolves omitted settings.
   * @returns The display model declaration and its joint and contact references.
   */
  export function create(
    params: AutoMovieArchetypeStageHandBowProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageHandBowProp.Affordance,
    AutoMovieArchetypeStageHandBowProp.Dimension
  > {
    return createBowArchetype(params, seed);
  }

  /**
   * The read bows by kind: a longbow's `s1`, `s2` and `s3`, the Mary Rose bow
   * X1-3's approximations S1, S2 and S3; a recurve's `hoyt68` and `hoyt70`,
   * Hoyt's 68 and 70 in recurves on a 25 in Grand Prix riser; a horse bow's
   * `warrior` and `zenith`, the Freddie Warrior and Zenith bows.
   */
  export type Model =
    | "s1"
    | "s2"
    | "s3"
    | "hoyt68"
    | "hoyt70"
    | "warrior"
    | "zenith";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeBow.Dimension;

  /**
   * The bows' shared affordance ids, documented on
   * `AutoMovieArchetypeBow.Affordance`. This producer builds `grip`, `string`,
   * `nock`, `rest`, `upperLimb` and `lowerLimb`.
   */
  export type Affordance = AutoMovieArchetypeBow.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_HAND_BOW_PROP_KINDS;

  /** Each a build of its own: a plain stave, or limbs on a rigid riser. */
  export type Kind = "longbow" | "recurve" | "horseBow";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBow.IParams,
    "location" | "sizes" | "colors" | "riserLength" | "id" | "length" | "depth" | "brace" | "nockHeight" | "mass" | "draw"
  > {
    /** Which build the bow starts from. */
    kind: Kind;
    /** A model from this form's catalogue. */
    model?: Model;
    /** A horse bow's draw weight, of its maker's. */
    weight?: AutoMovieArchetypeBow.Weight;
    /** What the bow is built of; what the kind is built of where absent. */
    build?: Partial<AutoMovieArchetypeBow.IHandBow>;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
