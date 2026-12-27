import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

import { LONG_GUN_BANDS } from "../../internal/firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_BUILD } from "../../internal/firearm-geometry/LONG_GUN_BUILD";
import { LONG_GUN_CALIBRES } from "../../internal/firearm-geometry/LONG_GUN_CALIBRES";
import { LONG_GUN_COLORS } from "../../internal/firearm-geometry/LONG_GUN_COLORS";
import { LONG_GUN_FORMS } from "../../internal/firearm-geometry/LONG_GUN_FORMS";
import { LONG_GUN_MODELS } from "../../internal/firearm-geometry/LONG_GUN_MODELS";
import type { ILongGunLockSizes } from "../../internal/stage-mechanisms/ILongGunLockSizes";
import { LONG_GUN_KINDS } from "../../internal/stage-mechanisms/LONG_GUN_KINDS";
import { LONG_GUN_LOCK_SIZES } from "../../internal/stage-mechanisms/LONG_GUN_LOCK_SIZES";
import { LONG_GUN_NAMES } from "../../internal/stage-mechanisms/LONG_GUN_NAMES";
import { LONG_GUN_UNITS } from "../../internal/stage-mechanisms/LONG_GUN_UNITS";
import { createLongGunArchetype } from "../../internal/stage-mechanisms/createLongGunArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Carbines, pump shotguns, muskets, bolt-action rifles and lever actions. */
export namespace AutoMovieArchetypeLongGun {
  /**
   * A long gun whose mechanism moves: a carbine with a sliding stock, a pump
   * shotgun, a flintlock musket, a bolt-action rifle, a lever action, or a gun of
   * another `form`. It models no effect.
   *
   * The gun lies along `+Z` from its butt plate at the origin to its muzzle,
   * the barrel's line at `y = 0`. The firing hand takes the `grip` behind the
   * trigger and the other hand the `foreEnd` from below; the `butt` goes to the
   * shoulder. The trigger's face is the length of pull ahead of the butt, as
   * gunmakers measure it. The stock ends behind the grip and a round neck joins
   * it to the receiver: a carbine's fixed buffer tube, a shotgun's wrist. A
   * carbine's `stock` slides back along its tube to lengthen the pull, carrying
   * the butt; a shotgun's `pump` slides back, carrying the fore-end.
   *
   * @param params The kind, a carbine's model and any dimension the author
   *   fixes.
   * @param seed The seed that picks the model left free and draws every
   *   dimension left free inside its band. Without a seed, a model or dimension
   *   left free is reported.
   * @returns The model, or every finding about the parameters.
   */
  export function create(
    params: AutoMovieArchetypeLongGun.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLongGun.Affordance,
    AutoMovieArchetypeLongGun.Dimension
  > {
    return createLongGunArchetype(params, seed);
  }

  /**
   * The kinds of long gun: a `carbine`, a `shotgun`, a `musket`, a bolt-action
   * `rifle` and a `leverAction` rifle.
   */
  export type Kind = "carbine" | "shotgun" | "musket" | "rifle" | "leverAction";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = LONG_GUN_KINDS;

  /** Each kind's model name. */
  export const NAMES: Readonly<Record<Kind, string>> = LONG_GUN_NAMES;

  /** What each kind is built of where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, IForm>> = LONG_GUN_FORMS;

  /** What a long gun is built of, from which its parts and its sizes follow. */
  export interface IForm {
    /** What the model is called. */
    name: string;

    /** What joins the stock to the receiver: a tube in it or its own wrist. */
    bar: "buffer-tube" | "wrist";

    /**
     * How far that bar runs into the stock, metres; into a sliding stock, at the
     * end of its travel.
     */
    lap: number;

    /**
     * How it is loaded and let off:
     *
     * - `flintlock`: at its muzzle, with a ramrod under the barrel, and by a lock.
     * - `bolt`: by a bolt that lifts and draws back over a magazine.
     * - `lever`: by a lever under the grip that draws a breech block.
     * - `pump`: by its fore-end, which slides and draws a breech block.
     * - `sliding-stock`: by a breech block that moves by itself; its stock slides
     *   to lengthen the pull.
     */
    action: "flintlock" | "bolt" | "lever" | "pump" | "sliding-stock";
  }

  /** The measures of a gun's build where its author gives none, estimates in metres. */
  export const BUILD: Readonly<IBuild> = LONG_GUN_BUILD;

  /**
   * How a long gun is built between its butt, its trigger and its muzzle, metres.
   * No source was read for these, and guns differ in each.
   */
  export interface IBuild {
    /** The barrel's outside radius. */
    barrelRadius: number;

    /**
     * The bore's diameter; the kind's in `CALIBRES` when absent, and where that
     * has none the width of its `ball` with the windage.
     */
    calibre?: number;

    /** The bore's width over its ball's, and the breech plug of a muzzle-loader. */
    windage: number;
    plug: number;

    /** The stock's width. */
    stockWidth: number;

    /** The butt's height. */
    stockHeight: number;

    /** The bevel along the butt's edges, of the stock's width. */
    stockBevel: number;

    /** The butt's middle below the barrel's line. */
    stockDrop: number;

    /** Half the stock's width and height at its neck. */
    stockNeck: number;

    /** The stock's density against the steel's, a ratio. */
    stockDensity: number;

    /** The room behind the trigger that the stock leaves for the firing hand. */
    handRoom: number;

    /** The radius of the wrist or buffer tube. */
    wristRadius: number;

    /** The wrist's front end behind the trigger, inside the receiver. */
    wristEnd: number;

    /** The receiver's width. */
    receiverWidth: number;

    /** The receiver's height. */
    receiverHeight: number;

    /** The receiver's rear end behind the trigger. */
    receiverBack: number;

    /** The grip's radius. */
    gripRadius: number;

    /** The grip behind the trigger. */
    gripBack: number;

    /** The grip's upper end below the barrel's line. */
    gripDrop: number;

    /** The grip's length. */
    gripLength: number;

    /** How far the trigger is pulled. */
    triggerTravel: number;

    /**
     * The share of the trigger's travel after which the sear lets the cock or
     * the hammer go.
     */
    release: number;

    /** The trigger's middle below the barrel's line. */
    triggerDrop: number;

    /** The fore-end's diameter where the hand holds it. */
    foreEndDiameter: number;

    /** The fore-end's length. */
    foreEndLength: number;

    /**
     * The fore-end's middle behind the muzzle, of the barrel's length. A gun with a
     * ramrod has it at the rearmost pipe instead.
     */
    foreEndAt: number;

    /** The fore-end's density against the steel's, a ratio. */
    foreEndDensity: number;

    /** The trigger's size. */
    trigger: { width: number; height: number; depth: number };
  }

  /**
   * The bore's diameter of each breech-loading kind where its author gives none,
   * metres: that of 223 Remington, of 12 gauge, of 30-06 Springfield and of 30-30
   * Winchester. A gun for another cartridge, such as the Kar 98k, states its own.
   */
  export const CALIBRES: Readonly<Record<Exclude<Kind, "musket">, number>> =
    LONG_GUN_CALIBRES;

  /** The sizes of each mechanism where the author gives none, all of them estimates. */
  export const LOCK: Readonly<ILock> = LONG_GUN_LOCK_SIZES;

  /** The sizes of the long guns' mechanisms, by mechanism. */
  export type ILock = ILongGunLockSizes;

  /**
   * The affordance ids:
   *
   * - `grip`: the firing hand's grip behind the trigger, taken from behind.
   * - `trigger`: the trigger's face.
   * - `foreEnd`: the supporting hand's hold under the barrel; on a shotgun it
   *   rides the pump.
   * - `butt`: the butt plate, which goes to the shoulder; on a carbine it rides
   *   the stock.
   * - `mouth`: the end of the barrel, facing forward.
   * - `sight`, `frontSight`: the rear and the front of the sight line, at the
   *   sight height above the barrel's line, over the breech and over the
   *   muzzle, so a long gun's line of aim runs from `sight` to `frontSight` as
   *   a handgun's does.
   * - `stock`: a carbine's stock, a slider drawn back to lengthen the pull. It is
   *   held where it is while the channel `stockRelease` is 0.
   * - `pump`: a shotgun's fore-end slide, drawn back.
   * - `cock`, `spur`, `frizzen`, `pan`, `ramrod`, `pipe`, `bayonet`: a musket's
   *   lock, the cock's thumb piece riding it, its rod and their sockets; a
   *   musket's `mouth` is a socket. `bayonetEntry` shares the `bayonet`
   *   socket's attitude ahead of the muzzle, where a socket bayonet starts its
   *   slide on.
   * - `bolt`, `boltSlide`, `magazine`: a bolt action's lift, its draw and its
   *   magazine. The bolt draws only with its handle all the way up, and the
   *   handle turns only with the bolt home.
   * - `lever`, `hammer`: a lever action's lever and the hammer that follows it.
   * - `action`: the breech block of a carbine, a shotgun or a lever action, a
   *   slider that opens the ejection port; it follows the pump or the lever.
   * - `chamber`: the rear end of the barrel of a gun that is loaded there, a socket
   *   facing back along `-Z` with its `+Z` up, where the bolt or the block leaves the
   *   round that it takes from the magazine.
   * - `ejection`: the port in the receiver's right wall, a socket facing `-X`,
   *   where a spent case leaves once the block is back.
   */
  export type Affordance =
    | "grip"
    | "trigger"
    | "foreEnd"
    | "butt"
    | "mouth"
    | "sight"
    | "frontSight"
    | "stock"
    | "pump"
    | "cock"
    | "spur"
    | "frizzen"
    | "pan"
    | "ramrod"
    | "pipe"
    | "bayonet"
    | "bayonetEntry"
    | "bolt"
    | "boltSlide"
    | "magazine"
    | "lever"
    | "hammer"
    | "action"
    | "chamber"
    | "ejection";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: overall, a carbine's with its stock in.
   * - `barrel`: the barrel.
   * - `lengthOfPull`: from the butt plate to the trigger's face, a carbine's with
   *   its stock in.
   * - `travel`: how far a sliding stock or a pump slides.
   * - `sightHeight`: the sight line above the barrel's line.
   * - `ball`: the ball's diameter, on a gun without a calibre of its own.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "barrel"
    | "lengthOfPull"
    | "travel"
    | "sightHeight"
    | "ball"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `stock`: the stock, its wrist or tube, and the grip.
   * - `foreEnd`: the fore-end.
   * - `steel`: the receiver, the barrel, the ramrod, and the lock, the bolt or the
   *   lever.
   * - `fittings`: the trigger and the breech block.
   * - `pipes`: the ramrod's pipes.
   */
  export type Colored =
    | "stock"
    | "foreEnd"
    | "steel"
    | "fittings"
    | "pipes";

  /** The authored colors of a long gun whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LONG_GUN_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LONG_GUN_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** Colt's carbines R0977HB heavy barrel, R0979 and CR6921. */
    carbine: keyof typeof LONG_GUN_MODELS.carbine;

    /** None: a shotgun has no read models. */
    shotgun: never;

    /** The Short Land musket. */
    musket: keyof typeof LONG_GUN_MODELS.musket;

    /** The M1903 and the Kar 98k. */
    rifle: keyof typeof LONG_GUN_MODELS.rifle;

    /** None: a lever-action rifle has no read models. */
    leverAction: never;
  }

