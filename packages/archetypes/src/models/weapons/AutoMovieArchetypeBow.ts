import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { BOW_BANDS } from "../../internal/archery-geometry/BOW_BANDS";
import { BOW_COLORS } from "../../internal/archery-geometry/BOW_COLORS";
import { createBowArchetype } from "../../internal/archery-geometry/createBowArchetype";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BOW_BRACES } from "../../internal/stage-prop-geometry/BOW_BRACES";
import { BOW_CROSSBOW } from "../../internal/stage-prop-geometry/BOW_CROSSBOW";
import { BOW_DRAW_LENGTH } from "../../internal/stage-prop-geometry/BOW_DRAW_LENGTH";
import { BOW_MODELS } from "../../internal/stage-prop-geometry/BOW_MODELS";
import { BOW_UNITS } from "../../internal/stage-prop-geometry/BOW_UNITS";
import { BOW_WEIGHTS } from "../../internal/stage-prop-geometry/BOW_WEIGHTS";
import { AutoMovieArchetypeStageHandBowProp } from "./AutoMovieArchetypeStageHandBowProp";
import { AutoMovieArchetypeStageStockBowProp } from "./AutoMovieArchetypeStageStockBowProp";
import { HAND_BOW_BUILD } from "../../internal/archery-geometry/HAND_BOW_BUILD";

/**
 * A bow that is braced, drawn and loosed: a longbow, a recurve, a horse bow or a
 * crossbow. Its limbs bend and its string follows the hand or the crank.
 */
