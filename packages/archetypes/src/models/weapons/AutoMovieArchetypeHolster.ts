import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareCarrierPart } from "../../internal/carrier-parts/declareCarrierPart";
import { CARTRIDGE_BOX_BUILD } from "../../internal/costume-fittings/CARTRIDGE_BOX_BUILD";
import { HOLSTER_COLORS } from "../../internal/costume-fittings/HOLSTER_COLORS";
import { HOLSTER_MODELS } from "../../internal/costume-fittings/HOLSTER_MODELS";
import { HOLSTER_SCABBARD_BLADES } from "../../internal/costume-fittings/HOLSTER_SCABBARD_BLADES";
import { HOLSTER_SHEATH_BLADES } from "../../internal/costume-fittings/HOLSTER_SHEATH_BLADES";
import { HOLSTER_SLOTS } from "../../internal/costume-fittings/HOLSTER_SLOTS";
import { HOLSTER_STRAP } from "../../internal/costume-fittings/HOLSTER_STRAP";
import { HOLSTER_UNITS } from "../../internal/costume-fittings/HOLSTER_UNITS";
import { createHolsterArchetype } from "../../internal/seeded-parameters/createHolsterArchetype";
import { HOLSTER_BANDS } from "../../internal/wearable-geometry/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../../internal/wearable-geometry/HOLSTER_BLADES";
import { HOLSTER_BLADE_BANDS } from "../../internal/wearable-geometry/HOLSTER_BLADE_BANDS";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/**
 * Declares what carries a weapon or its ammunition on the body, also as a stage
 * prop: a holster on a belt, a scabbard or a sheath for a blade, a quiver with a
 * place for each arrow, or a pouch that is a cartridge box with its lid.
 */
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
   *   `mount` is the mouth the pistol is drawn from and returned to, facing
   *   up. The pistol's butt stands at the `ride` above or below the belt line,
   *   and the mouth lies `exposed` lower. The pouch is open at both ends: a
   *   holstered pistol lies muzzle down in it, which the holstering act places,
   *   and no frame of `AutoMovieArchetypeHandgun` seats coincident on the
   *   socket to give that. With a `strap` the pistol goes in and out only while
   *   `snap` is open.
   * - A scabbard and a sheath stand on their tip (the chape) at the origin, the
   *   mouth straight up along `+Y` at the drawn length, the blade's flats
   *   toward `X`. `mouth` is the opening, facing up: a sheathed blade stands
   *   point down in it with its shoulder (`AutoMovieArchetypeSword`'s origin)
   *   on the mouth. `belt` is the hanger on the metal throat below the mouth.
   *   It hangs straight.
   * - A quiver stands on its bottom at the origin, a tube open upward. `mount`
   *   is the mouth, facing up, and `slot1` to `slot<slots>` the places the
   *   arrows stand in it, each facing up on its bottom; `belt` hangs it
   *   at a hip from its rim, and `strap` slings it across the back at its
   *   middle.
   * - A cartridge box stands on its bottom at the origin, its back against the
   *   wearer at `x = 0`, its length along `Z`. Its two tins' upper parts hold
   *   the loose cartridges standing: `slot1` to `slot<slots>` are their places,
   *   facing up on the parts' floor 2.7 in below the box's top, the 2 x 1.35 in part's 6 in three rows of two
   *   and the 1.35 in square part's 4 in two of two. The `lid`, its flap, turns
   *   up and outward on a hinge along the box's back top edge. At its back,
   *   behind `x = 0`, `belt` is where a waist belt lies in its two loops and
   *   `strap` where a shoulder belt lies in the two below.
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

  /**
   * The kinds:
   *
   * - `holster`: a handgun's belt holster.
   * - `scabbard`: a sword's scabbard.
   * - `sheath`: a knife's or a dagger's sheath.
   * - `quiver`: an archer's quiver.
   * - `pouch`: a soldier's cartridge box, with a lid and slots.
   */
  export type Kind = "holster" | "scabbard" | "sheath" | "quiver" | "pouch";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    holster: true,
    scabbard: true,
    sheath: true,
    quiver: true,
    pouch: true,
  });

  /**
   * How many items a kind with cited slots can hold.
   */
  export interface ISlots {
    /**
     * The most items it holds, a whole number.
     *
     * @multipleOf 1
     */
    capacity: number;
  }

  /**
   * The cited slot capacity of the 1841 Ordnance Manual
   * cartridge box (20 loose cartridges in two upper tin compartments).
   */
  export const SLOTS: Readonly<Partial<Record<Kind, ISlots>>> = HOLSTER_SLOTS;

  /**
   * The affordance ids:
   *
   * - `mount`: a holster's or a quiver's mouth, facing up.
   * - `mouth`: a scabbard's or a sheath's opening, facing up.
   * - `belt`: the hanger, facing the wearer on `-X`.
   * - `strap`: a quiver's or cartridge box's sling, facing the wearer.
   * - `slot1` to `slot<slots>`: where each arrow stands in a quiver, or each
   *   loose cartridge in a cartridge box, facing up.
   * - `lid`: a cartridge box's flap, a hinge along its back top edge; a positive
   *   travel lifts it up and outward.
   * - `snap`: a holster's `strap`; a positive travel swings it off the pistol, away
   *   from the wearer.
   */
  export type Affordance =
    | "mount"
    | "mouth"
    | "belt"
    | "strap"
    | "lid"
    | "snap"
    | `slot${number}`;

  /**
   * The carrier dimensions, metres unless stated:
   *
   * - `ride`: a holstered pistol's butt above the belt line; negative below it.
   * - `exposed`: how far that butt stands above the holster's mouth.
   * - `wall`: how thick the leather, wood or tube of the carrier is.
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
    | "wall"
    | "exposed"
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
   * Each kind's rides whole: mid-ride puts the pistol's butt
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
   * A carrier's length and width made from its sword's blade.
   *
   * What a blade leaves out needs an authored `length` or `width`. A scabbard for
   * a sabre, a katana or a rapier and a sheath take an authored one in any case.
   */
  export type Fitted = Readonly<
    Partial<
      Record<
        "length" | "width",
        IAutoMovieModelDeclaration.IArithmetic<Dimension>
      >
    >
  >;

  /** The fit of each kind's blades, without what a blade's source leaves out. */
  export const BLADES: Readonly<IBlades> = HOLSTER_BLADES;

  /** The range of a scabbard's length for a blade whose source gives a range. */
  export const BLADE_BANDS: Readonly<
    Record<"sabre" | "katana", Readonly<Record<"length", IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>> | IAutoMovieModelValue>>>
  > = HOLSTER_BLADE_BANDS;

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

  /** A holster with its ride. */
  export interface IHolsterParams extends ISharedParams {
    /** Which carrier. */
    kind: "holster";

    /** A holster's ride; picked from the seed when absent. */
    model?: Ride;

    /** A retention strap over {@link STRAP}; an open top when absent. */
    strap?: Partial<IStrap>;

    /** Color of the leather, as `#rrggbb`; that of {@link COLORS} when absent. */
    color?: string;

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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BladeCarrierColored, string>>>;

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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BladeCarrierColored, string>>>;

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
     * How many arrows the quiver holds.
     *
     * @minimum 1
     * @multipleOf 1
     */
    slots?: number;

    /** Color of the tube, as `#rrggbb`; that of {@link COLORS} when absent. */
    color?: string;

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
     * How many cartridges the box holds, up to the places of its tins: the
     * `SLOTS` capacity, or as many as the `tins` of the author's own `build` have.
     */
    slots: number;

    /**
     * `published` is the 1841 manual's box. A `specimen` states its own length,
     * thickness, depth and flap width.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** The inside and back of the box, over {@link BOX_BUILD}. */
    build?: Partial<IBoxBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<PouchColored, string>>>;

    /** Never present: a cartridge box has no ride. */
    model?: never;

    /** Never present: a cartridge box is not made to a blade. */
    blade?: never;
  }

  /** A strap over a holstered pistol, on a snap at the wearer's side. */
  export interface IStrap {
    /** Height of its top over the mouth, of `exposed`. */
    rise: number;

    /** Its breadth along `Z`, metres. */
    breadth: number;

    /** Its thickness, metres. */
    leather: number;

    /** How far it runs down the pouch's front to its hinge, metres. */
    lap: number;

    /** How far it swings open, degrees. */
    open: number;
  }

  /** The strap of a holster that asks for one; the sizes are estimates. */
  export const STRAP: Readonly<IStrap> = HOLSTER_STRAP;

  /** What a cartridge box holds and hangs by. */
  export interface IBoxBuild {
    /** The tins' upper parts. */
    tins: ITins;

    /** Thickness of the tins' sheet, metres. */
    sheet: number;

    /** The loops at its back. */
    loops: ILoops;

    /** Height of the middle of a waist belt, metres. */
    belt: number;

    /** Height of the middle of the shoulder belt's loops, metres. */
    strap: number;
  }

  /** The upper parts of the tins, which hold the loose cartridges. */
  export interface ITins {
    /** The parts in filling order, end to end. */
    tins: readonly ITin[];

    /** How far each cartridge stands from the middle across, metres. */
    column: number;

    /** Outside size across the box, metres. */
    across: number;

    /** Outside size of all of them along the box, metres. */
    along: number;

    /** Their depth below the box's top, metres. */
    deep: number;
  }

  /** One upper part. */
  export interface ITin {
    /** Where it starts along the box from its middle, metres. */
    start: number;

    /** Its outside length, metres. */
    length: number;

    /**
     * Rows of two cartridges.
     *
     * @type uint32
     * @minimum 1
     */
    rows: number;
  }

  /** The four loops, two for each belt; all sizes in metres. */
  export interface ILoops {
    /** Room for a belt's thickness. */
    gap: number;

    /** Thickness of the leather. */
    leather: number;

    /** Breadth of a loop along the belt. */
    breadth: number;

    /** Room for a belt's breadth. */
    reach: number;

    /** Distance between the middles of a pair. */
    apart: number;
  }

  /** What of a scabbard and a sheath has a color of its own: the body with its tip, and the metal `throat`. */
  export type BladeCarrierColored = "body" | "throat";

  /** What of a cartridge box has a color of its own. */
  export type PouchColored = "leather" | "tins";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A holster's leather. */
    holster: string;

    /** A scabbard's. */
    scabbard: Readonly<Record<BladeCarrierColored, string>>;

    /** A sheath's. */
    sheath: Readonly<Record<BladeCarrierColored, string>>;

    /** A quiver's tube. */
    quiver: string;

    /** A cartridge box's. */
    pouch: Readonly<Record<PouchColored, string>>;
  }

  /** The colors of each kind whose author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = HOLSTER_COLORS;

  /** The tins of the 1841 manual in an estimated sheet, and estimated loops. */
  export const BOX_BUILD: Readonly<IBoxBuild> = CARTRIDGE_BOX_BUILD;

  /** Published ranges by kind; the author states a dimension without one. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = HOLSTER_BANDS;

  /** The fitted blades of scabbards and sheaths, the shape of `BLADES`. */
  export interface IBlades {
    /** Each scabbard blade's fitted length and width, if any. */
    scabbard: Readonly<Record<ScabbardBlade, Fitted>>;

    /** Each sheath blade's fitted length and width, if any. */
    sheath: Readonly<Record<SheathBlade, Fitted>>;
  }

  /**
   * The parameters every carrier shares: source location, scene id and
   * authored dimension values in their declared units.
   */
  interface ISharedParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `holster` when absent. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres, kilograms and degrees. */
  export const REFERENCE = {
    holster: {
      depth: 0.14,
      width: 0.07,
      thickness: 0.04,
      wall: 0.003,
      exposed: 0.05,
      loopThickness: 0.01,
      loopHeight: 0.06,
      loopWidth: 0.06,
      mass: 0.22,
    },
    scabbard: {
      thickness: 0.02,
      wall: 0.004,
      throat: 0.05,
      throatLip: 0.006,
      mass: 0.45,
    },
    sheath: {
      length: 0.34,
      width: 0.045,
      thickness: 0.016,
      wall: 0.004,
      throat: 0.04,
      throatLip: 0.006,
      mass: 0.1,
    },
    quiver: {
      length: 0.5,
      diameter: 0.09,
      wall: 0.003,
      slots: 12,
      mass: 0.65,
    },
    pouch: {
      slots: 20,
      wall: 0.003,
      flapThickness: 0.004,
      flapOpen: 150,
      mass: 0.45,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes of one kind that differ from its {@link REFERENCE}. */
  export type CarrierPartSizes<Size extends Dimension> = Readonly<
    Partial<Record<Size, PartMeasure>>
  >;

  /** The kind of a carrier, and its mass. */
  export interface ICarrierPartParams<K extends Kind> {
    readonly kind: K;

    /**
     * Its mass, kilograms. Absent, the carrier of {@link REFERENCE} has its own mass and any
     * other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** A belt holster. */
  export interface IHolsterPartParams
    extends
      Omit<ICarrierPartParams<"holster">, "kind">,
      CarrierPartSizes<
        | "ride"
        | "exposed"
        | "depth"
        | "width"
        | "thickness"
        | "wall"
        | "loopThickness"
        | "loopHeight"
        | "loopWidth"
      > {
    readonly kind?: "holster";

    /** Its ride; `midRide` when absent. */
    readonly model?: Ride;

    /** A retention strap over {@link STRAP}; an open top when absent. */
    readonly strap?: Readonly<Partial<IStrap>>;
  }

  /** The sizes of a scabbard and a sheath. */
  export type BladeCarrierSize = "length" | "width" | "thickness" | "wall" | "throat" | "throatLip";

  /** A scabbard. */
  export interface IScabbardPartParams
    extends ICarrierPartParams<"scabbard">, CarrierPartSizes<BladeCarrierSize> {
    /** The blade of `AutoMovieArchetypeSword.part` it is made to; the `knight`'s when absent. */
    readonly blade?: ScabbardBlade;
  }

  /** A sheath. */
  export interface ISheathPartParams
    extends ICarrierPartParams<"sheath">, CarrierPartSizes<BladeCarrierSize> {
    /**
     * The blade of `AutoMovieArchetypeSword.part` it is made to; the sheath of {@link REFERENCE}
     * when absent.
     */
    readonly blade?: SheathBlade;
  }

  /** A quiver. */
  export interface IQuiverPartParams
    extends ICarrierPartParams<"quiver">, CarrierPartSizes<"length" | "diameter" | "wall"> {
    /**
     * How many arrows it holds.
     *
     * @type uint32
     * @minimum 1
     */
    readonly slots?: number;
  }

  /** A cartridge box, that of the 1841 manual where its author says nothing. */
  export interface IPouchPartParams
    extends
      ICarrierPartParams<"pouch">,
      CarrierPartSizes<
        "length" | "thickness" | "depth" | "width" | "wall" | "flapThickness" | "flapOpen"
      > {
    /**
     * How many cartridges it holds, up to the places of its tins.
     *
     * @type uint32
     * @minimum 1
     */
    readonly slots?: number;

    /** The inside and back of the box, over {@link BOX_BUILD}. */
    readonly build?: Readonly<Partial<IBoxBuild>>;
  }

  /** The kind of carrier and what differs from its reference; a holster when absent. */
  export type IPartParams =
    | IHolsterPartParams
    | IScabbardPartParams
    | ISheathPartParams
    | IQuiverPartParams
    | IPouchPartParams;

  /**
   * Declare a carrier with the wearer's body on its `-X` side and its front toward `+Z`.
   *
   * A holster has the middle of its belt loop at the origin, and any other one stands on its
   * tip or its bottom there. It carries every place of {@link Affordance} that its kind has. The
   * move `lid` opens a cartridge box, and `snap` swings a holster's strap off the pistol. The
   * weapon or the ammunition is another object.
   *
   * @param params What differs from the reference of the kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCarrierPart(params, REFERENCE);
  }
}
