import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { ROUND_DRESSES } from "../../internal/detail-forms/ROUND_DRESSES";
import { edgedForm } from "../../internal/detail-forms/edgedForm";
import { turnedForm } from "../../internal/detail-forms/turnedForm";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../primitives/shapes/AutoMovieArchetypeTurned";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { SHIELD_COLORS } from "../../internal/stage-prop-geometry/SHIELD_COLORS";
import { SHIELD_FORMS } from "../../internal/stage-prop-geometry/SHIELD_FORMS";
import { SHIELD_MODELS } from "../../internal/stage-prop-geometry/SHIELD_MODELS";
import { SHIELD_REFERENCE } from "../../internal/stage-prop-geometry/SHIELD_REFERENCE";
import { SHIELD_UNITS } from "../../internal/stage-prop-geometry/SHIELD_UNITS";
import { createShieldArchetype } from "../../internal/stage-prop-geometry/createShieldArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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
   * And, metres, each with an estimated value where the author is silent:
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
    buckler: keyof typeof SHIELD_MODELS.buckler | "specimen";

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
    SHIELD_REFERENCE.bound;

  /**
   * What each kind measures where its author says nothing, with the edge it has
   * then: only a round shield's is bound.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    buckler: SHIELD_REFERENCE.buckler,
    round: { ...SHIELD_REFERENCE.round, ...BINDING, diameter: 0.82, mass: 4.2 },
    strapped: { ...SHIELD_REFERENCE.strapped, diameter: 0.82, mass: 0.45 },
  };

  /**
   * The parameters: the kind, a buckler's model, and any free dimension fixed
   * to a value inside its band.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & {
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

    /** What differs from {@link COLORS} and from the board's in `FORMS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "board" | "boss" | "grip" | "binding" | "straps";

  /** The authored colours of what stands on a shield's board whose author states none. */
  export const COLORS: Readonly<Record<Exclude<Colored, "board">, string>> =
    SHIELD_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a stage shield prop. */
  export interface IPartParams {
    /** Shield kind; defaults to `"round"`. */
    readonly kind?: Kind;

    /** Edge finish (`"bound"` or `"plain"`); defaults to `"bound"`. */
    readonly edge?: Edge;

    /** Shield diameter in metres; defaults to `0.75` (`0.33` for buckler). */
    readonly diameter?: PartMeasure;

    /** Board thickness in metres; defaults to `0.015`. */
    readonly thickness?: PartMeasure;

    /** Measured mass in kilograms; defaults to `4.2`. */
    readonly kg?: PartMeasure;

    /** Structural material; defaults to `"wood"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
  }

  /** Declare a pure reusable shield assembly exposing `grip`, `face`, `boss`, `edge`, `slung` and optional `forearm`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "round";
    const diameter: PartMeasure = params.diameter ?? (kind === "buckler" ? 0.33 : 0.75);
    const radius: PartMeasure = scaled(0.5, diameter);
    const thickness: PartMeasure = params.thickness ?? 0.015;
    const halfThick: PartMeasure = scaled(0.5, thickness);
    const material: string = params.material ?? "wood";
    const totalMass: PartMeasure = params.kg ?? (kind === "buckler" ? 1.6 : kind === "strapped" ? 0.45 : 4.2);

    // The board's tube runs along its local Y. Its front faces the shield's +Z.
    const shield = AutoMovieArchetypePart.frame({
      base: partPort([0, 0, 0], "base"),
      board: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    });
    const boardTurned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: scaled(-0.5, thickness), radius },
        { y: halfThick, radius },
      ],
      matter: {
        material,
        weight: params.weight ?? { type: "measured", kg: scaled(0.92, totalMass) },
      },
      drawing:
        params.edge === "plain"
          ? turnedForm([
              [0, 0],
              [0.85, 0],
              [0.96, 0.1],
              [1, 0.31],
              [1, 0.69],
              [0.96, 0.9],
              [0.85, 1],
              [0, 1],
            ])
          : ROUND_DRESSES.rimmedDisc,
    });
    const board: IAutoMoviePartLeaf = {
      ...boardTurned,
      ports: {
        base: partPort([0, 0, 0], "base"),
        backCenter: partPort([0, scaled(-0.5, thickness), 0], "support", PART_FRAMES.Y_TO_NEG_Y),
      },
      sites: {
        face: { frame: partFrame([0, halfThick, 0]), surface: { type: "round", radius }, material },
        boss: { frame: partFrame([0, scaled(0.06, diameter), 0]), surface: { type: "round", radius: scaled(0.15, diameter) }, material: "steel" },
        edge: { frame: partFrame([0, 0, scaled(-1, radius)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "round", radius: halfThick }, material: params.edge === "plain" ? material : "leather" },
        slung: { frame: partFrame([0, scaled(-0.08, diameter), 0], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "point" } },
        "rim-positive-x": { frame: partFrame([radius, 0, 0], PART_FRAMES.Y_TO_POS_X), surface: { type: "point" } },
        "rim-negative-x": { frame: partFrame([scaled(-1, radius), 0, 0], PART_FRAMES.Y_TO_NEG_X), surface: { type: "point" } },
      },
    };

    const handleBlock = AutoMovieArchetypeBlock.part({
      width: 0.14,
      height: 0.025,
      depth: 0.025,
      matter: {
        material: "wood",
        weight:
          params.weight !== undefined
            ? { type: "density", kgPerM3: 700 }
            : { type: "measured", kg: scaled(0.08, totalMass) },
      },
      drawing: edgedForm("x", "shortest", 0.25, [
        [0, 0.1],
        [0.1, 0],
        [0.9, 0],
        [1, 0.1],
      ]),
    });
    const handle: IAutoMoviePartLeaf = {
      ...handleBlock,
      ports: { mount: partPort([0, 0, 0.0125], "base", PART_FRAMES.Y_TO_NEG_Z) },
      sites: {
        grip: { frame: partFrame([0, 0, -0.0125], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.14, depth: 0.025 } },
        ...(kind === "strapped"
          ? {
              forearm: { frame: partFrame([-0.14, 0, -0.02], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.08, depth: 0.1 } },
            }
          : {}),
      },
    };

    return AutoMovieArchetypePart.assemble({
      base: "shield",
      uses: { shield: AutoMovieArchetypePart.use(shield), board: AutoMovieArchetypePart.use(board), handle: AutoMovieArchetypePart.use(handle) },
      joins: {
        mountBoard: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("shield", "board"), AutoMovieArchetypePart.ref("board", "base")),
        mountHandle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("board", "backCenter"), AutoMovieArchetypePart.ref("handle", "mount")),
      },
      ports: { base: AutoMovieArchetypePart.ref("shield", "base") },
      sites: {
        face: AutoMovieArchetypePart.ref("board", "face"),
        boss: AutoMovieArchetypePart.ref("board", "boss"),
        edge: AutoMovieArchetypePart.ref("board", "edge"),
        slung: AutoMovieArchetypePart.ref("board", "slung"),
        "rim-positive-x": AutoMovieArchetypePart.ref("board", "rim-positive-x"),
        "rim-negative-x": AutoMovieArchetypePart.ref("board", "rim-negative-x"),
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        ...(kind === "strapped" ? { forearm: AutoMovieArchetypePart.ref("handle", "forearm") } : {}),
      },
    });
  }
}
