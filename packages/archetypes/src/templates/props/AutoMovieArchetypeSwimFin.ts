import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelYieldSheet, IAutoMoviePartAssembly } from "@automovie/interface";
import { SWIM_FIN_COLORS } from "../../internal/templates/props-equipment/wearable-geometry/SWIM_FIN_COLORS";
import { SWIM_FIN_REFERENCE } from "../../internal/templates/props-equipment/wearable-geometry/SWIM_FIN_REFERENCE";
import { SWIM_FIN_UNITS } from "../../internal/templates/props-equipment/wearable-geometry/SWIM_FIN_UNITS";
import { declareSwimFinPart } from "../../internal/templates/props-equipment/wearable-geometry/declareSwimFinPart";

/** Declares a rubber swimming fin that holds the whole foot. */
export namespace AutoMovieArchetypeSwimFin {

  /* The swim fin's dimensions and socket. */
  /**
   * `wear` mounts the pocket at the ankle. `blade` is the upper blade face.
   * `mouth` is where the foot goes in under the roof, `+Y` back out of it.
   * `root` is the blade's end that grows out of the pocket's toe.
   */
  export type Affordance = "wear" | "blade" | "mouth" | "root";

  /** Blade length and width in metres and the mass of one fin in kilograms. */
  export type BladeDimension = "length" | "width" | "mass";

  /**
   * The rest of the fin, metres:
   *
   * - `bladeThickness`: the blade's.
   * - `footLength`, `footWidth`, `footHeight`: the inside of the foot pocket.
   * - `wall`: the pocket's rubber.
   * - `heelReach`: from the origin back to the inside of the heel wall.
   * - `ankleReach`: from the inside of the heel wall forward to the ankle.
   * - `roofLength`: the roof over the foot, from the toes back; half of
   *   `footLength` when omitted.
   * - `counterHeight`: the wall behind the heel; 0.6 of `footHeight` when omitted.
   */
  export type ShapeDimension = keyof IReference | "roofLength" | "counterHeight";

  /** Every dimension of a fin. */
  export type Dimension = BladeDimension | ShapeDimension;

  /** The sizes in metres that an estimate fills where none is stated. */
  export type IReference = Readonly<
    Record<
      | "bladeThickness"
      | "footLength"
      | "footWidth"
      | "footHeight"
      | "wall"
      | "heelReach"
      | "ankleReach",
      number
    >
  >;

  /**
   * One complete layout for display and for callers without a measured
   * swimming fin. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<BladeDimension | keyof IReference, number>
  > = {
    ...SWIM_FIN_REFERENCE,
    length: 0.375,
    width: 0.2,
    mass: 0.8,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `pocket`: the foot pocket.
   * - `blade`: the blade.
   */
  export type Colored = "pocket" | "blade";

  /** The authored colors of a swimming fin whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SWIM_FIN_COLORS;

  /** Source location, optional scene ID and positive fin dimensions. */
  export interface IParams
    extends
      Record<BladeDimension, number>,
      Partial<Record<ShapeDimension, number>>,
      Readonly<Partial<Record<"detail", "low" | "high">>> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject ID. Defaults to `swimFin`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the blade's rubber; absent, the blade is stiff. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SWIM_FIN_UNITS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a swimming fin is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured blade rubber bending; stiff when absent. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** Mass of one fin, kilograms. */
    readonly kg?: number;
  }

  /** Declare a full-foot rubber swimming fin standing on `y = 0` with `wear`, `blade`, `mouth` and `root`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSwimFinPart(params, REFERENCE);
  }
}
