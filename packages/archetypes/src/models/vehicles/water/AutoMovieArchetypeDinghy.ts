import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareDinghyPart } from "../../../internal/part-templates/water/declareDinghyPart";

import { DINGHY_BANDS } from "../../../internal/watercraft-geometry/DINGHY_BANDS";
import { DINGHY_BUILD } from "../../../internal/watercraft-geometry/DINGHY_BUILD";
import { DINGHY_COLORS } from "../../../internal/watercraft-geometry/DINGHY_COLORS";
import { DINGHY_REFERENCE } from "../../../internal/watercraft-geometry/DINGHY_REFERENCE";
import { DINGHY_UNITS } from "../../../internal/watercraft-geometry/DINGHY_UNITS";
import { createDinghyArchetype } from "../../../internal/watercraft-geometry/createDinghyArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a sailing dinghy for two people. */
export namespace AutoMovieArchetypeDinghy {
  /**
   * Build a two-person sailing dinghy with an open footwell.
   *
   * The bow points along local `+Z` and the waterline is `Y = 0`. `helmTop`
   * lies aft of `crewTop`. `boom` moves the sail and its `clew`. The sheet
   * runs via `sheetBlock` to the `mainSheet` hand site, which rides the sheet
   * swing and lift. `rudder` moves the blade and tiller, and the `tiller` hand
   * site rides the extension's swing and lift. `daggerboard` raises the board
   * through its case and `jib` swings the foresail about the forestay.
   *
   * The hull envelope and mainsail area are the Feva Mk2's until stated. Every
   * other size is an estimate and may be stated too. The sails are flat panels,
   * and the jib's own sheets are left out.
   *
   * @param params Source location, required rigged mass, optional scene ID and any
   *   other size.
   * @param seed Optional seed for the factory; the published figures are single.
   * @returns The dinghy model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDinghy.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDinghy.Affordance,
    AutoMovieArchetypeDinghy.Dimension
  > {
    return createDinghyArchetype(params, seed);
  }

  /* Reference dimensions and the model's named crew and rig contacts. */
  /**
   * The affordance ids. The bow points along `+Z` and the waterline is `Y = 0`:
   *
   * - `helmTop`, `crewTop`: the cockpit floor's two stands, the helm's 0.3 m
   *   aft of the middle and the crew's 0.34 m forward, so the crew's ends at the
   *   cockpit's fore edge, 0.18 m aft of the mast, each an unrotated surface
   *   frame with `+Y` up, 0.76 m long along `Z` and most of the beam wide. The
   *   boom crosses both 1.16 m above the floor.
   * - `boom`: the boom's gooseneck at the mast, a hinge with a vertical `+Y` axis
   *   that swings the boom and the sail up to 65 degrees to either side.
   * - `jib`: the jib's turn about the forestay, 20 degrees to either side; a boat
   *   without its jib has none.
   * - `daggerboard`: the board's slide in its case, a positive travel raising it
   *   until its foot is level with the bottom.
   * - `clew`: the boom's aft end, where the sheet attaches, an unrotated socket
   *   riding `boom`.
   * - `sheetBlock`: the mainsheet's block on the cockpit floor near the middle,
   *   an unrotated socket the sheet runs through from the clew.
   * - `sheetSwing`: the sheet tail's swing about the block's vertical, up to 180
   *   degrees to either side, so it leaves the block toward the helm's hand.
   * - `sheetLift`: the tail's lift about a level axis at the block, up to 40
   *   degrees one way and 60 the other, riding `sheetSwing`.
   * - `mainSheet`: the sheet's free tail, a 0.6 m rope the helm's forward hand
   *   holds anywhere along it in a power grip round its 16 mm, riding
   *   `sheetLift`; any turn about it is the same grasp.
   * - `rudder`: the rudder's pivot at the stern, a hinge with a vertical `+Y`
   *   axis that turns the blade and tiller up to 40 degrees to either side.
   * - `tillerEnd`: the tiller's forward end, an unrotated socket riding `rudder`,
   *   where the extension's joint sits.
   * - `extensionSwing`: the extension's swing about the tiller end's vertical, up
   *   to 120 degrees to either side, riding `rudder`.
   * - `extensionLift`: the extension's lift about a level axis at the tiller's
   *   end, up to 90 degrees up and 20 down, riding `extensionSwing`.
   * - `tiller`: the extension's grip, 60% of the way to its tip, a 0.5 m handle
   *   the helm's aft hand holds in a power grip round its 34 mm, riding
   *   `extensionLift`.
   */
  export type Affordance =
    | "helmTop"
    | "crewTop"
    | "boom"
    | "jib"
    | "daggerboard"
    | "rudder"
    | "tillerEnd"
    | "extensionSwing"
    | "extensionLift"
    | "tiller"
    | "mainSheet"
    | "clew"
    | "sheetBlock"
    | "sheetSwing"
    | "sheetLift";
  /** Estimated length of the tiller extension from its joint to its tip, metres. */
  export const EXTENSION: number = DINGHY_REFERENCE.extension!;

