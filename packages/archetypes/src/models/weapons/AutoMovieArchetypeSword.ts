import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { SWORD_BANDS } from "../../internal/blade-geometry/SWORD_BANDS";
import { SWORD_MODELS } from "../../internal/blade-geometry/SWORD_MODELS";
import { declareSwordPart } from "../../internal/blade-parts/declareSwordPart";
import { CREATE_SWORD_SHAPES_KINDS } from "../../internal/stage-prop-geometry/CREATE_SWORD_SHAPES_KINDS";
import { CREATE_SWORD_SHAPES_NAMES } from "../../internal/stage-prop-geometry/CREATE_SWORD_SHAPES_NAMES";
import { CREATE_SWORD_SHAPES_SHAPES } from "../../internal/stage-prop-geometry/CREATE_SWORD_SHAPES_SHAPES";
import type { CreateSwordShapesKind } from "../../internal/stage-prop-geometry/CreateSwordShapesKind";
import type { ICreateSwordShapesShape } from "../../internal/stage-prop-geometry/ICreateSwordShapesShape";
import { SWORD_COLORS } from "../../internal/stage-prop-geometry/SWORD_COLORS";
import { SWORD_UNITS } from "../../internal/stage-prop-geometry/SWORD_UNITS";
import { createSwordArchetype } from "../../internal/stage-prop-geometry/createSwordArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a blade that is held by its hilt, from a longsword to a knife. */
export namespace AutoMovieArchetypeSword {
  /**
   * A blade held by its hilt: a longsword, an arming sword, a sabre, a katana,
   * a rapier, a dagger or a knife.
   *
   * The weapon stands along `+Y` with its point up and the blade's shoulder,
   * where the guard sits, at the origin; the hilt hangs below. The true edge
   * faces `+Z` and the flats face `+X` and `-X`. A sabre's and a katana's blade
   * curves back toward `-Z`, so the edge is the outside of the curve, and
   * `bladeLength` is the straight line from the shoulder to the point. The
   * blade is one part, `blade`, ground from its thickest line to its edge or
   * edges and narrowing to a point, with a hollow along its flats where the author
   * states a `fuller`. The hilt is the parts `guard`, `grip` and
   * `pommel`, and on a sabre `bow` and `bowEnd` before the knuckles.
   *
   * Mass and balance are cited: the centre of mass lies at the drawn `balance`
   * above the guard. `properties` gives the centre and the inertia, and `moment`
   * the inertia about the grip that a cut works against.
   *
   * @param params The kind, the model where the kind has read models, and any
   *   dimension the author fixes.
   * @param seed The seed that picks the model left free and draws every
   *   dimension left free inside its band. Without a seed, a model or dimension
   *   left free is reported.
   * @returns The admitted model or independent authored input findings.

   */
  export function create(
    params: AutoMovieArchetypeSword.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSword.Affordance,
    AutoMovieArchetypeSword.Dimension
  > {
    return createSwordArchetype(params, seed);
  }

  /**
   * The kind of blade: `longsword`, `armingSword`, `sabre`, `katana`, `rapier`,
   * `dagger` or `knife`, a fighting knife.
   */
  export type Kind = CreateSwordShapesKind;
  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = CREATE_SWORD_SHAPES_KINDS;
  /** Each kind's readable name, such as `arming sword`. */
  export const NAMES: Readonly<Record<Kind, string>> = CREATE_SWORD_SHAPES_NAMES;
  /**
   * What a kind of blade is beyond its drawn dimensions: its hands, edges,
   * curve, section, fuller, point, guard, bow, grip, pommel and hilt mass split.
   */
  export type IShape = ICreateSwordShapesShape;
  /**
   * Authored shape of each kind, which `build` changes in part; the hands and
   * edges define the kinds.
   */
  export const SHAPES: Readonly<Record<Kind, IShape>> = CREATE_SWORD_SHAPES_SHAPES;

  /**
   * The affordance ids:
   *
   * - `grip`: the hand or hands on the grip, taken from the `-Z` side, the
   *   frame's `+X` toward the blade; its `length` is the grip between guard and
   *   pommel, so a site along it places one hand under the guard and the other
   *   at the pommel.
   * - `reverseGrip`: the same grip held point down, the frame's `+X` toward the
   *   pommel; a dagger and a knife.
   * - `edge`: the true edge, a `ledge` at the blade's middle facing `+Z`, the way
   *   it cuts, its `length` the blade's.
   * - `falseEdge`: the back edge of a double-edged blade, facing `-Z`.
   * - `flat`: the blade's `+X` flat, which takes a parry or lies against a
   *   target; its width runs along the blade.
   * - `tip`: the point, its `+Y` along the blade, the way a thrust goes.
   */
  export type Affordance =
    | "grip"
    | "reverseGrip"
    | "edge"
    | "falseEdge"
    | "flat"
    | "tip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `bladeLength`: from the guard to the point, in a straight line.
   * - `bladeWidth`: the blade's width at the guard.
   * - `hiltLength`: from the guard's blade side to the pommel's end.
   * - `balance`: the point of balance above the guard.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "bladeLength"
    | "bladeWidth"
    | "hiltLength"
    | "balance"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade.
   * - `guard`: the guard and its bow.
   * - `grip`: the grip.
   * - `pommel`: the pommel.
   */
  export type Colored =
    | "blade"
    | "guard"
    | "grip"
    | "pommel";

  /** The authored colors of each kind whose author states none. */
  export const COLORS: Readonly<
    Record<Kind, Readonly<Record<Colored, string>>>
  > = SWORD_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SWORD_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Albion's Crecy and Regent longswords. */
    longsword: keyof typeof SWORD_MODELS.longsword;

    /** Albion's Knight and Poitiers arming swords. */
    armingSword: keyof typeof SWORD_MODELS.armingSword;

    /** The 1796 sabre's officer's and trooper's patterns. */
    sabre: keyof typeof SWORD_MODELS.sabre;

    /** None: a katana has no read models. */
    katana: never;

    /** None: a rapier has no read models. */
    rapier: never;

    /** None: a dagger has no read models. */
    dagger: never;

    /** None: a knife has no read models. */
    knife: never;
  }

