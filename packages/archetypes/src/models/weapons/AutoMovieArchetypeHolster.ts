import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HOLSTER_MODELS } from "../../internal/costume-fittings/HOLSTER_MODELS";
import { HOLSTER_SCABBARD_BLADES } from "../../internal/costume-fittings/HOLSTER_SCABBARD_BLADES";
import { HOLSTER_SHEATH_BLADES } from "../../internal/costume-fittings/HOLSTER_SHEATH_BLADES";
import { HOLSTER_SLOTS } from "../../internal/costume-fittings/HOLSTER_SLOTS";
import { HOLSTER_UNITS } from "../../internal/costume-fittings/HOLSTER_UNITS";
import { createHolsterArchetype } from "../../internal/seeded-parameters/createHolsterArchetype";
import { HOLSTER_BANDS } from "../../internal/wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../../internal/wearable-geometry/HOLSTER_BLADES";
import { AutoMovieArchetypeStageBladeCarrier } from "./AutoMovieArchetypeStageBladeCarrier";
import { AutoMovieArchetypeStageHolster } from "./AutoMovieArchetypeStageHolster";
import { AutoMovieArchetypeStagePouch } from "./AutoMovieArchetypeStagePouch";
import { AutoMovieArchetypeStageQuiver } from "./AutoMovieArchetypeStageQuiver";

