import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SWING_UNITS } from "../../../internal/mounted-fixtures/SWING_UNITS";
import { createSwingArchetype } from "../../../internal/mounted-fixtures/createSwingArchetype";
import { declareSwingSeat } from "../../../internal/mounted-fixtures/declareSwingSeat";

/** Constructs the swing archetype from its recipe. */
export namespace AutoMovieArchetypeSwing {
  /**
   * A playground swing: a crossbeam on two posts and a seat hung on two chains
   * from the beam's pivot axis.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`; the seat hangs below it and swings in the `y`-`z` plane. This
   * model draws the fixed frame. The seat with its chains is a separate rigid
   * model, `AutoMovieArchetypeSwing.seat`, whose origin is the pivot, so a
   * rotation of its frame about the pivot axis swings it.
   *
   * @param params Every dimension of the frame and the seat.
   * @returns The fixed frame declaration.
   */
  export function create(
    params: AutoMovieArchetypeSwing.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSwing.Affordance,
    AutoMovieArchetypeSwing.Dimension
  > {
    return createSwingArchetype(params);
  }

  /* The swing's dimensions and its hanging seat. */
  /**
   * The frame's affordance ids `leftHanger` and `rightHanger`: where the seat's
   * chains hang on the beam's axis, on `+X` and `-X`. The ground under the beam
   * is the place's.
   */
  export type Affordance = "leftHanger" | "rightHanger";

  /**
   * The height of the beam's axis (`pivot`), the seat's top above the ground
   * (`clearance`), the seat's `seatWidth`, `seatDepth` and `thickness`, its
   * `chainDiameter`, the middle of a hand's hold above the seat (`grip`) and the
   * `gripLength` it takes, the distance from a seat's edge to its post's axis
   * (`sideAllowance`), `postDiameter` and `beamDiameter`, metres, and the
   * frame's own `mass`, kilograms.
   */
  export type Dimension =
    | "pivot"
    | "clearance"
    | "seatWidth"
    | "seatDepth"
    | "thickness"
    | "chainDiameter"
    | "grip"
    | "gripLength"
    | "sideAllowance"
    | "postDiameter"
    | "beamDiameter"
    | "mass";

  /**
   * The hanging seat's affordance ids, in the seat's own frame, whose origin is
   * the pivot:
   *
   * - `seat`: the sitting surface, `length` below the pivot, an unrotated seat
   *   frame at its front edge on `+Z`, `seatWidth` wide and `seatDepth` deep.
   * - `leftChain`, `rightChain`: where the seated rider holds the chains on `+X`
   *   and `-X`, the swing's `grip` above the seat. Each is a handle a
   *   hand grips in a power grip round the chain, with `+X` up the chain and
   *   `+Y` along `-Z`; any turn about it is the same grasp.
   */
  export type SeatAffordance = "seat" | "leftChain" | "rightChain";

  /** Dimensions of the seat assembly, including the derived suspension length. */
  export type SeatDimension = "pivot" | "clearance" | "length" | "width" | "depth" | "mass" | "grip" | "gripLength" | "thickness" | "chainDiameter";

  /** The installation and its separate moving assembly, metres and kilograms. */
  export interface IParams extends Readonly<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `swing` when omitted. */
    id?: string;

    /** The hanging seat's mass with its chains, kilograms. */
    seatMass: number;
  }

  /** Units of the installed frame. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SWING_UNITS;

  /** The moving assembly at rest, relative to the frame's pivot. */
  export function seat(
    params: IParams,
  ): IAutoMovieModelDeclaration<SeatAffordance, SeatDimension> {
    return declareSwingSeat(params);
  }
}