  /**
   * The dimensions, metres unless stated. All but the first four, which are the
   * published boat's or the author's, are at `REFERENCE` or follow a law until
   * stated.
   *
   * - `length`, `beam`: the hull's; `mainArea`: the mainsail's, square metres;
   *   `mass`: the rigged boat, kilograms.
   * - `rim`, `draft`: the hull's rim over the water and its bottom under it.
   * - `bilge`, `plank`: the chine over the bottom, and the bottom's thickness.
   * - `floorHeight`, `floorBoard`: the cockpit floor's top over the water and its
   *   thickness; `floorWidth`: its share of the beam.
   * - `mastAhead`, `gooseneck`: the mast ahead of the middle and the boom's joint
   *   over the water; `mastDiameter`, `boomDiameter`: the spars'.
   * - `boom`: the boom, 0.64 of the length until stated; `luff`: the sail's height,
   *   which its area gives; `boomSwing`: the boom's turn to either side, degrees.
   * - `jibClewAhead`, `jibClewHeight`: the jib's free corner ahead of the mast and
   *   over the water; `jibSwing`: its turn about the forestay, degrees.
   * - `boardChord`, `boardThickness`, `boardDepth`: the daggerboard along the
   *   boat, across it and below the bottom when down; `boardAhead`: its middle
   *   ahead of the boat's; `trunkTop`: its case's top over the water.
   * - `rudderChord`, `rudderThickness`, `rudderDepth`: the rudder's blade, down
   *   from the water; `rudderGap`: its near edge astern of its pivot;
   *   `rudderTurn`: its turn to either side, degrees.
   * - `tillerLength`, `extension`: the tiller ahead of the rudder's pivot and the
   *   extension on it; `gripDiameter`: the extension's.
   * - `sheetDiameter`, `sheetTail`: the mainsheet and its free run at the hand.
   * - `helmDeckAstern`, `crewDeckAhead`, `deckDepth`: the two standing places from
   *   the middle and their length.
   */
  export type Dimension =
    | "length"
    | "beam"
    | "mainArea"
    | "mass"
    | "boom"
    | "luff"
    | "rim"
    | "draft"
    | "bilge"
    | "plank"
    | "floorHeight"
    | "floorBoard"
    | "floorWidth"
    | "mastAhead"
    | "gooseneck"
    | "mastDiameter"
    | "boomDiameter"
    | "boomSwing"
    | "jibClewAhead"
    | "jibClewHeight"
    | "jibSwing"
    | "boardChord"
    | "boardThickness"
    | "boardDepth"
    | "boardAhead"
    | "trunkTop"
    | "rudderChord"
    | "rudderThickness"
    | "rudderDepth"
    | "rudderGap"
    | "rudderTurn"
    | "tillerLength"
    | "extension"
    | "gripDiameter"
    | "sheetDiameter"
    | "sheetTail"
    | "helmDeckAstern"
    | "crewDeckAhead"
    | "deckDepth";

  /** Source location, required rigged mass, optional scene ID, sizes and jib. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "luff" | "mass">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Complete rigged dinghy mass, kilograms. */
    mass: number;

    /** Whether the boat carries its jib; `fitted` when absent. */
    jib?: "fitted" | "none";

