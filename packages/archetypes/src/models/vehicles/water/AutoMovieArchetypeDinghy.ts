import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { DINGHY_BANDS } from "../../../internal/watercraft-geometry/DINGHY_BANDS";
import { DINGHY_EXTENSION } from "../../../internal/watercraft-geometry/DINGHY_EXTENSION";
import { DINGHY_REFERENCE } from "../../../internal/watercraft-geometry/DINGHY_REFERENCE";
import { DINGHY_UNITS } from "../../../internal/watercraft-geometry/DINGHY_UNITS";
import { createDinghyArchetype } from "../../../internal/watercraft-geometry/createDinghyArchetype";

/** The canonical producer and authoring contract for a sailing dinghy. */
export namespace AutoMovieArchetypeDinghy {
  /**
   * Build a two-person sailing dinghy with an open footwell.
   *
   * The bow points along local `+Z` and the waterline is `Y = 0`. `helmDeck`
   * lies aft of `crewDeck`. `boom` moves the sail and its `clew`. The sheet
   * runs via `sheetBlock` to the `mainSheet` hand site, which rides the sheet
   * swing and lift. `rudder` moves the blade and tiller, and the `tiller` hand
   * site rides the extension's swing and lift. `daggerboard` raises the board
   * through its case and `jib` swings the foresail about the forestay.
   *
   * The hull envelope and mainsail area are the Feva Mk2's until stated. Every
   * other size is authored and may be stated too. The sails are flat panels, and
   * the jib's own sheets are left out.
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
   * - `helmDeck`, `crewDeck`: the cockpit floor's two stands, the helm's 0.3 m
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
    | "helmDeck"
    | "crewDeck"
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
  /** Authored length of the tiller extension from its joint to its tip, metres. */
  export const EXTENSION: number = DINGHY_EXTENSION;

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
    extends Partial<Record<Exclude<Dimension, "luff" | "mass">, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Complete rigged dinghy mass, kilograms. */
    mass: number;

    /** Whether the boat carries its jib; `fitted` when absent. */
    jib?: "fitted" | "none";

    /** Scene subject ID. Defaults to `dinghy`. */
    id?: string;
  }

  /** The authored size of each part whose maker publishes none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    DINGHY_REFERENCE;
  /** Units of fixed reference, authored and derived dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DINGHY_UNITS;
  /** The hull envelope and mainsail area of the RS Feva Mk2 specifications, for a boat that states none. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    DINGHY_BANDS;
}
