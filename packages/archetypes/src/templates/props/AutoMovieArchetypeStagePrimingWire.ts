import { STAGE_PRIMING_WIRE_REFERENCE } from "../../internal/templates/props-equipment/stage-prop-parts/STAGE_PRIMING_WIRE_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";
import { HAND_TOOL_DRAW_UNITS } from "../../internal/templates/props-equipment/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { IHandToolDrawParams } from "../../internal/templates/props-equipment/hand-tool-geometry/IHandToolDrawParams";
import { PRIMING_WIRE_BANDS } from "../../internal/templates/props-equipment/hand-tool-geometry/PRIMING_WIRE_BANDS";
import { STAGE_PRIMING_WIRE_COLORS } from "../../internal/templates/props-equipment/hand-tool-geometry/STAGE_PRIMING_WIRE_COLORS";
import { declareStagePrimingWirePart } from "../../internal/templates/props-equipment/stage-prop-parts/declareStagePrimingWirePart";

/** An inert priming wire of a field gun. */
export namespace AutoMovieArchetypeStagePrimingWire {

  /**
   * The affordance ids. The wire stands along `+Y` with its ring at the bottom:
   *
   * - `grip`: the ring's centre, a handle a finger and thumb pinch in a precision
   *   grip across the wire, the ring's diameter long. Its `+Y` points along
   *   `+X` and its `+X` up; the grasp repeats after half a turn.
   * - `face`: the stem's point at the wire's `length`, an unrotated working
   *   surface whose `+Y` runs out along the stem, pushed through a vent to
   *   prick the cartridge.
   */
  export type Affordance = "face" | "grip";

  /**
   * The overall `length`, the `wire`'s thickness, the `ring` across and the
   * sharpened `pointLength` in metres, and the `mass` in kilograms.
   */
  export type Dimension = "length" | "wire" | "ring" | "pointLength" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /** The published figures of a priming wire. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = PRIMING_WIRE_BANDS;

  /** The scene id, the dimensions to fix and the colors. */
  export type IParams = Omit<Extract<IHandToolDrawParams, { kind: "primingWire" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /** What has a color of its own: the `wire`, ring and stem. */
  export type Colored = "wire";

  /** The authored colors of an implement whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_PRIMING_WIRE_COLORS;

  /**
   * Reference mass in kilograms, for display and for callers without a weighed
   * priming wire.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = STAGE_PRIMING_WIRE_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a priming wire is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the priming wire, kilograms. */
    readonly kg?: number;
  }

  /** Declare a priming wire standing along `+Y` with `grip` on its ring and `face` at its point. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStagePrimingWirePart(params);
  }
}