/** Constructs the holster archetype declaration from its authored parameters. */
export namespace AutoMovieArchetypeHolster {
  /**
   * A container worn on the body that a weapon or its ammunition is drawn from
   * and returned to: a belt holster for a handgun, a sword's scabbard, a
   * knife's or a dagger's sheath, an archer's quiver, or a soldier's cartridge
   * box.
   *
   * Each hangs with the wearer's body on its `-X` side and its front toward
   * `+Z`; `belt` is the loop or hanger it hangs by, facing the wearer. The item
   * in it is a separate prop: the container declares where that item sits, and
   * the act takes it. How each kind stands:
   *
   * - A holster hangs with the middle of its belt loop at the origin. Its
   *   `socket` is the mouth the pistol is drawn from and returned to, facing
   *   up, lowered or raised from the belt line by the `ride` dimension. It
   *   marks where the pistol's butt leaves the mouth; a holstered pistol lies
   *   muzzle down in the pouch, which the holstering act places, and no frame
   *   of `AutoMovieArchetypeHandgun` seats coincident on the socket to give
   *   that.
   * - A scabbard and a sheath stand on their tip (the chape) at the origin, the
   *   mouth straight up along `+Y` at the drawn length, the blade's flats
   *   toward `X`. `mouth` is the opening, facing up: a sheathed blade stands
   *   point down in it with its shoulder (`AutoMovieArchetypeSword`'s origin)
   *   on the mouth. `belt` is the hanger on the metal throat below the mouth.
   *   Its hanging angle is not modelled: it hangs straight, since no source
   *   read gives the angle a hanger sets.
   * - A quiver stands on its bottom at the origin, a tube open upward. `socket`
   *   is the mouth, facing up, and `slot1` to `slot<slots>` the places the
   *   arrows stand in it, each facing up on the mouth's plane; `belt` hangs it
   *   at a hip from its rim, and `strap` slings it across the back at its
   *   middle.
   * - A cartridge box stands on its bottom at the origin, its back against the
   *   wearer at `x = 0`, its length along `Z`. Its two tins' upper parts hold
   *   the loose cartridges standing: `slot1` to `slot<slots>` are their places,
   *   facing up at the box's top, the 2 x 1.35 in part's 6 in three rows of two
   *   and the 1.35 in square part's 4 in two of two. The `lid`, its flap, turns
   *   up and outward on a hinge along the box's back top edge; `strap` is the
   *   shoulder belt's loops at its back, and `belt` the same loops on a waist
   *   belt.
   *
   * @param params Source location, kind, a holster's ride, the blade a
   *   scabbard or a sheath is made to, the slot count, and authored dimensions.
   * @param seed Draws unspecified ride and eligible blade choices.
   * @returns The carrier model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHolster.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHolster.Affordance,
    AutoMovieArchetypeHolster.Dimension
  > {
    return createHolsterArchetype(params, seed);
  }

  /** The canonical factories for saved kinds, read after the catalogue loads. */
  export const PRODUCERS = {
    get holster(): (
      params: AutoMovieArchetypeStageHolster.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageHolster.Affordance,
      AutoMovieArchetypeStageHolster.Dimension
    > {
      return AutoMovieArchetypeStageHolster.create;
    },
    get scabbard(): (
      params: AutoMovieArchetypeStageBladeCarrier.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageBladeCarrier.Affordance,
      AutoMovieArchetypeStageBladeCarrier.Dimension
    > {
      return AutoMovieArchetypeStageBladeCarrier.create;
    },
    get sheath(): (
      params: AutoMovieArchetypeStageBladeCarrier.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageBladeCarrier.Affordance,
      AutoMovieArchetypeStageBladeCarrier.Dimension
    > {
      return AutoMovieArchetypeStageBladeCarrier.create;
    },
    get quiver(): (
      params: AutoMovieArchetypeStageQuiver.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageQuiver.Affordance,
      AutoMovieArchetypeStageQuiver.Dimension
    > {
      return AutoMovieArchetypeStageQuiver.create;
    },
    get pouch(): (
      params: AutoMovieArchetypeStagePouch.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStagePouch.Affordance,
      AutoMovieArchetypeStagePouch.Dimension
    > {
      return AutoMovieArchetypeStagePouch.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /**
   * The kinds, each built by its own producer:
   *
   * - `holster`: a handgun's belt holster, `AutoMovieArchetypeStageHolster`.
   * - `scabbard`: a sword's scabbard, `AutoMovieArchetypeStageBladeCarrier`.
   * - `sheath`: a knife's or a dagger's sheath,
   *   `AutoMovieArchetypeStageBladeCarrier`.
   * - `quiver`: an archer's quiver, `AutoMovieArchetypeStageQuiver`.
   * - `pouch`: a worn pouch with a lid and slots, `AutoMovieArchetypeStagePouch`.
   */
  export type Kind = "holster" | "scabbard" | "sheath" | "quiver" | "pouch";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "holster",
    "scabbard",
    "sheath",
    "quiver",
    "pouch",
  ];

  /**
   * How many items a kind with cited slots holds: its whole-number capacity and
   * its manual count when none is asked.
   */
  export interface ISlots {
    /**
     * The most items it holds, a whole number.
     *
     * @multipleOf 1
     */
    capacity: number;

    /** How many it holds when none are asked. */
    slots: number;
  }

  /**
   * The cited slot capacity and full count of the 1841 Ordnance Manual
   * cartridge box (20 loose cartridges in two upper tin compartments).
   */
  export const SLOTS: Readonly<Partial<Record<Kind, ISlots>>> = HOLSTER_SLOTS;

  /**
   * The affordance ids:
   *
   * - `socket`: a holster's or a quiver's mouth, facing up.
   * - `mouth`: a scabbard's or a sheath's opening, facing up.
   * - `belt`: the hanger, facing the wearer on `-X`.
   * - `strap`: a quiver's or cartridge box's sling, facing the wearer.
   * - `slot1` to `slot<slots>`: where each arrow stands in a quiver, or each
   *   loose cartridge in a cartridge box, facing up.
   * - `lid`: a cartridge box's flap, a hinge along its back top edge; a positive
   *   travel lifts it up and outward.
   */
  export type Affordance =
    | "socket"
    | "mouth"
    | "belt"
    | "strap"
    | "lid"
    | `slot${number}`;

  /**
   * The carrier dimensions, metres unless stated:
   *
   * - `ride`: a holster's mouth above the belt line; negative below it.
   * - `depth`: a holster's pouch from its mouth down, or a cartridge box's height.
   * - `length`: a scabbard's or a sheath's from tip to mouth; a quiver's height;
   *   a cartridge box's length along `Z`.
   * - `width`: across a holster pouch, scabbard blade or cartridge-box flap along `Z`.
   * - `thickness`: across a holster pouch, scabbard flats or cartridge box along `X`.
   * - `diameter`: a quiver's outer diameter.
   * - `slots`: how many items a quiver or a cartridge box holds, a whole number.
   * - `mass`: kilograms.
   * - `loopThickness`, `loopHeight`, `loopWidth`: belt loop thickness (`X`),
   *   height (`Y`) and breadth (`Z`) on a belt holster.
   * - `throat`: metal throat length along `+Y` on a scabbard or sheath.
   * - `throatLip`: overhang of the metal throat past body width and thickness.
   * - `flapThickness`: cartridge-box flap thickness.
   * - `flapOpen`: cartridge-box flap hinge opening angle in degrees.
   */
  export type Dimension =
    | "ride"
    | "depth"
    | "length"
    | "width"
    | "thickness"
    | "diameter"
    | "slots"
    | "mass"
    | "loopThickness"
    | "loopHeight"
    | "loopWidth"
    | "throat"
    | "throatLip"
    | "flapThickness"
    | "flapOpen";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HOLSTER_UNITS;

  /** A holster's ride heights: Safariland's low, mid and high ride. */
  export type Ride = "midRide" | "lowRide" | "highRide";

  /**
   * Each kind's rides whole, the default first: mid-ride puts the pistol's butt
   * level with the belt, low and high ride about 1.5 in lower and higher
   * (Safariland, Holster Ride Options,
   * https://inside.safariland.com/education/holster-ride-options/).
   */
  export const MODELS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Ride, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = HOLSTER_MODELS;

  /**
   * The blades a scabbard is made to: `AutoMovieArchetypeSword`'s longswords
   * and arming swords, and a sabre, a katana and a rapier.
   */
  export type ScabbardBlade =
    | "crecy"
    | "regent"
    | "knight"
    | "poitiers"
    | "sabre"
    | "katana"
    | "rapier";

  /**
   * The blades a sheath is made to: `AutoMovieArchetypeSword`'s dagger and
   * knife.
   */
  export type SheathBlade = "dagger" | "knife";

  /** A blade a scabbard or a sheath is made to. */
  export type Blade = ScabbardBlade | SheathBlade;

  /**
   * Every blade a scabbard is made to, for a caller that reads them at run
   * time.
   */
  export const SCABBARD_BLADES: readonly ScabbardBlade[] =
    HOLSTER_SCABBARD_BLADES;

  /** Every blade a sheath is made to, for a caller that reads them at run time. */
  export const SHEATH_BLADES: readonly SheathBlade[] = HOLSTER_SHEATH_BLADES;

  /**
   * Cited fitted blade bands where non-provisional primary sword measurements
   * exist; omitted entries require explicit `length` and `width`.
   */
  export type Fitted = Readonly<
    Partial<Record<"length" | "width", IAutoMovieModelBand>>
  >;

  /**
   * The blades by kind, built with Wulflund's fit on primary maker sword
   * measurements. Blade profiles without non-provisional sword bands stay empty.
   */
  export const BLADES: Readonly<IBlades> = HOLSTER_BLADES;

  /**
   * The parameters: source location, kind, a holster's ride, a scabbard's or
   * a sheath's blade, the slots, and authored dimensions.
   */
  export type IParams =
    | IHolsterParams
    | IScabbardParams
    | ISheathParams
    | IQuiverParams
    | IPouchParams;

  /** A holster, the default carrier, with its ride. */
  export interface IHolsterParams extends ISharedParams {
    /** Which carrier; `holster` when absent. */
    kind?: "holster";

    /** A holster's ride; picked from the seed when absent. */
    model?: Ride;

    /** Never present: a holster is not made to a blade. */
    blade?: never;

    /** Never present: a holster has no slot count. */
    slots?: never;
  }

  /** A scabbard made to one of the scabbard blades. */
  export interface IScabbardParams extends ISharedParams {
    /** Selects the scabbard. */
    kind: "scabbard";

    /** The blade the scabbard is made to; picked from the seed when absent. */
    blade?: ScabbardBlade;

    /** Never present: a scabbard has no ride. */
    model?: never;

    /** Never present: a scabbard has no slot count. */
    slots?: never;
  }

  /** A sheath made to one of the sheath blades. */
  export interface ISheathParams extends ISharedParams {
    /** Selects the sheath. */
    kind: "sheath";

    /** The blade the sheath is made to; picked from the seed when absent. */
    blade?: SheathBlade;

    /** Never present: a sheath has no ride. */
    model?: never;

    /** Never present: a sheath has no slot count. */
    slots?: never;
  }

  /** A quiver with its arrow count. */
  export interface IQuiverParams extends ISharedParams {
    /** Selects the quiver. */
    kind: "quiver";

    /**
     * How many arrows the quiver holds, a whole number from 1 to 10000.
     *
     * @multipleOf 1
     */
    slots?: number;

    /** Never present: a quiver has no ride. */
    model?: never;

    /** Never present: a quiver is not made to a blade. */
    blade?: never;
  }

  /** A cartridge box with its loose cartridge count. */
  export interface IPouchParams extends ISharedParams {
    /** Selects the cartridge box. */
    kind: "pouch";

    /**
     * How many cartridges the box holds, 1 to its `SLOTS` capacity, and that
     * table's count (20) when absent.
     */
    slots?: number;

    /** Never present: a cartridge box has no ride. */
    model?: never;

    /** Never present: a cartridge box is not made to a blade. */
    blade?: never;
  }

  /** Cited non-provisional bands by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HOLSTER_BANDS;

  /** The fitted blades of scabbards and sheaths, the shape of `BLADES`. */
  export interface IBlades {
    /** Each scabbard blade's cited length and width bands, if any. */
    scabbard: Readonly<Record<ScabbardBlade, Fitted>>;

    /** Each sheath blade's cited length and width bands, if any. */
    sheath: Readonly<Record<SheathBlade, Fitted>>;
  }

  /**
   * The parameters every carrier shares: source location, scene id and
   * authored dimension values in their declared units.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `holster` when absent. */
    id?: string;
  }
}