  /**
   * The read models by kind: a carbine's `r0977hb` (Colt's R0977HB heavy
   * barrel), `r0979` and `cr6921`; the musket's `shortLand`, the Short Land
   * musket; the rifle's `m1903` and `kar98k`, the M1903 and the Kar 98k. A
   * shotgun and a lever-action rifle have none.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: the Colt sheet's weights, 6.9
   * lb (3.13 kg), 6.5 lb (2.95 kg) and 6.4 lb (2.90 kg); the Short Land
   * musket's length and barrel (Museums Victoria ST 21813); the M1903's 43.46
   * in and 8.69 lb (TM 9-1270, 1944, par. 4, pp. 18-19,
   * https://archive.org/download/1944TM9-1270/1944TM9-1270_djvu.txt), and the
   * Kar 98k's 43.5 in, 23.4 in barrel and about 9 lb (War Department, German Infantry Weapons, 1943, p. 23,
   * https://archive.org/download/GermanInfantryWeapons1943/GermanInfantryWeapons1943_djvu.txt,
   * a US assessment, not the maker's). A shotgun and a lever action have one
   * read gun each, their bands.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = LONG_GUN_MODELS;

  /**
   * The parameters: the kind, a carbine's model, and any free dimension fixed
   * to a value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  >, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which long gun. */
    kind: K;

