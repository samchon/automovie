import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareKayakPart } from "../../../internal/part-templates/water/declareKayakPart";
import { KAYAK_BANDS } from "../../../internal/watercraft-geometry/KAYAK_BANDS";
import { KAYAK_BUILD } from "../../../internal/watercraft-geometry/KAYAK_BUILD";
import { KAYAK_COLORS } from "../../../internal/watercraft-geometry/KAYAK_COLORS";
import { KAYAK_REFERENCE } from "../../../internal/watercraft-geometry/KAYAK_REFERENCE";
import { KAYAK_UNITS } from "../../../internal/watercraft-geometry/KAYAK_UNITS";
import { createKayakArchetype } from "../../../internal/watercraft-geometry/createKayakArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a kayak with an open cockpit. */
export namespace AutoMovieArchetypeKayak {
  /**
   * Build a sit-inside kayak with an open cockpit and footbraces on rails.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`. The
   * `seat` faces the bow. `leftFoot` is on `+X` and `rightFoot` on `-X`, both
   * tilted inside the cockpit, and each slides along the hull's side to the
   * paddler's leg. The kayak has no rudder.
   *
   * The hull, the cockpit and the mass are the Pungo 120's until stated. Every
   * other size is an estimate and may be stated too.
   *
   * @param params Source location, optional scene ID and any size, in metres,
   *   kilograms or degrees as listed in {@link UNITS}.
   * @param seed Optional seed for the factory; the published figures are single.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeKayak.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKayak.Affordance,
    AutoMovieArchetypeKayak.Dimension
  > {
    return createKayakArchetype(params, seed);
  }

  /**
   * The affordance ids. The bow points along `+Z`:
   *
   * - `seat`: the cockpit's seat, an unrotated seat frame at its front edge
   *   facing the bow, where the paddler sits.
   * - `leftFoot`, `rightFoot`: the footbrace faces on `+X` and `-X`, `footAhead`
   *   of the middle, each tilted back by `plateTilt` toward the paddler so its
   *   `+Y` points at the sole; the paddler's feet push on them (see `Brace`).
   * - `leftFootSlide`, `rightFootSlide`: each footbrace's slider along the hull's
   *   side, `footTravel` toward the bow and as far back.
   */
  export type Affordance = "seat" | Brace | `${Brace}Slide`;

  /** Foot contact faces. `leftFoot` is on local `+X` and `rightFoot` on `-X`. */
  export type Brace = "leftFoot" | "rightFoot";
  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `beam`, `depth`: the hull's; `draft`: its bottom under the water;
   *   `wall`: its thickness; `mass`: the bare hull, kilograms.
   * - `cockpitLength`, `cockpitWidth`: the opening; `coaming`: its rim's diameter.
   * - `seatWidth`, `seatDepth`: the seat, whose width follows the flat of the
   *   bottom until stated; `seatHeight`: its top over the hull's bottom;
   *   `seatAstern`: its middle behind the boat's; `backHeight`: its back.
   * - `footAhead`, `footHeight`: a footbrace's middle ahead of the boat's and over
   *   the hull's bottom; `footSpacing`: between the two, which follows the beam
   *   until stated; `footTravel`: its slide to either end.
   * - `plateWidth`, `plateHeight`: a footbrace's plate; `plateTilt`: its turn back
   *   from level, degrees.
   */
  export type Dimension =
    | "length"
    | "beam"
    | "depth"
    | "cockpitLength"
    | "cockpitWidth"
    | "mass"
    | "draft"
    | "wall"
    | "coaming"
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "seatAstern"
    | "backHeight"
    | "footAhead"
    | "footHeight"
    | "footSpacing"
    | "footTravel"
    | "plateWidth"
    | "plateHeight"
    | "plateTilt";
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
    /** Scene subject ID. Defaults to `kayak`. */
    id?: string;
  }
  /** The estimated size of each part whose maker publishes none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    KAYAK_REFERENCE;
  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KAYAK_UNITS;
  /** The Pungo 120's envelope, cockpit opening and bare hull mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    KAYAK_BANDS;

  /** How a kayak is made. A share is of the size that its text names. */
  export interface IBuild {
    /** The hull's hind end. */
    stern: IEnd;

    /** The section between the hind end and the cockpit. */
    aft: IQuarter;

    /** The hull at the cockpit, which has its full beam beside the opening. */
    cockpit: ICockpit;

    /** The section between the cockpit and the fore end. */
    fore: IQuarter;

    /** The hull's fore end. */
    bow: IEnd;

    /** The shape of every section. */
    section: ISection;

    /** The seat's back. */
    back: IBack;

    /** The footbraces. */
    brace: IBrace;

  }

  /** An end of the hull. */
  export interface IEnd {
    /** Half its width, metres. */
    half: number;

    /** Its height under the rim, metres. */
    high: number;
  }

  /** A section between an end and the cockpit. */
  export interface IQuarter {
    /** Where it lies, of the way from the boat's middle to the end. */
    along: number;

    /** Half its width, of the beam. */
    half: number;

    /** Depth of its bottom, of the draft. */
    keel: number;
  }

  /** The hull at the cockpit, which has its full beam beside the opening. */
  export interface ICockpit {
    /** Half the hull's width at its hind end, of the beam. */
    aft: number;

    /** Half the hull's width at its fore end, of the beam. */
    fore: number;

    /** How far the opening keeps its width, of the way from its middle to its ends. */
    straight: number;
  }

  /** The shape of every section. */
  export interface ISection {
    /** Half width at the rim, of that at the chine. */
    rim: number;

    /** Half width of the flat bottom, of that at the chine. */
    flat: number;

    /** The chine from the water, of the bottom's height and of the rim's together. */
    chine: number;

    /** Half width of the inner face, of the outer one. */
    inner: number;
  }

  /** The seat's back. */
  export interface IBack {
    /** Its width, of the seat's. */
    wide: number;

    /** Its thickness, metres. */
    thick: number;

    /** How far its foot reaches into the seat, metres. */
    sunk: number;

    /** Its foot behind the seat's middle, of the seat's depth. */
    behind: number;

    /** Its lean backward, degrees. */
    recline: number;
  }

  /** The footbraces. */
  export interface IBrace {
    /** Thickness of a plate, metres. */
    thick: number;

    /** Diameter of a rail and of the arm its plate hangs on, metres. */
    rail: number;

    /** How far a rail runs past the plate's way at either end, metres. */
    spare: number;
  }

  /**
   * What has a color of its own: the `hull` with its decks, and the `fittings`,
   * which are the cockpit's rim, the seat and the footbraces.
   */
  export type Colored = keyof typeof KAYAK_COLORS;

  /** The authored colors of a kayak whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = KAYAK_COLORS;

  /**
   * The making of a kayak whose author states none. The sizes are estimates
   * that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = KAYAK_BUILD;

  /** The sizes that differ from {@link BANDS} and {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The kayak of {@link create} as a part, whose port `base` lies on the waterline amidships.
   * The controls `leftFootSlide` and `rightFootSlide` move the footbraces straight along it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKayakPart(params);
  }
}
