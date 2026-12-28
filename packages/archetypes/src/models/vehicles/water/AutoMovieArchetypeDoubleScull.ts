import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareDoubleScullPart } from "../../../internal/part-templates/water/declareDoubleScullPart";

import { DOUBLE_SCULL_BANDS } from "../../../internal/watercraft-geometry/DOUBLE_SCULL_BANDS";
import { DOUBLE_SCULL_BUILD } from "../../../internal/watercraft-geometry/DOUBLE_SCULL_BUILD";
import { DOUBLE_SCULL_COLORS } from "../../../internal/watercraft-geometry/DOUBLE_SCULL_COLORS";
import { DOUBLE_SCULL_REFERENCE } from "../../../internal/watercraft-geometry/DOUBLE_SCULL_REFERENCE";
import { DOUBLE_SCULL_UNITS } from "../../../internal/watercraft-geometry/DOUBLE_SCULL_UNITS";
import { createDoubleScullArchetype } from "../../../internal/watercraft-geometry/createDoubleScullArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a racing shell for two rowers with two sculls each. */
export namespace AutoMovieArchetypeDoubleScull {
  /**
   * Build a two-station racing shell with four articulated sculls.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`. The
   * rowers face aft. Each seat slides towards the bow from its catch position.
   * Separate sweep and dip joints carry the corresponding oar's handle and
   * blade tip. The locks stand at the height of work above the seat, the left a
   * step above the right. At rest the left scull lies raised until its handle
   * crosses over the right one.
   *
   * The hull's length and beam and a scull's length and weight are one read
   * shell's and scull's until stated. Every other size is an estimate and may
   * be stated too. A blade is a flat plate, and each rigger is two stays.
   *
   * @param params Source location, optional scene ID and any size in metres,
   *   kilograms or degrees.
   * @param seed Optional seed for the factory; the published figures are single.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeDoubleScull.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDoubleScull.Affordance,
    AutoMovieArchetypeDoubleScull.Dimension
  > {
    return createDoubleScullArchetype(params, seed);
  }

  /* The hull's measures and the station contact ids. */
  /** Station prefix. `bow` is forward and `stroke` is aft. */
  export type Station = "bow" | "stroke";
  /** Side suffix from the aft-facing rower's point of view. */
  export type Side = "Left" | "Right";
  /**
   * The affordance ids, each prefixed by its `Station` (`bow` or `stroke`) and,
   * for the oars and feet, its `Side` (`Left` or `Right` from the aft-facing
   * rower's point of view). The bow points along `+Z`:
   *
   * - `bowSlide`, `strokeSlide`: each seat's slide on its rails, a slider whose
   *   travel moves the seat up to 0.48 m along `+Z`, toward the bow, from its
   *   catch position.
   * - `bowSeat`, `strokeSeat`: each sliding seat, facing aft, riding its slide.
   * - `bowLeftFoot` and the like: each footplate's surface, tilted back toward
   *   the rower, where one foot pushes.
   * - `bowLeftSweep` and the like: each oar's sweep about its lock's upright, a
   *   wheel turning up to 60 degrees to either side.
   * - `bowLeftDip` and the like: each oar's dip about a level axis at the lock,
   *   up to 15 degrees one way and 20 the other, riding its sweep; it carries
   *   the oar's grip, shaft and feather joint.
   * - `bowLeftFeather` and the like: a quarter turn about the loom from
   *   the upright drive blade to the flat recovery blade.
   * - `bowLeftGrip` and the like: each oar's handle, a handle one hand holds in
   *   a power grip round its 34 mm, riding its dip; any turn about it is the
   *   same grasp.
   * - `bowLeftTip` and the like: each blade's outer end, a surface 0.22 m
   *   deep whose `+Y` points out along the oar, riding its feather joint.
   */
  export type Affordance =
    | `${Station}${"Seat" | "Slide"}`
    | `${Station}${Side}${"Foot" | "Grip" | "Sweep" | "Dip" | "Feather" | "Tip"}`;
  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `beam`: the hull's, the beam at the water; `rim`, `draft`: its
   *   gunwale over the water and its bottom under it; `wall`: its thickness;
   *   `finDepth`, `finLength`: the fin's.
   * - `mass`: the rigged shell with its four sculls, kilograms; `hullMass`,
   *   `oarMass`: the shell and one scull. State the whole or the shell, not both.
   * - `bowAhead`, `strokeAstern`: the two seats at the catch from the middle.
   * - `seatHeight`: the seats' tops over the water; `seatDepth`, `seatWidth`:
   *   theirs; `slideTravel`: their way along the rails.
   * - `plateWidth`, `plateDepth`, `plateSpacing`: a footplate and the distance
   *   between the two middles; `plateTilt`: its slope, degrees; `heelAstern`,
   *   `heelDrop`: its heel from the seat at the catch, astern and down.
   * - `span`: between a sculler's two locks; `workHeight`: the right lock over the
   *   seat; `workStep`: the left lock over the right one; `lockAstern`: both from
   *   the seat at the catch.
   * - `handleStep`: the left handle's middle over the right one's where they cross
   *   at rest.
   * - `oarLength`, `oarInboard`: a scull and its part inboard of the lock; `loom`:
   *   its shaft's diameter; `gripLength`, `gripDiameter`: its handle.
   * - `bladeLength`, `bladeWidth`, `bladeThickness`: a blade.
   * - `oarSweep`: a scull's turn to either side; `oarRaise`, `oarLower`: how far
   *   its blade goes up and down from rest, degrees.
   */
  export type Dimension =
    | "length"
    | "beam"
    | "oarLength"
    | "mass"
    | "hullMass"
    | "oarMass"
    | "rim"
    | "draft"
    | "wall"
    | "finDepth"
    | "finLength"
    | "bowAhead"
    | "strokeAstern"
    | "seatHeight"
    | "seatDepth"
    | "seatWidth"
    | "slideTravel"
    | "plateWidth"
    | "plateDepth"
    | "plateTilt"
    | "plateSpacing"
    | "heelAstern"
    | "heelDrop"
    | "span"
    | "workHeight"
    | "workStep"
    | "lockAstern"
    | "handleStep"
    | "oarInboard"
    | "loom"
    | "gripLength"
    | "gripDiameter"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "oarSweep"
    | "oarRaise"
    | "oarLower";
  /** Source location, optional scene ID and any of the sizes. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;
    /** Scene subject ID. Defaults to `doubleScull`. */
    id?: string;
  }

  /** The estimated size of each part that neither read sheet publishes. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    DOUBLE_SCULL_REFERENCE;
  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DOUBLE_SCULL_UNITS;
  /** The read shell's length and beam and the read scull's length and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    DOUBLE_SCULL_BANDS;

  /** How a double scull is made. A share is of the size that its text names. */
  export interface IBuild {
    /** How far the open middle reaches to either side of the boat's middle, of the length. */
    cockpit: number;

    /** The section between the cockpit and the stern. */
    aft: IQuarter;

    /** The section between the cockpit and the bow. */
    fore: IQuarter;

    /** The posts at both ends. */
    post: IPost;

    /** The shape of every section. */
    section: ISection;

    /** Thickness of the fin, metres. */
    fin: number;

    /** What a sculler sits on and pushes against. */
    place: IPlace;

    /** The two stays that carry a lock. */
    rigger: IRigger;

  }

  /** A section between the cockpit and an end. */
  export interface IQuarter {
    /** How far it lies from the boat's middle, of the length. */
    along: number;

    /** Half its width at the chine, of the beam. */
    half: number;

    /** Depth of its bottom, of the draft. */
    keel: number;
  }

  /** The posts at both ends. */
  export interface IPost {
    /** Half their width at the chine, metres. */
    half: number;

    /** Height of their foot over the water, of the rim's. */
    keel: number;

    /** Height of their chine over the water, of the rim's. */
    chine: number;
  }

  /** The shape of every section. */
  export interface ISection {
    /** Half width at the gunwale, of that at the chine. */
    rim: number;

    /** Half width of the flat bottom, of that at the chine. */
    flat: number;

    /** Half width of the inner face, of the outer one. */
    inner: number;
  }

  /** What a sculler sits on and pushes against. */
  export interface IPlace {
    /** Thickness of the seat, metres. */
    seat: number;

    /** Width of a rail, metres. */
    railWide: number;

    /** Height of a rail, metres. */
    railHigh: number;

    /** Between the middles of both rails, metres. */
    railsApart: number;

    /** Thickness of a footplate, metres. */
    plate: number;

    /** Diameter of the bar behind the footplates, metres. */
    bar: number;
  }

  /** The two stays that carry a lock. */
  export interface IRigger {
    /** How far under the scull they meet, metres. */
    under: number;

    /** Where the fore one stands on the gunwale, ahead of the seat at the catch, metres. */
    fore: number;

    /** Where the hind one stands there, behind the seat at the catch, metres. */
    aft: number;

    /** Diameter of a stay, metres. */
    thick: number;

    /** Diameter of the lock's horns, metres. */
    lock: number;

    /** Diameter of the lock's shank, metres. */
    shank: number;
  }

  /**
   * What has a color of its own:
   *
   * - `hull`: the shell.
   * - `deck`: the decks and the blades.
   * - `carbon`: the sculls, the riggers, the seats, the footplates and the fin.
   * - `board`: the boards under the seats.
   */
  export type Colored = keyof typeof DOUBLE_SCULL_COLORS;

  /** The authored colors of a double scull whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DOUBLE_SCULL_COLORS;

  /**
   * The making of a double scull whose author states none. The sizes are
   * estimates that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = DOUBLE_SCULL_BUILD;

  /**
   * The sizes that differ from {@link BANDS} and {@link REFERENCE}. An author who states `mass`
   * leaves the shell what the four sculls do not weigh of it, and `hullMass` is not read.
   */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The rigged shell of {@link create} as a part, with the sites and controls of
   * {@link Affordance}. Its port `base` is amidships on the waterline.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDoubleScullPart(params);
  }
}