    /** Scene subject ID. Defaults to `dinghy`. */
    id?: string;
  }

  /** The estimated size of each part whose maker publishes none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...DINGHY_REFERENCE,
    mass: 82,
  };
  /** Units of fixed reference, authored and derived dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DINGHY_UNITS;
  /** The hull envelope and mainsail area of the RS Feva Mk2 specifications, for a boat that states none. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    DINGHY_BANDS;

  /** How a dinghy is made. A share is of the size that its text names. */
  export interface IBuild {
    /** The hull's hind end. */
    stern: IEnd;

    /** Where the hull keeps its full section. */
    flat: IFlat;

    /** The section between the full one and the bow. */
    entry: IEntry;

    /** The hull's fore end. */
    bow: IEnd;

    /** The shape of every section. */
    section: ISection;

    /** The ends of the cockpit's floor. */
    floor: IFloor;

    /** Clear width between the daggerboard and its case on each side, metres. */
    slide: number;

    /** Clear width between the case and the floor round it, metres. */
    fit: number;

    /** How far the lowered daggerboard stands over its case, metres. */
    boardHead: number;

    /** The rudder over its blade. */
    rudder: IRudder;

    /** The tiller. */
    tiller: ITiller;

    /** The tiller's extension. */
    extension: IExtension;

    /** The mast, its stays and the sails. */
    rig: IRig;

    /** The mainsheet. */
    sheet: ISheet;

  }

  /** An end of the hull. */
  export interface IEnd {
    /** Half its width at the rim, of the beam. */
    half: number;

    /** Height of its bottom over the water, of the rim's, or below zero of the draft. */
    keel: number;
  }

  /** Where the hull keeps its full section. */
  export interface IFlat {
    /** How far behind the middle it begins, of the length. */
    aft: number;

    /** How far ahead of the middle it ends, of the length. */
    fore: number;
  }

  /** The section between the full one and the bow. */
  export interface IEntry {
    /** How far ahead of the middle it lies, of the length. */
    along: number;

    /** Half its width at the rim, of the beam. */
    half: number;

    /** Height of its bottom over the water, of the rim's, or below zero of the draft. */
    keel: number;
  }

  /** The shape of every section. */
  export interface ISection {
    /** Half width at the chine, of that at the rim. */
    chine: number;

    /** Half width of the flat bottom, of that at the rim. */
    flat: number;

    /** Half width of the inner face, of the outer one. */
    inner: number;

    /** Half width at either end of the strip that joins both sides, of that at the rim. */
    strip: number;
  }

  /** The ends of the cockpit's floor. */
  export interface IFloor {
    /** Its hind end. */
    aft: IFloorEnd;

    /** Its fore end. */
    fore: IFloorEnd;
  }

  /** An end of the floor. */
  export interface IFloorEnd {
    /** How far it lies from the boat's middle, of the length. */
    along: number;

    /** Half its width, of the floor's. */
    half: number;
  }

  /** The rudder over its blade. */
  export interface IRudder {
    /** How far the blade stands over the water, metres. */
    over: number;

    /** Height of the head's foot over the water, metres. */
    low: number;

    /** The head along the boat, metres. */
    deep: number;

    /** Heights of the two pins it turns about, metres. */
    pins: readonly [number, number];

    /** Diameter of a pin, metres. */
    pin: number;

    /** How far a pin reaches into the head, metres. */
    lap: number;
  }

  /** The tiller. */
  export interface ITiller {
    /** Its diameter, metres. */
    thick: number;

    /** Its hind end over the rim, metres. */
    root: number;

    /** Its fore end over the rim, metres. */
    tip: number;

    /** How far it reaches into the rudder's head, metres. */
    lap: number;
  }

  /** The tiller's extension. */
  export interface IExtension {
    /** Its turn to either side, degrees. */
    swing: number;

    /** How far it lifts from level, degrees. */
    raise: number;

    /** How far it sinks from level, degrees. */
    lower: number;

    /** Middle of the hand's place, of the way to its tip. */
    grip: number;

    /** Length over which a hand may take it, of its own. */
    hold: number;
  }

  /** The mast, its stays and the sails. */
  export interface IRig {
    /** How far the mast stands over the sail, metres. */
    over: number;

    /** Where the stays meet the mast, of the sail's height. */
    hounds: number;

    /** Where the sail's coloured head begins, of its height. */
    seam: number;

    /** Thickness of a sail, metres. */
    cloth: number;

    /** Diameter of a stay, metres. */
    stay: number;

    /** Where a shroud meets the hull, under the rim, metres. */
    under: number;

    /** Where a shroud meets the hull, behind the mast, metres. */
    abaft: number;

    /** Foot and head of the jib along the forestay, of its length. */
    jib: readonly [number, number];
  }

  /** The mainsheet. */
  export interface ISheet {
    /** Diameter of its block, metres. */
    block: number;

    /** Diameter of the post under the block, metres. */
    post: number;

    /** The block over the cockpit's floor, metres. */
    up: number;

    /** The block ahead of the boat's middle, metres. */
    ahead: number;

    /** The hand that holds its tail over the floor, metres. */
    handUp: number;

    /** That hand ahead of the boat's middle, metres. */
    handAhead: number;

    /** How far the tail runs beyond the hand, metres. */
    spare: number;

    /** The tail's turn about the block to either side, degrees. */
    swing: number;

    /** How far the tail lifts from there, degrees. */
    raise: number;

    /** How far it sinks from there, degrees. */
    lower: number;
  }

  /**
   * What has a color of its own:
   *
   * - `hull`: the hull and the daggerboard's case.
   * - `deck`: the cockpit's floor.
   * - `spars`: the spars, the foils, the stays and the blocks.
   * - `sail`: the mainsail under its seam, and the jib.
   * - `head`: the mainsail over its seam.
   * - `grip`: the tiller's extension.
   * - `rope`: the mainsheet.
   */
  export type Colored = keyof typeof DINGHY_COLORS;

  /** The authored colors of a dinghy whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DINGHY_COLORS;

  /**
   * The making of a dinghy whose author states none. The sizes are estimates
   * that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = DINGHY_BUILD;

  /**
   * The sizes that differ from {@link BANDS} and {@link REFERENCE}. The boom is 0.64 of the length
   * and the mast a quarter of it ahead of the middle until they are stated, and the luff follows
   * from the area of the mainsail.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<Exclude<Dimension, "luff">, IAutoMovieModelDeclaration.IBind<number, string>>
      >
    > {
    /** Whether the boat carries its jib; `fitted` when absent. */
    readonly jib?: "fitted" | "none";

    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The dinghy of {@link create} as a part, with the sites and controls of {@link Affordance}.
   * Its port `base` is amidships on the waterline, `boardHead` on top of the daggerboard and
   * `jibClew` at the free corner of the jib. The line `mainSheetReturn` runs from the moving
   * clew to the block, where the free tail begins.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDinghyPart(params);
  }
}
