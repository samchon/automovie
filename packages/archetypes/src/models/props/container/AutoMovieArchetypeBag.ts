import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { BAG_HANDLE } from "../../../internal/container-geometry/BAG_HANDLE";
import { BAG_MODELS } from "../../../internal/container-geometry/BAG_MODELS";
import { BAG_PULLS } from "../../../internal/container-geometry/BAG_PULLS";
import { BAG_UNITS } from "../../../internal/container-geometry/BAG_UNITS";
import { BAG_WALL } from "../../../internal/container-geometry/BAG_WALL";
import { createBagArchetype } from "../../../internal/container-geometry/createBagArchetype";
import { BAG_BANDS } from "../../../internal/handheld-accessories/BAG_BANDS";

/** A bag, case or toolbox carried by hand, on a shoulder or on the back. */
export namespace AutoMovieArchetypeBag {
  /**
   * A carried bag: a tote open at the top with handles and a shoulder strap,
   * its hollow reached through its `opening` and its floor the `inside`
   * surface, a backpack, a cabin suitcase with a telescopic handle, a
   * briefcase, a toolbox, a handbag or a duffel.
   *
   * The bag stands on its base at the origin, its wide face toward `+Z`; a
   * suitcase's, a briefcase's, a toolbox's and a duffel's top handle is the
   * Revised NIOSH Lifting Equation's optimal handle, applied, and a handbag's
   * handle is that handle's bar and length standing its read drop above the
   * top: a bar of its diameter band and its 11.5 cm length, standing its 5 cm
   * clearance above the top; a backpack's straps are on its `-Z` face, against
   * the back of a wearer who faces `-Z`. A suitcase's pull handle is a part on
   * the `telescope` slider, so drawing it out raises it to the height it is
   * pulled at.
   *
   * @param params The kind, the load and any dimension the author fixes.
   * @param seed The seed that picks the model when none is given and draws
   *   every dimension left free inside its band. Without a seed, a model or
   *   dimension left free is refused.
   * @returns The admitted model or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeBag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBag.Affordance,
    AutoMovieArchetypeBag.Dimension
  > {
    return createBagArchetype(params, seed);
  }

  /** Authored thickness of an open tote's wall and bottom, metres. */
  export const WALL: number = BAG_WALL;

