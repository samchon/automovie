import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSafePart } from "../../internal/part-templates/furniture/declareSafePart";
import { SAFE_BUILD } from "../../internal/storage-mechanisms/SAFE_BUILD";
import { SAFE_COLORS } from "../../internal/storage-mechanisms/SAFE_COLORS";
import { SAFE_REFERENCE } from "../../internal/storage-mechanisms/SAFE_REFERENCE";
import { SAFE_UNITS } from "../../internal/storage-mechanisms/SAFE_UNITS";
import { createSafeArchetype } from "../../internal/storage-mechanisms/createSafeArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs a hollow steel safe with a door, a lever and a dial. */
export namespace AutoMovieArchetypeSafe {
  /**
   * Build a steel safe with its back at model Z zero.
   *
   * The body is centred in X and rests on the floor. The front door fills the
   * opening between the two stiles and two horizontal rails, and behind it the
   * safe is hollow. The lever and the dial ride the door.
   *
   * Who opens it raises the channel `combination` above 0, throws the `handle`
   * and swings the `door`. The shut door is held until then. An open door moves
   * freely and is held again once it is shut with the handle level.
   *
   * @example
   *   const safe = AutoMovieArchetypeSafe.create({
   *     location,
   *     hinge: "right",
   *     shelves: 3,
   *   });
   *
   * @param params The hinge side, and optionally the object's ID, any size and
   *   a count of shelves. A size left out is that of `REFERENCE`.
   * @param seed Accepted as every family accepts one. No size is drawn.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeSafe.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSafe.Affordance,
    AutoMovieArchetypeSafe.Dimension
  > {
    return createSafeArchetype(params, seed);
  }

  /**
   * The affordance ids. The safe faces `+Z`:
   *
   * - `door`: the door's hinge on the chosen side of the opening, at the front
   *   and half way up. It opens toward `+Z` up to `swing`.
   * - `handle`: the lever, which lies level toward the hinge and goes down by
   *   `handleTurn` about its spindle.
   * - `dial`: the combination dial, which turns either way without a stop.
   * - `inside`: the bottom inside, where things are put.
   * - `shelf1` onward: the shelves from the lowest, where the author asks for
   *   some.
   * - `top`: the roof's upper face between the sides.
   */
  export type Affordance =
    | "door"
    | "handle"
    | "dial"
    | "inside"
    | "top"
    | `shelf${number}`;

  /**
   * The sizes of a safe, metres unless stated otherwise:
   *
   * - `height`, `width`, `depth`: the outside.
   * - `clearHeight`, `clearWidth`: the opening that the door fills.
   * - `door`: the door's thickness, which is also its frame's.
   * - `wall`: the thickness of the body's sides, back, bottom and roof.
   * - `shelfThickness`: of each shelf.
   * - `swing`: how far the door opens, degrees.
   * - `handleHeight`, `dialHeight`: the lever's and the dial's axes over the
   *   floor.
   * - `handleInset`: both axes from the door's free edge.
   * - `handleLength`, `handleDiameter`, `handleClearance`: the lever from its
   *   axis to its end, its thickness and its room before the door.
   * - `handleTurn`: how far the lever goes down, degrees.
   * - `dialDiameter`, `dialDepth`: the dial's own sizes.
   * - `mass`: the empty safe, kilograms.
   */
  export type Dimension =
    | "height"
    | "width"
    | "depth"
    | "clearHeight"
    | "clearWidth"
    | "door"
    | "wall"
    | "shelfThickness"
    | "swing"
    | "handleHeight"
    | "handleInset"
    | "handleLength"
    | "handleDiameter"
    | "handleClearance"
    | "handleTurn"
    | "dialHeight"
    | "dialDiameter"
    | "dialDepth"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the walls, the door's frame and the shelves.
   * - `door`: the door.
   * - `fittings`: the lever with its spindle, and the dial.
   */
  export type Colored = "body" | "door" | "fittings";

  /** The authored colors of a safe whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SAFE_COLORS;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SAFE_UNITS;

  /** Source location, the hinge side, and what the author states otherwise. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** `left` places the hinge on `-X` and `right` on `+X`. */
    hinge: "left" | "right";

    /**
     * Shelves inside, which share the height evenly.
     *
     * @default 0
     */
    shelves?: number;

    /** Scene object ID, defaulting to `safe`. */
    id?: string;

    /** How its lock is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The lock of a safe. */
  export interface IBuild {
    /**
     * The share of the lever's turn up to which the bolts still hold the door.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    release: number;
  }

  /** The estimated lock. */
  export const BUILD: Readonly<IBuild> = SAFE_BUILD;

  /**
   * The sizes until an author states others: AMSEC's BFX6030 outside, its
   * opening, door and weight, and estimates for the rest.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = SAFE_REFERENCE;

  /** What a safe part is made to: its hinge side and any size over those of {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "handleTurn">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** `left` places the hinge on `-X` and `right` on `+X`. Default `left`. */
    readonly hinge?: "left" | "right";

    /** Shelves inside, which share the height evenly. Default 0. */
    readonly shelves?: number;

    /** How far the lever goes down, degrees. */
    readonly handleTurn?: number;

    /** How its lock is made; what is absent is as in {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the empty safe, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a safe as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. `handleGrip` and `dialFace` are where a hand takes the lever and the dial.
   * Its `base` port is on the floor under the middle of its back.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSafePart(params);
  }
}
