import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HANDGUN_BANDS } from "../../internal/firearm-geometry/HANDGUN_BANDS";
import { HANDGUN_MODELS } from "../../internal/firearm-geometry/HANDGUN_MODELS";
import { declareHandgunPart } from "../../internal/firearm-parts/declareHandgunPart";
import { HANDGUN_ACTIONS_SIZES } from "../../internal/stage-mechanisms/HANDGUN_ACTIONS_SIZES";
import { HANDGUN_AMMUNITION } from "../../internal/stage-mechanisms/HANDGUN_AMMUNITION";
import { HANDGUN_COLORS } from "../../internal/stage-mechanisms/HANDGUN_COLORS";
import { HANDGUN_FRAMES } from "../../internal/stage-mechanisms/HANDGUN_FRAMES";
import { HANDGUN_NAMES } from "../../internal/stage-mechanisms/HANDGUN_NAMES";
import { HANDGUN_SIGHTS } from "../../internal/stage-mechanisms/HANDGUN_SIGHTS";
import { HANDGUN_UNITS } from "../../internal/stage-mechanisms/HANDGUN_UNITS";
import type { IFirearmFlintlock } from "../../internal/stage-mechanisms/IFirearmFlintlock";
import { createHandgunArchetype } from "../../internal/stage-mechanisms/createHandgunArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Self-loading pistols, revolvers and flintlock pistols. */
export namespace AutoMovieArchetypeHandgun {
  /**
   * A handgun as a film prop: a self-loading pistol, a slide over a frame with
   * a grip, a trigger and sights; a revolver, its hammer cocking and its
   * cylinder turning; or a flintlock pistol with the musket's lock. It models
   * no effect.
   *
   * The pistol stands on the base of its grip at the origin with its muzzle
   * toward `+Z` and its backstrap at `z = 0`. The shooting hand takes the
   * `grip` from behind; the `trigger` is a part on its articulation, its face
   * `triggerReach` ahead of the backstrap, as makers measure it; the `slide`
   * runs back on its slider. `sight` and `frontSight` give the line of aim,
   * `mouth` the end of the barrel and `magazine` the well under the grip.
   *
   * @param params The frame size, the model and a GLOCK's sights, whether it is
   *   loaded and any dimension the author fixes.
   * @param seed The seed that picks the model and the sights left free and
   *   draws every dimension left free inside its band. Without a seed, a model,
   *   sights or dimension left free is reported.
   * @returns The model, or every finding about the parameters.
   */
  export function create(
    params: AutoMovieArchetypeHandgun.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandgun.Affordance,
    AutoMovieArchetypeHandgun.Dimension
  > {
    return createHandgunArchetype(params, seed);
  }

  /**
   * The frames: a full-size or compact self-loading pistol, a revolver or a
   * flintlock pistol.
   */
  export type Frame = "fullSize" | "compact" | "revolver" | "flintlock";

  /** Every frame, for a caller that reads one at run time. */
  export const FRAMES: readonly Frame[] = HANDGUN_FRAMES;

  /** Each frame's model name. */
  export const NAMES: Readonly<Record<Frame, string>> = HANDGUN_NAMES;

  /**
   * What a load adds, kilograms: a full magazine, the loaded mass less the mass
   * with an empty magazine, GLOCK G17 Gen5 (945 less 708 g) and G19 Gen5 (855
   * less 670 g); a revolver's five rounds, Gun Tests' Single Action Army loaded
   * at 46.02 oz less its 40.8 oz; a flintlock's ball and charge, the Graz
   * pistol's 14.45 g and 5.00 g, borrowed.
   */
  export const AMMUNITION: Readonly<Record<Frame, number>> = {
    fullSize: 0.237,
    compact: 0.185,
    revolver: 0.1479845107125,
    flintlock: 0.01945,
  };

  /** The compiler relations behind the numeric load readings in {@link AMMUNITION}. */
  export const LOAD_MASSES: typeof HANDGUN_AMMUNITION = HANDGUN_AMMUNITION;

  /**
   * The build's measures where the author gives none. The travel of a
   * revolver's hammer is Colt's; all the rest is an estimate, as guns differ in
   * each.
   */
  export const BUILD: Readonly<IBuild> = HANDGUN_ACTIONS_SIZES;

  /** How a handgun is built beside its dimensions, metres unless stated. */
  export interface IBuild {
    /** The barrel's line below the gun's top. */
    bore: number;

    /** A pistol's or a revolver's barrel's outside radius. */
    barrel: number;

    /** The grip's width. */
    grip: number;

    /** The density of grip, stock and a pistol's frame against the steel's, a ratio. */
    density: number;

    /** The trigger's size, and its middle below the grip's top. */
    trigger: { width: number; height: number; depth: number; drop: number };

    /**
     * The share of the trigger's travel after which the sear lets a revolver's
     * hammer or a flintlock's cock go.
     */
    release: number;

    /** A pistol's bore. */
    calibre: number;

    /** The grip's wall round a pistol's magazine. */
    well: number;

    /** The magazine's sheet. */
    sheet: number;

    /** The height of a pistol's frame ahead of the grip, and how far behind the muzzle it ends. */
    rail: { height: number; short: number };

    /**
     * A pistol's slide: its height and its reach behind the backstrap; where the
     * hand pinches it, where the rear sight stands and where the breech closes,
     * all ahead of its rear end; the ejection port's length ahead of the breech
     * and how far the slide draws back.
     */
    slide: {
      height: number;
      behind: number;
      pinch: number;
      sight: number;
      face: number;
      port: number;
      rack: number;
    };

    /** A revolver's bore and its chambers' diameter. */
    revolverBore: number;
    chambers: number;

    /** The chambers' middles off the cylinder's axis, and the cylinder's length. */
    chamber: number;
    cylinder: number;

    /** A revolver's cartridge: its radius a share of the chamber's diameter, its length one of the cylinder's. */
    cartridge: { radius: number; length: number };

    /**
     * The front sight's width and its length along the barrel, and how high over the
     * bore's axis its foot is sunk into the round barrel, a share of the barrel's radius.
     */
    post: { width: number; length: number; foot: number };

    /** The height of a revolver's frame. */
    frame: number;

    /** A revolver's top strap's width and its lap over the barrel. */
    strap: { width: number; lap: number };

    /**
     * The hammer spur's distance from its pivot, which turns the travel at
     * the spur into the hammer's angle, the hammer's radius and the spur's reach
     * behind the backstrap.
     */
    spur: number;
    hammer: number;
    tip: number;

    /** How far a revolver's hammer spur travels to half and to full cock, along its arc. */
    hammerTravel: { half: number; full: number };

    /** The loading gate's size and its swing, degrees. */
    door: { thickness: number; height: number; length: number };
    gate: number;

    /**
     * A flintlock's stock below the barrel's line, and the share of the barrel it
     * runs under from the breech.
     */
    stock: number;
    fore: number;

    /** A flintlock's barrel's wall, the bore's width over its ball's, and its breech plug. */
    wall: number;
    windage: number;
    plug: number;

    /** A flintlock's lock. */
    lock: Readonly<IFirearmFlintlock>;
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from behind.
   * - `trigger`: the trigger's face, pulled back by its travel.
   * - `slide`: the rear of the slide, a slider drawn back. The channel `slideStop`
   *   at 1 keeps it there once it is all the way back, as after the last round.
   * - `sight`, `frontSight`: the tops of the rear and front sights, which ride
   *   the slide.
   * - `mouth`: the end of the barrel, facing forward.
   * - `magazine`: the magazine well under the grip, a socket facing down.
   * - `chamber`: the rear end of a pistol's barrel, a socket facing back along `-Z`
   *   with its `+Z` up, where the slide leaves the round that it takes from the
   *   magazine.
   * - `magazineDrop`: a pistol's magazine, a slider drawn down out of the well once
   *   the channel `magazineRelease` is above 0.
   * - `ejection`: the port in the slide's right wall over the breech, a socket
   *   facing `-X`, where a spent case leaves once the slide is back.
   * - `hammer`: a revolver's hammer, a hinge at the bore's height whose travel
   *   cocks it back to full cock. It is caught at half and at full cock until
   *   the trigger lets it go.
   * - `cylinder`: a revolver's cylinder, a knob turning about its axis. The
   *   hammer turns it on by one chamber's sixth of a turn as it reaches full
   *   cock, and there it is caught when the hammer falls.
   * - `gate`: a revolver's loading gate on the frame's `-X` side, the shooter's
   *   right, behind the cylinder, a hinge swung open to load.
   * - `chamber1` to `chamber6`: the chambers' mouths on the cylinder's rear face,
   *   sockets whose `+Y` points back along `-Z`, each riding the cylinder; a
   *   round is loaded into one through the open gate.
   * - `cock`: a flintlock pistol's cock, a hinge on the lock behind the touch
   *   hole whose travel draws it back to full cock.
   * - `spur`: the cock's thumb piece at its jaw, a handle the thumb draws back in
   *   a precision grip, riding `cock`.
   * - `frizzen`: the flintlock's frizzen ahead of the pan, a hinge that opens to
   *   uncover the pan.
   * - `pan`: the flintlock's priming pan beside the touch hole, a socket facing
   *   up where the priming powder goes.
   */
  export type Affordance =
    | "grip"
    | "trigger"
    | "slide"
    | "sight"
    | "frontSight"
    | "mouth"
    | "magazine"
    | "chamber"
    | "magazineDrop"
    | "ejection"
    | "hammer"
    | "cylinder"
    | "gate"
    | "chamber1"
    | "chamber2"
    | "chamber3"
    | "chamber4"
    | "chamber5"
    | "chamber6"
    | "cock"
    | "spur"
    | "frizzen"
    | "pan";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `load`: the mass of the active ammunition in kilograms, absent on an empty frame.
   * - `length`, `height`, `width`: overall length, height with magazine and slide
   *   width.
   * - `sightRadius`: from the rear sight to the front sight.
   * - `triggerReach`: from the backstrap to the trigger's face.
   * - `triggerTravel`: the trigger's pull.
   * - `gripDepth`: the grip from front strap to backstrap.
   * - `barrel`: a revolver's or a flintlock pistol's barrel.
   * - `ball`: a flintlock pistol's ball's diameter, the calibre of the projectile
   *   it fires.
   * - `mass`: unloaded, kilograms.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sightRadius"
    | "triggerReach"
    | "triggerTravel"
    | "gripDepth"
    | "barrel"
    | "ball"
    | "load"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `steel`: a pistol's frame and slide, a revolver but its grip, and a
   *   flintlock's barrel and lock.
   * - `grip`: a pistol's or a revolver's grip.
   * - `stock`: a flintlock's stock and grip.
   * - `fittings`: the trigger, and a pistol's barrel.
   * - `magazine`: a pistol's magazine.
   * - `rounds`, `ball`: the cartridges, and a flintlock's ball.
   */
  export type Colored =
    | "steel"
    | "grip"
    | "stock"
    | "fittings"
    | "magazine"
    | "rounds"
    | "ball";

  /** The authored colors of a handgun whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HANDGUN_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HANDGUN_UNITS;

  /**
   * The read model names each frame selects from in `MODELS`, `never` for a
   * frame without read models.
   */
  export interface IKindModels {
    /** The GLOCK G17 Gen5 and the SIG SAUER P320-M17. */
    fullSize: keyof typeof HANDGUN_MODELS.fullSize;

    /** The GLOCK G19 Gen5 and the SIG SAUER P320-M18. */
    compact: keyof typeof HANDGUN_MODELS.compact;

    /** Colt's Single Action Army, 7.5 in barrel, and Ruger's Vaquero 5104. */
    revolver: keyof typeof HANDGUN_MODELS.revolver;

    /** The Light Dragoon and the Sea Service flintlock pistols. */
    flintlock: keyof typeof HANDGUN_MODELS.flintlock;
  }

  /**
   * The read handguns: the GLOCK G17 Gen5 and the SIG SAUER P320-M17 full-size,
   * the G19 Gen5 and the P320-M18 compact; Colt's Single Action Army with a 7.5
   * in barrel and Ruger's Vaquero 5104; the Light Dragoon and the Sea Service
   * flintlock pistols.
   */
  export type Model = IKindModels[Frame];

  /** A GLOCK's sights, which set its sight radius: polymer, steel or GNS. */
  export type Sights = "polymer" | "steel" | "gns";

  /**
   * Each frame's pistols whole, each from its own maker's
   * table:
   *
   * - G17 Gen5: 202 mm long, 139 mm high with magazine, slide 25.5 mm wide,
   *   trigger distance 70 mm, 708 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g17-gen5).
   * - P320-M17: 8.5 in (216 mm) long, 5.5 in (139 mm) high, 6.6 in (168 mm) sight
   *   radius, 29.6 oz (839.1 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m17.html; the 216 mm of the two 10-round
   *   SKUs, the first SKU's 6.6 in overall length repeating its sight radius).
   * - G19 Gen5: 185 mm long, 128 mm high, slide 25.5 mm wide, trigger distance 70
   *   mm, 670 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g19-gen5).
   * - P320-M18: 7.2 in (183 mm) long, 5.5 in (140 mm) high, 5.8 in (147 mm) sight
   *   radius, 28.1 oz (797 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m18.html).
   * - Single Action Army 7.5 in, as Gun Tests measured it: 13.0 in long, 5.5 in
   *   high, 1.6 in wide, sight radius 8.5 in, trigger span 2.8 in, 40.8 oz
   *   unloaded
   *   (https://www.gun-tests.com/handguns/revolvers/colt-single-action-army-7-5-inch-p1870-45-colt/).
   * - Vaquero 5104, Ruger's spec sheet: barrel 5.50 in, 11.12 in overall, 41 oz
   *   (https://ruger.com/products/vaqueroStainless/specSheets/5104.html).
   * - Light Dragoon pistol, Museums Victoria ST 21852: 39.7 cm long, 14 cm high,
   *   5.5 cm wide, a 9 in barrel
   *   (https://collections.museumsvictoria.com.au/items/373561).
   * - Sea Service pistol, third model, Royal Museums Greenwich AAA2441: overall
   *   180 x 500 x 40 mm, a 12 in barrel
   *   (https://rmg.co.uk/collections/objects/rmgc-object-2440).
   */
  export const MODELS: Readonly<{
    [K in Frame]: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = HANDGUN_MODELS;

  /**
   * A GLOCK's sight radius by its sights, the maker's tables: G17 Gen5 165, 164
   * and 163 mm, G19 Gen5 153, 152 and 151 mm for polymer, steel and GNS. A SIG
   * SAUER's is its model's.
   */
  export const SIGHTS: Readonly<
    Partial<
      Record<
        Model,
        Readonly<Record<Sights, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = HANDGUN_SIGHTS;

  /**
   * The parameters: the frame, the model and its sights, whether it is loaded,
   * and any free dimension fixed to a value inside its band.
   */
  export type IParams = {
    [K in Frame]: IKindParams<K>;
  }[Frame];

  /** One frame's parameters, offering only the models that frame reads. */
  export interface IKindParams<K extends Frame> extends Partial<
    Record<Dimension, number>
  >, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which frame size. */
    frame: K;

    /** Which of the frame's read pistols; picked from the seed when absent. */
    model?: IKindModels[K];

    /**
     * A GLOCK's sights; picked from the seed when absent. A SIG SAUER has none
     * to choose.
     */
    sights?: Sights;

    /**
     * Whether it is loaded, which adds the mass of its rounds; empty when absent.
     */
    loaded?: boolean;

    /** What a full load weighs, kilograms; its frame's in `AMMUNITION` when absent. */
    load?: number;

    /**
     * `published` takes the read guns' figures and `specimen` the author's own,
     * every one of which it then requires, with no model and no maker's sights;
     * `published` when absent.
     */
    sizes?: "published" | "specimen";

    /** Measures of the build that differ from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; the frame when absent. */
    id?: string;
  }

  /** The band of each free dimension a model leaves, by frame. */
  export const BANDS: Readonly<
    Record<Frame, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HANDGUN_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { frame: FRAMES } as const;

  /** Reference measurements for each frame, in metres and kilograms. */
  export const REFERENCE = {
    fullSize: { model: "g17", triggerTravel: 0.0125, gripDepth: 0.052 },
    compact: { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
    revolver: { model: "saa75", triggerTravel: 0.0125, gripDepth: 0.05 },
    flintlock: {
      model: "lightDragoon",
      triggerReach: 0.072,
      triggerTravel: 0.0125,
      gripDepth: 0.05,
      mass: 1.16,
      ball: 0.0135,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sights that each frame offers: `never` for one that is aimed over its barrel. */
  export interface IKindSights {
    fullSize: Sights;
    compact: Sights;
    revolver: never;
    flintlock: never;
  }

  /** One frame's pistol as a part, with only the models and the sights that this frame reads. */
  export interface IFramePartParams<K extends Frame>
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "triggerTravel">, PartMeasure>>> {
    /**
     * The read pistol that gives the sizes its author leaves out: the first of its frame in
     * {@link MODELS} when absent. What its own record leaves out is that of the first one.
     */
    readonly model?: IKindModels[K];

    /** A GLOCK's sights, which set its sight radius; polymer when absent. */
    readonly sights?: IKindSights[K];

    /** The trigger's pull, metres, a plain number because the sear lets go after a share of it. */
    readonly triggerTravel?: number;

    /** Whether its rounds are in it; empty when absent. */
    readonly loaded?: boolean;

    /** What a full load weighs, kilograms; its frame's in {@link AMMUNITION} when absent. */
    readonly load?: number;

    /**
     * Its mass without a load, kilograms. Absent, an unchanged model has its own mass and any
     * other pistol weighs by its matter.
     */
    readonly kg?: number;

    /** Measures of the build that differ from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
  }

  /** The frame, its read pistol and what differs from it; a full-size pistol when absent. */
  export type IPartParams =
    | ({ readonly frame?: "fullSize" } & IFramePartParams<"fullSize">)
    | { [K in Frame]: { readonly frame: K } & IFramePartParams<K> }[Frame];

  /**
   * Declare a handgun on the base of its grip, its muzzle toward `+Z` and its backstrap at
   * `z = 0`.
   *
   * It carries every place of {@link Affordance} that its frame has, and its moves have the
   * names that they have there. A pistol's channels `magazineRelease` and `slideStop` work its
   * two catches. A cocked hammer or cock waits for the trigger, and the hammer turns the
   * cylinder on.
   *
   * @param params What differs from the read pistol.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandgunPart(params, REFERENCE);
  }
}
