import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { ROUND_DRESSES } from "../../internal/detail-forms/ROUND_DRESSES";
import { carvedForm } from "../../internal/detail-forms/carvedForm";
import { easedForm } from "../../internal/detail-forms/easedForm";
import { edgedForm } from "../../internal/detail-forms/edgedForm";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { caughtUntil } from "../../internal/rig-ties/caughtUntil";
import { pushedBy } from "../../internal/rig-ties/pushedBy";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";

import { BOW_BANDS } from "../../internal/archery-geometry/BOW_BANDS";
import { BOW_COLORS } from "../../internal/archery-geometry/BOW_COLORS";
import { HAND_BOW_BUILD } from "../../internal/archery-geometry/HAND_BOW_BUILD";
import { createBowArchetype } from "../../internal/archery-geometry/createBowArchetype";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BOW_BRACES } from "../../internal/stage-prop-geometry/BOW_BRACES";
import { BOW_CROSSBOW } from "../../internal/stage-prop-geometry/BOW_CROSSBOW";
import { BOW_DRAW_LENGTH } from "../../internal/stage-prop-geometry/BOW_DRAW_LENGTH";
import { BOW_MODELS } from "../../internal/stage-prop-geometry/BOW_MODELS";
import { BOW_UNITS } from "../../internal/stage-prop-geometry/BOW_UNITS";
import { BOW_WEIGHTS } from "../../internal/stage-prop-geometry/BOW_WEIGHTS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/**
 * Declares a bow that is braced, drawn and loosed, also as a stage prop: a bow
 * drawn by hand, which is a longbow, a recurve or a horse bow, or a crossbow on
 * its stock, spanned by a crank or by hand with a foot in its stirrup. Its limbs
 * bend and its string follows the hand or the crank.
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

  /**
   * The kinds:
   *
   * - `longbow`: a longbow, after the Mary Rose bow X1-3's approximations.
   * - `recurve`: an Olympic recurve, after Hoyt's Grand Prix bows.
   * - `horseBow`: a Korean traditional horse bow.
   * - `crossbow`: a crossbow with a stock, a stirrup and, by its `spanning`, a
   *   cranequin.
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
    longbow: keyof typeof BOW_MODELS.longbow;

    /** Hoyt's 68 and 70 in recurves on a 25 in Grand Prix riser. */
    recurve: keyof typeof BOW_MODELS.recurve;

    /** The Freddie Warrior and Zenith horse bows. */
    horseBow: keyof typeof BOW_MODELS.horseBow;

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
  export type Weight = keyof typeof BOW_WEIGHTS.horseBow;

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
  export type IParams = AutoMovieArchetypeDetail.IOptions & {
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

  /** Reference measurements for each kind, in metres, kilograms and newtons. */
  export const REFERENCE = {
    longbow: { nockHeight: 0.012 },
    recurve: { depth: 0.03, mass: 1.8, draw: 160 },
    horseBow: { depth: 0.025, nockHeight: 0.012, riserLength: 0.25 },
    crossbow: { triggerTravel: 0.01, spanning: "cranequin" },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a hand bow or crossbow stage prop. */
  export interface IPartParams {
    /** Bow kind; defaults to `"longbow"`. */
    readonly kind?: Kind;

    /** Crossbow spanning mechanism; defaults to `"cranequin"`. */
    readonly spanning?: "cranequin" | "stirrup";

    /** Overall bow or stock length in metres; defaults to `1.8`. */
    readonly length?: PartMeasure;

    /** String draw travel in metres; defaults to `0.55`. */
    readonly drawTravel?: PartMeasure;

    /** Upward travel of the crossbow's trigger face, in metres. */
    readonly triggerTravel?: PartMeasure;

    /** Coupled limb bend angle in degrees; defaults to `28`. */
    readonly limbFlex?: PartMeasure;

    /** Measured mass in kilograms when `partWeight` is omitted; defaults to `0.9`. */
    readonly kg?: PartMeasure;

    /** Structural material; defaults to `"wood"`. */
    readonly material?: string;

    /** Explicit weight rule for the riser or stock. */
    readonly partWeight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /**
   * Declare a stage bow. On a crossbow the string catches at full draw until the trigger
   * passes its release point. The cranequin can return while the string stays caught.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "longbow";
    const isCrossbow: boolean = kind === "crossbow";
    const hasCranequin: boolean = isCrossbow && (params.spanning ?? "cranequin") === "cranequin";
    const length: PartMeasure = params.length ?? (isCrossbow ? 0.85 : 1.8);
    const drawTravel: PartMeasure = params.drawTravel ?? (isCrossbow ? 0.28 : 0.55);
    const triggerTravel: PartMeasure = params.triggerTravel ?? REFERENCE.crossbow.triggerTravel;
    const limbFlex: PartMeasure = params.limbFlex ?? 28;
    const material: string = params.material ?? "wood";
    const totalMass: PartMeasure = params.kg ?? (isCrossbow ? 2.8 : 0.9);
    const useAllocated: boolean = params.totalKg !== undefined;
    const hasCustomRiserWeight: boolean = params.partWeight !== undefined;
    const riserFraction: number = !isCrossbow ? 0.4 : hasCranequin ? 0.45 : 0.55;
    const limbFraction: number = !isCrossbow ? 0.3 : hasCranequin ? 0.18 : 0.2;
    const triggerFraction: number = hasCranequin ? 0.04 : 0.05;
    const crankFraction: number = 0.15;
    const childWeight = (
      allocatedShare: number,
      massFraction: number,
      density: number,
    ): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> =>
      useAllocated
        ? { type: "allocated", share: allocatedShare }
        : hasCustomRiserWeight
          ? { type: "density", kgPerM3: density }
          : { type: "measured", kg: scaled(massFraction, totalMass) };
    const riserWeight =
      params.partWeight ??
      (useAllocated
        ? { type: "measured" as const, kg: totalMass }
        : { type: "measured" as const, kg: scaled(riserFraction, totalMass) });
    const halfLen: PartMeasure = scaled(0.5, length);
    const limbLen: PartMeasure = scaled(0.4, length);

    const riserBlock = AutoMovieArchetypeBlock.part({
      width: isCrossbow ? 0.05 : 0.035,
      height: isCrossbow ? 0.06 : scaled(0.2, length),
      depth: isCrossbow ? length : 0.035,
      matter: {
        material,
        weight: riserWeight,
      },
      drawing: isCrossbow
        ? edgedForm("z", "shortest", 0.18, [
            [0, 0.08],
            [0.06, 0],
            [0.94, 0],
            [1, 0.08],
          ])
        : ROUND_DRESSES.contouredGrip,
    });
    const riser: IAutoMoviePartLeaf = {
      ...riserBlock,
      ports: {
        base: partPort([0, 0, 0], "base"),
        stringTrack: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
        upperMount: partPort([0, scaled(0.1, length), 0], "support", PART_FRAMES.Y_TO_POS_X),
        lowerMount: partPort([0, scaled(-0.1, length), 0], "support", PART_FRAMES.Y_TO_NEG_X),
        ...(isCrossbow ? { triggerMount: partPort([0, -0.03, scaled(0.25, length)], "support") } : {}),
        crankMount: partPort([0.04, 0.02, scaled(0.2, length)], "support", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        grip: {
          frame: partFrame([0, 0, 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "rectangle", width: 0.035, depth: 0.12 },
          material,
        },
        rest: {
          frame: partFrame([0.02, 0.02, 0]),
          surface: { type: "rectangle", width: 0.02, depth: 0.06 },
          material,
        },
        ...(isCrossbow
          ? {
              foreEnd: {
                frame: partFrame([0, -0.03, scaled(0.3, length)], PART_FRAMES.Y_TO_NEG_Y),
                surface: { type: "rectangle", width: 0.05, depth: 0.16 },
                material,
              },
              butt: {
                frame: partFrame([0, 0, scaled(-0.5, length)], PART_FRAMES.Y_TO_NEG_Z),
                surface: { type: "rectangle", width: 0.05, depth: 0.1 },
                material,
              },
              rail: {
                frame: partFrame([0, 0.03, 0]),
                surface: { type: "rectangle", width: 0.03, depth: halfLen },
                material,
              },
              stirrup: {
                frame: partFrame([0, 0, halfLen], PART_FRAMES.Y_TO_POS_Z),
                surface: { type: "rectangle", width: 0.12, depth: 0.03 },
                material: "steel",
              },
            }
          : {}),
      },
    };

    const nockBlock = AutoMovieArchetypeBlock.part({
      width: 0.01,
      height: 0.01,
      depth: 0.01,
      matter: {
        material: "cord",
        weight: { type: "drawing" },
      },
    });
    const nockCarriage: IAutoMoviePartLeaf = {
      ...nockBlock,
      ports: { track: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_Z) },
      sites: {
        nock: {
          frame: partFrame([0, 0, 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "point" },
        },
      },
    };

    const limb = (nameSign: 1 | -1): IAutoMoviePartLeaf => {
      const block = AutoMovieArchetypeBlock.part({
        width: 0.03,
        height: limbLen,
        depth: 0.015,
        matter: {
          material,
          weight: childWeight(1, limbFraction, 700),
        },
        drawing:
          nameSign === 1
            ? carvedForm("y", [
                [0, 1, 1, 3],
                [0.5, 0.82, 0.85, 3],
                [0.92, 0.56, 0.65, 3],
                [1, 0.45, 0.55, 3],
              ])
            : carvedForm("y", [
                [0, 0.45, 0.55, 3],
                [0.08, 0.56, 0.65, 3],
                [0.5, 0.82, 0.85, 3],
                [1, 1, 1, 3],
              ]),
      });
      return {
        ...block,
        ports: {
          tip: partPort([0, scaled(scaled<never>(0.5, nameSign), limbLen), 0], "support"),
          root: partPort(
            [0, scaled(scaled<never>(-0.5, nameSign), limbLen), 0],
            "base",
            nameSign === 1 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
          ),
        },
        sites: {
          tip: {
            frame: partFrame([0, scaled(scaled<never>(0.5, nameSign), limbLen), 0]),
            surface: { type: "point" },
          },
        },
      };
    };

    const parts: Record<string, IAutoMoviePartLeaf | IAutoMoviePartUse> = {
      riser,
      string: nockCarriage,
      upperLimb: limb(1),
      lowerLimb: limb(-1),
    };
    const joins: Record<string, IAutoMoviePartAxis> = {
      string: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("riser", "stringTrack"), AutoMovieArchetypePart.ref("string", "track"), [0, drawTravel]),
      upperLimb: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("riser", "upperMount"), AutoMovieArchetypePart.ref("upperLimb", "root"), [0, limbFlex], {
        drive: "follower",
      }),
      lowerLimb: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("riser", "lowerMount"), AutoMovieArchetypePart.ref("lowerLimb", "root"), [0, limbFlex], {
        drive: "follower",
      }),
    };
    const controls: Record<string, { readonly joint: string }> = {
      string: { joint: "string" },
    };
    const sites: Record<string, IAutoMoviePartRef> = {
      grip: AutoMovieArchetypePart.ref("riser", "grip"),
      rest: AutoMovieArchetypePart.ref("riser", "rest"),
      nock: AutoMovieArchetypePart.ref("string", "nock"),
      upperLimb: AutoMovieArchetypePart.ref("upperLimb", "tip"),
      lowerLimb: AutoMovieArchetypePart.ref("lowerLimb", "tip"),
      ...(isCrossbow
        ? {
            foreEnd: AutoMovieArchetypePart.ref("riser", "foreEnd"),
            butt: AutoMovieArchetypePart.ref("riser", "butt"),
            rail: AutoMovieArchetypePart.ref("riser", "rail"),
            stirrup: AutoMovieArchetypePart.ref("riser", "stirrup"),
          }
        : {}),
      ...(hasCranequin ? { crankGrip: AutoMovieArchetypePart.ref("crankArm", "crankGrip") } : {}),
    };

    if (isCrossbow) {
      parts["triggerLeaf"] = {
        ...AutoMovieArchetypeBlock.part({
          width: 0.01,
          height: 0.03,
          depth: 0.012,
          matter: {
            material: "steel",
            weight: childWeight(0.2, triggerFraction, 7850),
          },
          drawing: easedForm(0.15),
        }),
        ports: { track: partPort([0, 0.015, 0], "base") },
        sites: {
          triggerFace: {
            frame: partFrame([0, -0.015, 0], PART_FRAMES.Y_TO_NEG_Y),
            surface: { type: "rectangle", width: 0.01, depth: 0.012 },
            material: "steel",
          },
        },
      };
      joins["trigger"] = AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("riser", "triggerMount"),
        AutoMovieArchetypePart.ref("triggerLeaf", "track"),
        [0, triggerTravel],
      );
      sites["triggerFace"] = AutoMovieArchetypePart.ref("triggerLeaf", "triggerFace");
      controls["trigger"] = { joint: "trigger" };

      if (hasCranequin) {
        parts["crankArm"] = {
          ...AutoMovieArchetypeBlock.part({
            width: 0.02,
            height: 0.12,
            depth: 0.02,
            matter: {
              material: "steel",
              weight: childWeight(0.3, crankFraction, 7850),
            },
            drawing: easedForm(0.15),
          }),
          ports: { pivot: partPort([0, -0.06, 0], "base", PART_FRAMES.Y_TO_POS_X) },
          sites: {
            crankGrip: {
              frame: partFrame([0, 0.06, 0]),
              surface: { type: "round", radius: 0.012 },
              material: "steel",
            },
          },
        };
        joins["crank"] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("riser", "crankMount"), AutoMovieArchetypePart.ref("crankArm", "pivot"), "endless");
        controls["crank"] = { joint: "crank" };
      }
    }

    const rig: NonNullable<IAutoMoviePartAssembly["rig"]> = {
      couplings: [
        ...(isCrossbow
          ? [caughtUntil<string>("string", "trigger", scaled(CROSSBOW.release, triggerTravel), [drawTravel])]
          : []),
        ...(hasCranequin
          ? [pushedBy<string>("string", "crank", drawTravel, scaled<string>(360, CROSSBOW.turns))]
          : []),
      ],
    };

    const bow = AutoMovieArchetypePart.assemble({
      base: "riser",
      uses: Object.fromEntries(
        Object.entries(parts).map(([name, part]) => [name, "type" in part ? AutoMovieArchetypePart.use(part) : part]),
      ),
      joins,
      ports: { base: AutoMovieArchetypePart.ref("riser", "base") },
      controls,
      sites,
      rig,
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
    const radius: number = kind === "crossbow" ? CROSSBOW.string : HAND_BOW_BUILD[kind].string;
    const strand = (limb: string) => ({
      from: { at: AutoMovieArchetypePart.ref(limb, "tip") },
      to: { at: AutoMovieArchetypePart.ref("string", "track") },
      tension: { leader: "string", follower: limb },
      material: "cord",
      radius,
    });
    return {
      ...bow,
      lines: { upperString: strand("upperLimb"), lowerString: strand("lowerLimb") },
      bends: (["upperLimb", "lowerLimb"] as const).map((part) => ({
        form: "free",
        part,
        bend: {
          id: `${part}Bend`,
          held: part === "upperLimb" ? "first" : "last",
          about: { x: -1, y: 0, z: 0 },
          turn: limbFlex,
          by: { coordinate: { of: "string" }, full: drawTravel },
          longest: scaled(0.125, limbLen),
          halvings: 3,
        },
      })),
    };
  }
}