    /**
     * Which of Colt's carbines; picked from the seed when absent. A shotgun has
     * none.
     */
    model?: IKindModels[K];

    /**
     * `published` takes the read guns' figures and `specimen` the author's own,
     * every one of which it then requires and no model; `published` when absent.
     */
    sizes?: "published" | "specimen";

    /** What the gun is built of that differs from its kind's in `FORMS`. */
    form?: Readonly<Partial<IForm>>;

    /** Measures of the build that differ from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;

    /** Sizes of the mechanisms that differ from `LOCK`. */
    lock?: { readonly [M in keyof ILock]?: Partial<ILock[M]> };

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** The figures of each kind's published guns that no model holds, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = LONG_GUN_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    carbine: { lengthOfPull: 0.28, sightHeight: 0.06604 },
    shotgun: { travel: 0.09, sightHeight: 0.02, mass: 3.18 },
    musket: {
      lengthOfPull: 0.34,
      sightHeight: 0.02,
      mass: 4.54,
      ball: 0.0175006,
    },
    rifle: { model: "kar98k", lengthOfPull: 0.33, sightHeight: 0.02 },
    leverAction: { sightHeight: 0.02 },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a stage long-gun prop. */
  export interface IPartParams {
    /** Long gun kind; defaults to `"carbine"`. */
    readonly kind?: Kind;

