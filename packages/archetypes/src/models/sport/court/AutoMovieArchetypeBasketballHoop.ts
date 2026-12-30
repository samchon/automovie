import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareBasketballHoopPart } from "../../../internal/sport-parts/declareBasketballHoopPart";
import{ BASKETBALL_HOOP_BANDS } from "../../../internal/field-and-court/BASKETBALL_HOOP_BANDS";
import { BASKETBALL_HOOP_UNITS } from "../../../internal/field-and-court/BASKETBALL_HOOP_UNITS";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import { createBasketballHoopArchetype } from "../../../internal/field-and-court/createBasketballHoopArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFieldGoal } from "../field/AutoMovieArchetypeFieldGoal";

/** A basketball hoop: a backboard with its ring and net, on a wall or a pole. */
export namespace AutoMovieArchetypeBasketballHoop {
  /**
   * A basketball hoop with a rim bar and backboard surface.
   *
   * The backboard faces +Z at the goal plane and the rim projects toward the
   * court, a net hanging under it. Mount the board on a wall in the scene, or ask
   * for its `pole`. The net hangs still and lets the ball fall through; with a measured
   * `mesh` it hangs limp from the ring, and the ball pushes it out.
   *
   * Use `detail: "high"` for the board's frame with the shooter's square and a capped pole.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBasketballHoop.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBasketballHoop.Affordance,
    AutoMovieArchetypeBasketballHoop.Dimension
  > {
    const { detail, ...hoop } = params;
    return dressModel(
      createBasketballHoopArchetype(hoop, seed),
      detail,
      COURT_DRESSES.basketballHoop,
    );
  }

  /**
   * The sizes, metres unless stated:
   *
   * - `width`, `board`, `thickness`: the backboard's width, height and thickness.
   * - `height`: the ring's top over the floor.
   * - `ring`, `bar`: the ring's inside diameter and its metal's.
   * - `offset`: the ring's nearest point from the backboard.
   * - `mass`: the whole hoop's, kilograms.
   */
  export type Dimension = Size | "rimRadius" | "mouthRadius" | "halfSector"
    | "rimEdge" | "rimNear" | "mouthEdge" | "mouthNear";

  type Size =
    | "bar"
    | "board"
    | "height"
    | "mass"
    | "offset"
    | "ring"
    | "thickness"
    | "width";

  /**
   * The affordance ids:
   *
   * - `board`: the backboard's front face, the plane `Z = 0`, centred across the
   *   board and halfway up it. Its `+Y` points out of the face along `+Z` and
   *   its `+X` along the model's `+X`; the contact is the board's `width`
   *   across and its height (`board`) deep.
   * - `rimGrip`: the ring's front, the point farthest from the backboard, a bar a
   *   hand hangs from in a hook grip. Its frame sits on the metal's axis with
   *   `+X` along the tangent there and `+Y` along `+Z`, away from the board.
   *   The bar is one of the ring's 16 straight rods long, and the hand wraps
   *   the metal's diameter (`bar`).
   * - `leftRimGrip`, `rightRimGrip`: two more places on the ring, `hold` degrees round
   *   from the front on `+X` and `-X`; a performer facing the board has
   *   `leftRimGrip` at the right hand. Each frame sits on the
   *   metal's axis with `+Y` out from the ring's centre and `+X` along the
   *   tangent, and each bar is a rod long, as `rimGrip`.
   * - `rimMouth`: the ring's circular opening a ball scores through, its frame
   *   at the ring's centre on the metal's axis with `+Y` up and its radius the
   *   ring's inside radius.
   * - `Hem`, with a measured `mesh` only: where the net hangs from the ring, `loop0`
   *   at its front and on round it.
   */
  export type Affordance =
    | "board"
    | "rimGrip"
    | "leftRimGrip"
    | "rightRimGrip"
    | "rimMouth"
    | Hem;

  /** Where one loop of the net hangs from the ring. */
  export type Hem = `loop${number}`;

  /** What was measured of a net that hangs limp from the ring. */
  export interface IMesh extends Pick<
    AutoMovieArchetypeFieldGoal.IMesh,
    "fabric" | "source"
  > {
    /**
     * Mass of the whole net, kilograms.
     *
     * @exclusiveMinimum 0
     */
    mass: number;
  }

  /** The net under the ring. */
  export interface IBasket {
    /** How many loops hold it round the ring, at least three. */
    loops: number;

    /** Its length down its side and the width of its lower mouth, metres. */
    length: number;
    mouth: number;

    /** The width of a mesh and of its twine, metres. */
    pitch: number;
    twine: number;
  }

  /** The pole a board stands on. */
  export interface IPole {
    /** Its radius and that of the arm to the board, metres. */
    radius: number;

    /** From the board's face back to the pole's middle, metres. */
    behind: number;
  }

  /** What the author states beside the sizes. */
  export interface IOwn {
    /**
     * How far round the ring from its front `leftRimGrip` and `rightRimGrip` lie,
     * degrees; 45 when absent. The ring is sixteen straight rods, so a multiple of 22.5
     * takes one at its middle.
     */
    hold?: number;

    /** The board's lower edge below the ring's top, metres; the rules' 0.15 when absent. */
    drop?: number;

    /** Sizes in place of the estimated net, or `null` for a bare ring. */
    basket?: Partial<IBasket> | null;

    /** What was measured of the net. Absent, it hangs still. */
    mesh?: IMesh;

    /** The pole behind the board; none when absent. */
    pole?: IPole;
  }

  /** The identifier and overrides that apply to this profile. */
  export type IParams = IOwn & AutoMovieArchetypeDetail.IOptions & {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "board" | "ring" | "net" | "pole",
      string
    >>>;

    /** The model's id, unique in a scene; `basketballHoop` when absent. */
    id?: string;
    mass: number;

    /**
     * `published`, the rules' board and ring, when absent; a `specimen` is a hoop
     * for a yard or for children, whose sizes the author states.
     */
    sizes?: "published" | "specimen";
  } & Partial<Record<Size, number>>;

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BASKETBALL_HOOP_UNITS;

  /** The sizes the rules give. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    BASKETBALL_HOOP_BANDS;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 40 } as const;

  /** A basketball hoop as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Size, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly hold?: PartMeasure;
    readonly drop?: PartMeasure;
    readonly basket?: Partial<IBasket> | null;
    readonly pole?: Readonly<{ readonly radius: PartMeasure; readonly behind: PartMeasure }>;
    readonly hemLoops?: boolean;
    readonly colors?: Readonly<Partial<Record<"board" | "ring" | "net" | "pole", string>>>;
  }

  /**
   * Declare a basketball hoop as one part with its backboard at `z = 0` facing `+Z`.
   *
   * Exposes `board`, `rimMouth`, `rimGrip`, `leftRimGrip`, `rightRimGrip` and optional `loop*` sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBasketballHoopPart(params);
  }
}