  /**
   * The kinds of bag:
   *
   * - `tote`: an open-topped tote with a shoulder strap.
   * - `backpack`: a backpack with two shoulder straps.
   * - `suitcase`: a suitcase with a top handle and a telescopic handle.
   * - `briefcase`: a briefcase with a top handle.
   * - `toolbox`: a toolbox with a top handle.
   * - `handbag`: a handbag with a top handle.
   * - `duffel`: a duffel bag with a top handle.
   */
  export type Kind =
    | "tote"
    | "backpack"
    | "suitcase"
    | "briefcase"
    | "toolbox"
    | "handbag"
    | "duffel";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "tote",
    "backpack",
    "suitcase",
    "briefcase",
    "toolbox",
    "handbag",
    "duffel",
  ];

  /**
   * The Revised NIOSH Lifting Equation's optimal handle's length and clearance,
   * metres, applied to a suitcase's, a briefcase's, a toolbox's, a duffel's and
   * a handbag's handle (Applications Manual, NIOSH 94-110, Table 6 note 1, p.
   * 30, https://stacks.cdc.gov/view/cdc/209665/cdc_209665_DS1.pdf): at least
   * 11.5 cm long, 5 cm clear of the top.
   */
  export const HANDLE: Readonly<IHandle> = BAG_HANDLE;

  /**
   * The affordance ids:
   *
   * - `handle`: the carrying handle above the top, gripped from above; every
   *   kind.
   * - `strap`: the top of a tote's shoulder strap, hooked over the shoulder or
   *   the fingers.
   * - `leftStrap`, `rightStrap`: a backpack's shoulder straps, each frame at the
   *   strap's middle with the strap's length along it so a site names its top,
   *   on the left (`-X`) and the right of a wearer who faces `-Z` with the bag
   *   on the back.
   * - `telescope`: a suitcase's telescopic handle, a slider travelling up.
   * - `pull`: the bar of that handle, which rides the telescope.
   * - `opening`: a tote's open top at the rim's centre, an aperture whose `+Y`
   *   points down into the bag, the inside width along `X` by the inside depth
   *   across, through which a hand reaches in.
   * - `inside`: a tote's floor inside, on top of its bottom, an unrotated surface
   *   frame with `+Y` up, the inside width by the inside depth, where things
   *   put in the bag rest.
   * - `topHandle`, `sideHandle`: with a suitcase's `hoist`, its top carry
   *   handle and a second bar on the left (`+X`) face.
   * - `wheelSpinLeft`, `wheelSpinRight`: with `wheels`, each back wheel's spin.
   * - `zipSlide`, `zipTrack`, `zipPull`: with `zip`, the pull's slider along
   *   `+X`, the track it runs on and the pinched pull tab, across the top of a
   *   closed bag or over the front pocket of a tote.
   * - `wearBack`, `leftShoulderLoop`, `rightShoulderLoop`: with a backpack's
   *   `wear`, its back panel and the loop at the top of each strap.
   * - `leftStrapOpening`, `rightStrapOpening`: with `wear`, the opening between
   *   each strap and the back panel, an aperture whose `+Y` points toward the
   *   strap along `-Z` and whose `+Z` points sideways away from the bag's
   *   middle, the way an arm goes through; its width runs along the strap and
   *   its height is `strapClearance`.
   */
  export type Affordance =
    | "handle"
    | "strap"
    | "leftStrap"
    | "rightStrap"
    | "telescope"
    | "pull"
    | "opening"
    | "inside"
    | "topHandle"
    | "sideHandle"
    | "wheelSpinLeft"
    | "wheelSpinRight"
    | "zipSlide"
    | "zipTrack"
    | "zipPull"
    | "wearBack"
    | "leftShoulderLoop"
    | "rightShoulderLoop"
    | "leftStrapOpening"
    | "rightStrapOpening";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: the body along `+X`, `+Y` and `+Z`.
   * - `handleDrop`: the top of a tote's or a handbag's handles above its body.
   * - `strapDrop`: the top of a tote's shoulder strap above its body.
   * - `strapClearance`: the gap a worn backpack's straps leave before its back
   *   panel, given in `wear`.
   * - `pullHeight`: a suitcase's pull bar above the floor when drawn out.
   * - `handleDiameter`: a suitcase's, a briefcase's, a toolbox's, a duffel's or a
   *   handbag's handle bar, or a tote's or a backpack's handle and strap
   *   webbing.
   * - `mass`: the empty bag, kilograms.
   * - `load`: what the bag holds, kilograms.
   * - `wheelDiameter`, `wheelWidth`: a suitcase's wheels, given in `wheels`.
   * - `zipPullLength`: a zip pull tab's length, given in `zip`.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "handleDrop"
    | "strapDrop"
    | "strapClearance"
    | "pullHeight"
    | "handleDiameter"
    | "mass"
    | "load"
    | "wheelDiameter"
    | "wheelWidth"
    | "zipPullLength";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BAG_UNITS;

  /**
   * The parameters: the kind, the load, and any free dimension fixed to a value
   * inside its band.
   */
  export type IParams =
    | ISuitcaseParams
    | IBackpackParams
    | IToteParams
    | IOtherBagParams;

  /** A suitcase, with its cabin-limit model and pull height. */
  export interface ISuitcaseParams extends ISharedParams {
    /** Selects the suitcase. */
    kind: "suitcase";

    /** Adds a second hoisting bar on the left face, and names the top one. */
    hoist?: boolean;

    /** Adds two wheels behind the back face, each in its own fork. */
    wheels?: IWheels;

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;
  }

  /** A backpack, with its worn places. */
  export interface IBackpackParams extends ISharedParams {
    /** Selects the backpack. */
    kind: "backpack";

    /**
     * Stands the shoulder straps off the back panel and adds the places a
     * wearer takes. Without it the straps lie flat on the panel.
     */
    wear?: IWear;

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** A tote, open at the top, whose zip closes a pocket on its front. */
  export interface IToteParams extends ISharedParams {
    /** Selects the tote. */
    kind: "tote";

    /** Adds a pocket on the front wall, its zip along the upper edge. */
    zip?: IZip;

    /**
     * What was measured of the walls' cloth, its warp running upward. Without it
     * the walls are rigid. With it they are limp, held by the handle and strap
     * above and the rigid bottom below; the pocket stays rigid.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** A briefcase, toolbox, handbag or duffel, without model or pull height. */
  export interface IOtherBagParams extends ISharedParams {
    /** A closed bag other than the suitcase and backpack. */
    kind: Exclude<Kind, "suitcase" | "backpack" | "tote">;

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** How a worn backpack's straps stand, metres. */
  export interface IWear {
    /** The clear gap between each strap and the back panel, for an arm. */
    strapClearance: number;
  }

  /** A suitcase's wheels, metres. */
  export interface IWheels {
    /** The wheel's diameter. */
    diameter: number;

    /** The wheel's width along its axle. */
    width: number;
  }

  /** A zip's pull tab, metres. */
  export interface IZip {
    /** The pull tab's length. */
    pullLength: number;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The suitcases read, each a cabin baggage limit:
   *
   * - `lufthansa`: Lufthansa's, 0.55 by 0.4 by 0.23 m.
   * - `iata`: IATA's guide, 0.56 by 0.45 by 0.25 m.
   */
  export type Model = "lufthansa" | "iata";

  /**
   * Each kind's models whole: a suitcase's height x width x
   * depth, Lufthansa's carry-on limit 55 x 40 x 23 cm
   * (https://www.lufthansa.com/us/en/carry-on-baggage) and IATA's 56 x 45 x 25
   * cm guide
   * (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/).
   */
  export const MODELS: Readonly<
    Partial<Record<Kind, Readonly<Record<Model, Figures>>>>
  > = BAG_MODELS;

  /** The pull heights read: the two a luggage-pulling study tested. */
  export type Pull = "pull100" | "pull110";

  /**
   * Each kind's pull heights: 100 and 110 cm, tested in
   * Industrial Health 45(6):756-765, 2007
   * (https://www.jstage.jst.go.jp/article/indhealth/45/6/45_6_756/_article).
   */
  export const PULLS: Readonly<
    Partial<Record<Kind, Readonly<Record<Pull, Figures>>>>
  > = BAG_PULLS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BAG_BANDS;

  /** A carry handle's least length and clearance, the shape of `HANDLE`. */
  export interface IHandle {
    /** The handle's least length, metres. */
    length: number;

    /** The handle's least clearance above the top, metres. */
    clearance: number;
  }

  /**
   * The parameters every bag shares: its kind, catalogue choices, id and load,
   * and an override for any of its dimensions, in that dimension's unit. An
   * override out of its band is refused, and each dimension left out comes from
   * the chosen model or is drawn from the seed.
   */
  interface ISharedParams
    extends Partial<
      Record<
        Exclude<
          Dimension,
          "strapClearance" | "wheelDiameter" | "wheelWidth" | "zipPullLength"
        >,
        number
      >
    > {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which bag. */
    kind: Kind;

    /** A suitcase's cabin limit; drawn from the seed when absent. */
    model?: Model;

    /** A suitcase's pull height; drawn from the seed when absent. */
    pull?: Pull;

    /** The model's id, unique in a scene; `bag` when absent. */
    id?: string;

    /**
     * The mass of what the bag holds, kilograms: up to 16 for a tote, a
     * backpack, a briefcase, a toolbox, a handbag or a duffel and 27.7 for a
     * suitcase. Absent, the bag is empty and publishes no load.
     */
    load?: number;
  }
}
