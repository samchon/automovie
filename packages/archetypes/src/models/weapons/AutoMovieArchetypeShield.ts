import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { SHIELD_BANDS } from "../../internal/stage-prop-geometry/SHIELD_BANDS";
import { SHIELD_BINDING } from "../../internal/stage-prop-geometry/SHIELD_BINDING";
import { SHIELD_BOARD } from "../../internal/stage-prop-geometry/SHIELD_BOARD";
import { SHIELD_BOSS } from "../../internal/stage-prop-geometry/SHIELD_BOSS";
import { SHIELD_FORMS } from "../../internal/stage-prop-geometry/SHIELD_FORMS";
import { SHIELD_GRIP } from "../../internal/stage-prop-geometry/SHIELD_GRIP";
import { SHIELD_MODELS } from "../../internal/stage-prop-geometry/SHIELD_MODELS";
import { SHIELD_REFERENCE } from "../../internal/stage-prop-geometry/SHIELD_REFERENCE";
import { SHIELD_UNITS } from "../../internal/stage-prop-geometry/SHIELD_UNITS";
import { createShieldArchetype } from "../../internal/stage-prop-geometry/createShieldArchetype";
import { SHIELD_COLORS } from "../../internal/stage-prop-geometry/SHIELD_COLORS";

/** Declares a round shield, held in the fist or strapped to the forearm. */
export namespace AutoMovieArchetypeShield {
  /**
   * A round shield: a fist-held buckler, a larger round shield, or one strapped to
   * the forearm.
   *
   * The board stands on its centre with its face toward `+Z`, under a hollow
   * `boss`. A buckler and a round shield have a hole behind the boss, and the
   * `grip` bar crosses it against the back, so the fist lies in the boss. The
   * foam variant is whole: its grip stands off the back on two posts to one
   * side, and a loop of flat straps to the other holds the forearm, using the
   * distinction photographed in The Met's Highland Targe (1996.83) and
   * documented by the Pitt Rivers Museum under enarmes. Its lateral rim marks
   * sit on the shield's profile. A `bound` edge ends in a `binding`, whose
   * outside is the `diameter`. `slung` goes on the model axis at the rearmost
   * depth, with `+Y` toward the wearer and `+X` across the shield.
   *
   * @param params The kind, a buckler's model, the edge and any dimension the
   *   author fixes.
   * @param seed The seed that picks the model left free and draws every
   *   dimension left free inside its band. Without a seed, a model or dimension
   *   left free is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeShield.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShield.Affordance,
    AutoMovieArchetypeShield.Dimension
  > {
    return createShieldArchetype(params, seed);
  }

  /**
   * The kinds of shield: a fist-held `buckler`, a `round` shield and a
   * `strapped` shield worn on the forearm.
   */
  export type Kind = "buckler" | "round" | "strapped";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    buckler: true,
    round: true,
    strapped: true,
  });

  /** How a shield's edge ends: in a strip round it or in the board itself. */
  export type Edge = "bound" | "plain";

  /** What each kind is built of where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = SHIELD_FORMS;

  /** What a shield is built of and how it is held. */
  export interface IForm {
    /** What the model is called. */
    name: string;

    /**
     * How it is held: by a bar across a hole behind the boss, at its `centre`, or
     * `strapped`, by a grip to one side and a loop round the forearm.
     */
    hold: "centre" | "strapped";

    /** How its edge ends. */
    edge: Edge;

    /** What it is of as a whole; the boss and the binding of a foam one are foam. */
    material: AutoMovieModelMaterial;

    /** What it sounds as. */
    acoustic: AutoMovieAcousticMaterial;

    /** The board's colour, as `#rrggbb`, and its density against the other parts'. */
    color: string;
    density: number;
  }

  /** Authored thickness of the board by kind, metres, where the author states none. */
  export const BOARD: Readonly<Record<Kind, number>> = SHIELD_BOARD;

  /** Authored radius of the boss, metres, where the author states none. */
  export const BOSS: number = SHIELD_BOSS;

  /**
   * Authored diameter of the grip bar, which is the grip's `aperture`, metres,
   * where the author states none.
   */
  export const GRIP: number = SHIELD_GRIP;

  /**
   * The affordance ids:
   *
   * - `grip`: the bar behind the boss, taken by the fist from the `-Z` side, its
   *   length, the width of the hand's hole, along `+X`; a strapped shield's bar
   *   beside the middle, its length along `+Y`.
   * - `face`: the whole front, facing `+Z`, as wide and as high as the diameter.
   * - `boss`: the top of the boss's dome, facing `+Z`.
   * - `edge`: the top of the edge, facing up.
   * - `forearm`: the rear loop's interior on the strapped stage shield.
   * - `rim-negative-x` and `rim-positive-x`: lateral marks on the strapped stage
   *   shield.
   * - `slung`: the shield's rearmost point on its axis, `+Y` toward a wearer
   *   whose back the shield hangs on.
   */
  export type Affordance =
    | "grip"
    | "face"
    | "boss"
    | "edge"
    | "slung"
    | "forearm"
    | "rim-negative-x"
    | "rim-positive-x";

  /**
   * The free dimensions:
   *
   * - `diameter`: across the board, metres.
   * - `mass`: kilograms.
   *
   * And, metres, each with an authored value where the author is silent:
   *
   * - `boardThickness`: the board from face to back.
   * - `binding`: a bound edge's strip, thick outward and proud of either face.
   * - `bossRadius`, `bossWall`: the boss at its foot, and its shell.
   * - `bossHeight`: the boss before the board; `bossRadius` when absent.
   * - `gripDiameter`, `gripLength`: the grip bar; behind a hole 2.4 of
   *   `bossRadius` long when absent, and on a strapped shield clear between its
   *   posts.
   *
   * Of a shield held at its centre only:
   *
   * - `holeRadius`: the hand's hole; `bossRadius` less twice `bossWall` when
   *   absent.
   *
   * A strapped shield only:
   *
   * - `gripOffset`: the grip from the middle toward `+X`; 0.225 of `diameter`
   *   when absent.
   * - `gripRoom`: the fingers' room between grip and back.
   * - `strapOffset`: the forearm's loop from the middle toward `-X`; 0.19 of
   *   `diameter` when absent.
   * - `strapSpan`: the loop's opening along Y; 0.19 of `diameter` when absent.
   * - `armRoom`: the loop's opening behind the back.
   * - `strapWidth`, `strapThickness`: the strap itself.
   */
  export type Dimension =
    | "diameter"
    | "mass"
    | "boardThickness"
    | "binding"
    | "bossRadius"
    | "bossHeight"
    | "bossWall"
    | "holeRadius"
    | "gripDiameter"
    | "gripLength"
    | "gripOffset"
    | "gripRoom"
    | "strapOffset"
    | "strapSpan"
    | "strapWidth"
    | "strapThickness"
    | "armRoom";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHIELD_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /**
     * The Wallace Collection's bucklers A315 and A316, or one of the author's
     * own diameter and mass.
     */
    buckler: "a315" | "a316" | "specimen";

    /** None: a round shield has no read models. */
    round: never;

    /** None: a strapped shield has no read models. */
    strapped: never;
  }

  /**
   * The read bucklers, a buckler's only: `a315` and `a316`, the Wallace
   * Collection's A315 and A316; `specimen` is one whose author states its
   * diameter and mass.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: A315, about 17.5 in and 3 lb 7
   * oz, and A316, 20.75 in and 3 lb 13 oz (K. Reeves, A Survey of Bucklers at
   * the Wallace Collection,
   * https://nachtanz.org/kjr/a-survey-of-bucklers-wallace-museum.html); a round
   * shield has none.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        Exclude<IKindModels[K], "specimen">,
        Readonly<Partial<Record<Dimension, number>>>
      >
    >;
  }> = SHIELD_MODELS;

  /** What a bound edge measures on any kind where its author says nothing. */
  export const BINDING: Readonly<Partial<Record<Dimension, number>>> =
    SHIELD_BINDING;

  /**
   * What each kind measures where its author says nothing, with the edge it has
   * then: only a round shield's is bound.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    buckler: SHIELD_REFERENCE.buckler,
    round: { ...SHIELD_REFERENCE.round, ...BINDING },
    strapped: SHIELD_REFERENCE.strapped,
  };

  /**
   * The parameters: the kind, a buckler's model, and any free dimension fixed
   * to a value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which shield. */
    kind: K;

    /**
     * Which of the read bucklers; picked from the seed when absent. A round
     * shield has none.
     */
    model?: IKindModels[K];

    /**
     * How the edge ends; a round shield's is `bound` when absent, the others'
     * `plain`.
     */
    edge?: Edge;

    /** What differs from the kind's build in `FORMS`. */
    form?: Readonly<Partial<IForm>>;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The band of each free dimension a model leaves, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SHIELD_BANDS;

  /** What has a colour of its own. */
  export type Colored = "boss" | "grip" | "binding" | "straps";

  /** The authored colours of what stands on a shield's board whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SHIELD_COLORS;
}