export namespace AutoMovieArchetypeBow {
  /**
   * A bow an archer braces, draws and looses: a longbow, an Olympic recurve or
   * a Korean horse bow; or a crossbow on its stock.
   *
   * It stands braced on its lower tip with its back toward `-Z`, the way an
   * arrow flies, and its string toward `+Z`, the archer's side. Each limb runs
   * in a curve from the grip or the riser's end to its nock, hinged at its root and
   * bent further as the string is drawn, and the string's two halves run from the limb tips to the nocking point,
   * each a span laid again at every pose. `grip` is the bow's centre, taken
   * from `+Z` in one hand with the stave along `+X`. `string` is the nocking
   * point drawn back along `+Z`, from brace to the kind's draw length from the
   * grip; `upperLimb` and `lowerLimb` follow it, each turned so its tip stays
   * the string's half length from the nocking point, so naming a limb in a
   * state is reported with `string` as its leader. `nock` rides the string,
   * where an arrow's nock sits and the drawing hand takes it; `rest` is the
   * stave's side at the grip, the `nockHeight` below the nocking point
   * (Easton for a recurve, supplied for the others), where the arrow's shaft lies. Its draw force at its stated draw
   * length is a dimension. A longbow's limbs and grip are wood, the approximations' wych
   * elm; it stands on its wooden lower tip, so its body's friction is wood's on
   * concrete. A horse bow is braced its read brace height clear of its grip, a
   * recurve its maker's; their grips are the power grip band applied, and their
   * bow lengths are taken as their lengths nock to nock, a choice the string's
   * place reads; no maker read names their material, so they declare no surface
   * and carry no friction. A crossbow, Payne-Gallwey's sporting crossbow with
   * its cranequin (`CROSSBOW`), lies on its stock along `+Z` from the butt at
   * the origin, its bolt flying `+Z` along the stock's groove: its `string`
   * slides back toward the butt, following its `crank` by the cranequin's
   * thirty turns for the string's travel, so naming the string in a state is
   * reported with `crank` as its leader; its bow's halves follow the string as a
   * bow's limbs do; `grip` and `foreEnd` mark separate hand contacts, `rail`
   * gives the presentation line, `rest` marks the groove, `butt` the stock's
   * end against the shoulder, `trigger` the trigger under the stock and
   * `stirrup` the iron ahead of the fore-end a foot holds down while spanning.
   *
   * @param params The kind, the model and a horse bow's draw weight, and any
   *   dimension the author fixes.
   * @param seed The seed that picks the model and the draw weight left free and
   *   draws dimensions left free inside a measured band.
   * @returns The display model declaration and its joint and contact references.
   */
  export function create(
    params: AutoMovieArchetypeBow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBow.Affordance,
    AutoMovieArchetypeBow.Dimension
  > {
    return createBowArchetype(params, seed);
  }

  /* The bow's companion types, constants, bands and rules. */
  /** The canonical factories for saved kinds, read after the catalogue loads. */
  export const PRODUCERS = {
    get longbow(): (
      params: AutoMovieArchetypeStageHandBowProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageHandBowProp.Affordance,
      AutoMovieArchetypeStageHandBowProp.Dimension
    > {
      return AutoMovieArchetypeStageHandBowProp.create;
    },
    get recurve(): (
      params: AutoMovieArchetypeStageHandBowProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageHandBowProp.Affordance,
      AutoMovieArchetypeStageHandBowProp.Dimension
    > {
      return AutoMovieArchetypeStageHandBowProp.create;
    },
    get horseBow(): (
      params: AutoMovieArchetypeStageHandBowProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageHandBowProp.Affordance,
      AutoMovieArchetypeStageHandBowProp.Dimension
    > {
      return AutoMovieArchetypeStageHandBowProp.create;
    },
    get crossbow(): (
      params: AutoMovieArchetypeStageStockBowProp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageStockBowProp.Affordance,
      AutoMovieArchetypeStageStockBowProp.Dimension
    > {
      return AutoMovieArchetypeStageStockBowProp.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /**
   * The kinds:
   *
   * - `longbow`: a longbow, after the Mary Rose bow X1-3's approximations.
   * - `recurve`: an Olympic recurve, after Hoyt's Grand Prix bows.
   * - `horseBow`: a Korean traditional horse bow.
   * - `crossbow`: a crossbow with a stock, a stirrup and a cranequin
   *   (`AutoMovieArchetypeStageStockBowProp`).
   *
   * The hand bows are built by `AutoMovieArchetypeStageHandBowProp`.
   */
  export type Kind = "longbow" | "recurve" | "horseBow" | "crossbow";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    longbow: true,
    recurve: true,
    horseBow: true,
    crossbow: true,
  });

  /**
   * Each hand bow's build where its author gives none.
   *
   * A longbow's `brace` is one twelfth of its length, the brace rule (Glasgow
   * Archers, Brace Height,
   * https://glasgowarchers1948.co.uk/2024/08/23/brace-height/), which gives
   * Ford's "six inches or so for a man's bow" on a six-foot bow (Theory and
   * Practice of Archery,
   * https://gutenberg.org/cache/epub/41643/pg41643-images.html). The `string`
   * is half as thick as the Mary Rose arrow nocks' median 3 mm width.
   */
  export const HAND_BOWS: Readonly<
    Record<Exclude<Kind, "crossbow">, Readonly<IHandBow>>
  > = HAND_BOW_BUILD;

  /**
   * The draw length each kind's draw force is stated at, metres, from the grip
   * to the drawn nock: the longbow approximations' read 30 in, the recurve
   * maker's 28 in rating draw, the horse bows' read 31 in.
   */
  export const DRAW_LENGTH: Readonly<
    Record<Exclude<Kind, "crossbow">, number>
  > = BOW_DRAW_LENGTH;

  /**
   * The affordance ids:
   *
   * - `grip`: the bow's centre, taken from `+Z` with the stave along `+X`; a
   *   crossbow's stock contact beside the trigger.
   * - `string`: the nocking point, drawn back along `+Z` from brace to the
   *   kind's draw length.
   * - `nock`: the nocking point, facing `+Z`, where an arrow's nock sits and
   *   the drawing hand takes the string; it rides `string`.
   * - `rest`: the stave's `-X` side at the grip, square to the string
   *   `nockHeight` below the nocking point, where the arrow's shaft lies.
   * - `upperLimb`, `lowerLimb`: each limb's turn about the grip, following
   *   `string`; a crossbow's bow halves, toward `+X` and `-X`, turning about
   *   its centre.
   * - `foreEnd`, `rail`: a crossbow's supporting hand contact and fixed
   *   forward-facing presentation mark.
   * - `butt`, `trigger`, `stirrup`, `crank`: a crossbow's stock end, its
   *   trigger under the stock, the tread of the stirrup ahead of its fore-end,
   *   which faces back along `-Z` against the foot through the ring, and the
   *   cranequin's crank, which draws the string and turns about an upright axle.
   */
  export type Affordance =
    | "grip"
    | "string"
    | "nock"
    | "rest"
    | "upperLimb"
    | "lowerLimb"
    | "foreEnd"
    | "rail"
    | "butt"
    | "trigger"
    | "stirrup"
    | "crank";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: nock to nock along the string.
   * - `depth`: the stave's depth at its centre, back to belly, the grip's span.
   * - `brace`: a horse bow's and a recurve's brace height, belly to string; a
   *   longbow's follows its length by its build in `HAND_BOWS` unless it is given.
   * - `draw`: the force holding the string drawn the kind's `DRAW_LENGTH`,
   *   newtons. A record that shapes no part.
   * - `riserLength`: the rigid middle of a bow that has a riser.
   * - `triggerTravel`: displacement of the moving stage trigger.
   * - `nockHeight`: a hand-drawn bow's nocking point above square to its rest.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "depth"
    | "brace"
    | "draw"
    | "riserLength"
    | "triggerTravel"
    | "nockHeight"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `riser`, `limbs`: a hand bow's riser with its grip, and its limbs.
   * - `stock`, `steel`: a crossbow's stock, and its bow with the ironwork.
   * - `nock`: the string's nocking point.
   * - `string`: the string.
   */
  export type Colored =
    | "riser"
    | "limbs"
    | "stock"
    | "steel"
    | "nock"
    | "string";

  /** The authored colors of a bow whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BOW_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BOW_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The longbow approximations S1, S2 and S3. */
    longbow: "s1" | "s2" | "s3";

    /** Hoyt's 68 and 70 in recurves on a 25 in Grand Prix riser. */
    recurve: "hoyt68" | "hoyt70";

    /** The Freddie Warrior and Zenith horse bows. */
    horseBow: "warrior" | "zenith";

    /** None: the crossbow has no read models. */
    crossbow: never;
  }

  /**
   * The read models: the longbow approximations S1, S2 and S3, Hoyt's 68 and 70
   * in recurves on a 25 in Grand Prix riser, and the Freddie Warrior and Zenith
   * horse bows.
   */
  export type Model = IKindModels[Kind];

  /** A horse bow's draw weights, its maker's 15 to 60 lb in 5 lb steps. */
  export type Weight =
    | "lb15"
    | "lb20"
    | "lb25"
    | "lb30"
    | "lb35"
    | "lb40"
    | "lb45"
    | "lb50"
    | "lb55"
    | "lb60";

  /**
   * Each kind's models whole: the longbow approximations'
   * mass and draw at 30 in (Aston and Spencer, pp. 25-26, 29), the recurves'
   * bow lengths (Hoyt, p. 5) and the horse bows' length and mass (Bogentandler,
   * the makers' figures); a bow length is taken as nock to nock.
   */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = BOW_MODELS;

  /**
   * A recurve model's brace band, the maker's for its length on a 25 in Grand
   * Prix riser (Hoyt, p. 15).
   */
  export const BRACES: Readonly<
    Partial<
      Record<
        Model,
        Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
      >
    >
  > = BOW_BRACES;

  /**
   * A horse bow's draw weights as forces at 31 in, both makers' pages: "15 to
   * 60 lbs in 5 lb steps"; a longbow's draw is its model's.
   */
  export const WEIGHTS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Weight, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = BOW_WEIGHTS;

  /**
   * The parameters: the kind, the model and a horse bow's draw weight, and any
   * free dimension fixed to a value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K> &
      (K extends "crossbow" ? ICrossbowSpanning : IUnspanned);
  }[Kind];

  /** How a crossbow is spanned: by cranequin crank or directly by hand with a foot in the stirrup. */
  export type Spanning = "cranequin" | "stirrup";

  /** What a crossbow states beside its measures. */
  export interface ICrossbowSpanning {
    /**
     * How the crossbow is spanned: `"cranequin"` couples `string` to `crank`;
     * `"stirrup"` omits `crank` so the hand draws `string` directly while a foot
     * holds `stirrup`.
     */
    spanning: Spanning;

    /** Places along the stock and spanning gear; `CROSSBOW` where absent. */
    build?: Partial<ICrossbow>;
  }

  /** A bow drawn by hand alone. */
  export interface IUnspanned {
    /** Never present: only a crossbow is spanned. */
    spanning?: never;

    /** Measures beside the dimensions; those of the kind where absent. */
    build?: Partial<IHandBow>;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    readonly location?: IAutoMovieCompilerLocation;
    /** Which bow. */
    kind: K;

    /**
     * `published` takes a read bow, `specimen` the author's own sizes, each of
     * which it then requires; `published` when absent.
     */
    sizes?: "published" | "specimen";

    /** Which of the kind's read models; picked from the seed when absent. */
    model?: IKindModels[K];

    /**
     * A horse bow's draw weight; picked from the seed when absent. Other bows
     * have none.
     */
    weight?: Weight;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `bow` when absent. */
    id?: string;
  }

  /**
   * The band of each free dimension a kind's model and draw weight leave, by
   * kind; a recurve's brace is its model's (`BRACES`).
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BOW_BANDS;

  /**
   * The crossbow's places along its stock and its spanning gear, metres,
   * degrees and ratios.
   *
   * The cranequin lies on the stock with its axle upright, and the stirrup
   * stands ahead of the fore-end at the stock's top. A crossbow has no `draw`.
   */
  export const CROSSBOW: Readonly<ICrossbow> = BOW_CROSSBOW;

  /** The crossbow's stock places and spanning gear, the shape of `CROSSBOW`. */
  export interface ICrossbow {
    /** The stock's extreme length, metres. */
    stock: number;

    /** The stock's depth at the fore-end, metres. */
    fore: number;

    /** The nut's centre from the fore-end, metres. */
    nut: number;

    /** The string at rest ahead of the nut's centre, metres. */
    rest: number;

    /** The string's travel along the stock to the lock's catch, metres. */
    travel: number;

    /** The cranequin handle's full turns to span the string. */
    turns: number;

    /** The cranequin handle's length, metres. */
    handle: number;

    /** The cranequin's pin behind the catch, metres. */
    axle: number;

    /** The trigger handle's length, metres. */
    trigger: number;

    /** The trigger handle's diameter, metres. */
    triggerDiameter: number;

    /** The share of the trigger's travel after which the nut lets the string go. */
    release: number;

    /** The string's radius, metres. */
    string: number;

    /** The stirrup tread's width along the foot, metres. */
    stirrup: number;

    /** The stirrup's clear opening across the foot, metres. */
    stirrupWidth: number;

    /** The stirrup's clear opening from the fore-end to the tread, metres. */
    stirrupReach: number;

    /** The bow's thickness at its centre, metres. */
    thickness: number;

    /** Radius of the cranequin's gear case on the stock, metres. */
    caseRadius: number;

    /** Height of the cranequin's gear case, metres. */
    caseHeight: number;

    /** Length of the grip on the end of the cranequin's handle, metres. */
    crankGrip: number;

    /** Radius of that grip, metres. */
    crankGripRadius: number;
  }

  /** What a hand bow is built of, and its measures beside its dimensions. */
  export interface IHandBow {
    /** What the model is called. */
    name: string;

    /**
     * The brace height as a share of the bow's length, where `brace` is not
     * given; `null` on a bow whose `brace` is measured.
     */
    brace: number | null;

    /**
     * Thickness of a rigid riser, a multiple of the bow's depth, the limbs hinged
     * at the ends of its `riserLength`; `null` on a stave that bends through the
     * hand.
     */
    riser: number | null;

    /** What the limbs and the grip show and rest on the ground with, if known. */
    surface: AutoMovieModelMaterial | null;

    /** Distance from the grip to the fully drawn nock, metres. */
    drawLength: number;

    /** The string's radius, metres. */
    string: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