  /**
   * The read models: Albion's Crecy and Regent longswords and Knight and
   * Poitiers arming swords, and the 1796 sabre's officer's and trooper's
   * patterns.
   */
  export type Model = IKindModels[Kind];

  /**
   * The parameters: the kind, the model, and any free dimension the author
   * states.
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

    /** Which blade. */
    kind: K;

    /**
     * Which of the kind's read models, or a `specimen`, another sword of the
     * kind whose sizes the author states; picked from the seed when absent. A
     * katana, a rapier, a dagger and a knife have no read models and are always
     * their author's.
     */
    model?: IKindModels[K] | ([IKindModels[K]] extends [never] ? never : "specimen");

    /** What this blade is made to, over its kind's row of {@link SHAPES}. */
    build?: Partial<IShape>;

    /** What differs from the kind's row of {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** Each kind's read models whole. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>
      >
    >;
  }> = SWORD_MODELS;

  /** The band of each free dimension a model leaves, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SWORD_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    longsword: {},
    armingSword: {},
    sabre: {
      bladeLength: 0.835,
      bladeWidth: 0.036,
      hiltLength: 0.135,
      balance: 0.14,
    },
    katana: {
      bladeLength: 0.72,
      bladeWidth: 0.031,
      hiltLength: 0.265,
      balance: 0.12,
      mass: 1.05,
    },
    rapier: {
      bladeLength: 1.04,
      bladeWidth: 0.025,
      hiltLength: 0.16,
      balance: 0.1,
      mass: 1,
    },
    dagger: {
      bladeLength: 0.33,
      bladeWidth: 0.022,
      hiltLength: 0.145,
      balance: 0.015,
      mass: 0.35,
    },
    knife: {
      bladeLength: 0.178,
      bladeWidth: 0.031,
      hiltLength: 0.1236,
      balance: 0.01,
      mass: 0.32,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** One kind's sword as a part, with only the models that this kind reads. */
  export interface IKindPartParams<K extends Kind>
    extends Readonly<
      Partial<Record<"bladeLength" | "bladeWidth" | "hiltLength", PartMeasure>>
    > {
    /**
     * The read sword that gives the sizes its author leaves out: the first of its kind in
     * {@link MODELS} when absent. A kind without read models has those of {@link REFERENCE}.
     */
    readonly model?: IKindModels[K];

    /**
     * Its whole mass, kilograms. Absent, an unchanged model has its own mass and any other
     * sword weighs by its matter.
     */
    readonly kg?: number;

    /** The blade's own mass, kilograms, which leaves the rest of `kg` to the hilt. */
    readonly bladeKg?: PartMeasure;

    /** What this sword is made to, over its kind's row of {@link SHAPES}. */
    readonly build?: Readonly<Partial<IShape>>;

    /**
     * Another blade. Its port `base` comes to the shoulder, `+Y` toward the point and `+Z` to
     * the true edge, and it has the sites of the blade that it replaces.
     */
    readonly blade?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Another hilt, guard and pommel with it. Its port `base` comes to the shoulder, `+Y`
     * toward the pommel, and it has the grips of the hilt that it replaces.
     */
    readonly hilt?: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** The kind of blade, its read sword and what differs from it; an arming sword when absent. */
  export type IPartParams =
    | ({ readonly kind?: "armingSword" } & IKindPartParams<"armingSword">)
    | { [K in Kind]: { readonly kind: K } & IKindPartParams<K> }[Kind];

  /**
   * Declare a sword, a dagger or a knife up `+Y`, the blade's shoulder at the origin and the
   * hilt below it, with every place of {@link Affordance} that its kind has.
   *
   * Its centre of mass follows from its matter and masses, and `bladeKg` moves it along the
   * blade.
   *
   * @param params What differs from the read sword.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSwordPart(params, REFERENCE);
  }
}