    /** Published or specimen sizing tag. */
    readonly sizes?: "published" | "specimen";

    /** Overall length along Z in metres; defaults to `0.95`. */
    readonly length?: PartMeasure;

    /** Measured mass in kilograms when `weight` is omitted; defaults to `3.4`. */
    readonly kg?: PartMeasure;

    /** Explicit weight rule for the receiver and barrel. */
    readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable stage long-gun assembly with kind-appropriate controls and bayonet/magazine ports. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "carbine";
    const length: PartMeasure = params.length ?? (kind === "musket" ? 1.45 : 0.95);
    const halfLen: PartMeasure = scaled(0.5, length);
    const body: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.05, height: 0.14, depth: length },
      material: kind === "carbine" ? "steel" : "wood",
      weight: params.weight ?? { type: "measured", kg: params.kg ?? 3.4 },
      ports: {
        base: partPort([0, -0.07, 0], "base"),
        triggerPivot: partPort([0, -0.03, scaled(-0.15, length)], "support", PART_FRAMES.Y_TO_POS_X),
        actionRail: partPort([0, 0.03, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
        actionPivot: partPort([0, -0.02, scaled(-0.1, length)], "support", PART_FRAMES.Y_TO_POS_X),
        bayonetMount: partPort([0, 0.04, halfLen], "support", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        grip: { frame: partFrame([0, -0.04, scaled(-0.22, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.04, depth: 0.1 } },
        foreEnd: { frame: partFrame([0, -0.04, scaled(0.2, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "rectangle", width: 0.045, depth: 0.2 } },
        butt: { frame: partFrame([0, 0, scaled(-0.5, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.045, depth: 0.12 } },
        mouth: { frame: partFrame([0, 0.04, halfLen], PART_FRAMES.Y_TO_POS_Z), surface: { type: "round", radius: 0.009 } },
        sight: { frame: partFrame([0, 0.07, scaled(-0.05, length)]), surface: { type: "point" } },
        frontSight: { frame: partFrame([0, 0.07, scaled(0.45, length)]), surface: { type: "point" } },
        ejection: { frame: partFrame([-0.025, 0.04, 0], PART_FRAMES.Y_TO_NEG_X), surface: { type: "rectangle", width: 0.02, depth: 0.05 } },
        magazine: { frame: partFrame([0, -0.07, 0], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "rectangle", width: 0.03, depth: 0.06 } },
        chamber: { frame: partFrame([0, 0.04, 0]), surface: { type: "point" } },
        bayonet: { frame: partFrame([0, 0.04, halfLen], PART_FRAMES.Y_TO_POS_Z), surface: { type: "round", radius: 0.011 } },
      },
    });

    const triggerLeaf: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.008, height: 0.024, depth: 0.008 },
      material: "steel",
      weight: { type: "allocated", share: 0.05 },
      ports: { pivot: partPort([0, 0.012, 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });

    const parts: Record<string, IAutoMoviePartLeaf | IAutoMoviePartUse> = {
      body,
      trigger: triggerLeaf,
    };
    const joins: Record<string, IAutoMoviePartAxis> = {
      trigger: Part.hinge(Part.ref("body", "triggerPivot"), Part.ref("trigger", "pivot"), [0, 22]),
    };
    const controls: Record<string, { readonly joint: string }> = {
      trigger: { joint: "trigger" },
    };

    if (kind === "carbine") {
      parts["stock"] = declareSolidPart({
        shape: { type: "box", width: 0.045, height: 0.12, depth: 0.22 },
        material: "polymer",
        weight: { type: "allocated", share: 0.25 },
        ports: { rail: partPort([0, 0, 0.11], "base", PART_FRAMES.Y_TO_NEG_Z) },
      });
      joins["stock"] = Part.slide(Part.ref("body", "actionRail"), Part.ref("stock", "rail"), [0, 0.08]);
      controls["stock"] = { joint: "stock" };
    } else if (kind === "shotgun") {
      parts["pump"] = declareSolidPart({
        shape: { type: "box", width: 0.05, height: 0.05, depth: 0.18 },
        material: "wood",
        weight: { type: "allocated", share: 0.2 },
        ports: { rail: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z) },
      });
      joins["pump"] = Part.slide(Part.ref("body", "actionRail"), Part.ref("pump", "rail"), [0, 0.09]);
      controls["pump"] = { joint: "pump" };
    } else if (kind === "rifle") {
      parts["bolt"] = declareSolidPart({
        shape: { type: "box", width: 0.025, height: 0.025, depth: 0.14 },
        material: "steel",
        weight: { type: "allocated", share: 0.2 },
        ports: { rail: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z) },
      });
      joins["boltSlide"] = Part.slide(Part.ref("body", "actionRail"), Part.ref("bolt", "rail"), [0, 0.09]);
      controls["boltSlide"] = { joint: "boltSlide" };
    } else if (kind === "leverAction") {
      parts["lever"] = declareSolidPart({
        shape: { type: "box", width: 0.014, height: 0.04, depth: 0.12 },
        material: "steel",
        weight: { type: "allocated", share: 0.15 },
        ports: { pivot: partPort([0, 0.02, 0.06], "base", PART_FRAMES.Y_TO_POS_X) },
      });
      joins["lever"] = Part.hinge(Part.ref("body", "actionPivot"), Part.ref("lever", "pivot"), [0, 55]);
      controls["lever"] = { joint: "lever" };
    } else {
      parts["cock"] = declareSolidPart({
        shape: { type: "box", width: 0.014, height: 0.045, depth: 0.02 },
        material: "steel",
        weight: { type: "allocated", share: 0.1 },
        ports: { pivot: partPort([0, -0.022, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      });
      parts["ramrod"] = declareSolidPart({
        shape: { type: "tube", stations: [{ y: 0, outer: 0.004, inner: 0 }, { y: 0.9, outer: 0.004, inner: 0 }] },
        material: "steel",
        weight: { type: "allocated", share: 0.1 },
        ports: { rail: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z) },
      });
      joins["cock"] = Part.hinge(Part.ref("body", "actionPivot"), Part.ref("cock", "pivot"), [0, 60]);
      joins["ramrod"] = Part.slide(Part.ref("body", "actionRail"), Part.ref("ramrod", "rail"), [0, 0.85]);
      controls["cock"] = { joint: "cock" };
      controls["ramrod"] = { joint: "ramrod" };
    }

    return declareArticulatedPart({
      base: "body",
      parts,
      joins,
      ports: {
        base: Part.ref("body", "base"),
        bayonet: Part.ref("body", "bayonetMount"),
      },
      controls,
      sites: {
        grip: Part.ref("body", "grip"),
        foreEnd: Part.ref("body", "foreEnd"),
        butt: Part.ref("body", "butt"),
        mouth: Part.ref("body", "mouth"),
        sight: Part.ref("body", "sight"),
        frontSight: Part.ref("body", "frontSight"),
        ejection: Part.ref("body", "ejection"),
        magazine: Part.ref("body", "magazine"),
        chamber: Part.ref("body", "chamber"),
        bayonet: Part.ref("body", "bayonet"),
      },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
