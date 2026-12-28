import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSeatbeltTonguePart } from "../../../internal/part-templates/wheel-service/declareSeatbeltTonguePart";
import { SEATBELT_TONGUE_COLORS } from "../../../internal/seatbelt-tongue/SEATBELT_TONGUE_COLORS";
import { SEATBELT_TONGUE_REFERENCE } from "../../../internal/seatbelt-tongue/SEATBELT_TONGUE_REFERENCE";
import { SEATBELT_TONGUE_UNITS } from "../../../internal/seatbelt-tongue/SEATBELT_TONGUE_UNITS";
import { createSeatbeltTongueArchetype } from "../../../internal/seatbelt-tongue/createSeatbeltTongueArchetype";
import { dressSeatbeltTongue } from "../../../internal/vehicle-detail/dressSeatbeltTongue";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the tongue of a car's seat belt. */
export namespace AutoMovieArchetypeSeatbeltTongue {
  /**
   * Declare the metal tongue a hand carries from its rest to a buckle.
   *
   * The plate stands in the X-Y plane with its blade down. The origin is the
   * shoulder that stops on the buckle's mouth. In a car with a cockpit, mount
   * `mouth` on `<seat>SeatbeltTongue` while the belt is stowed and `tip` on
   * `<seat>SeatbeltBuckle` once it is latched. The webbing is not part of this
   * model: a movement line runs through `mouth`.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeSeatbeltTongue.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSeatbeltTongue.Affordance,
    AutoMovieArchetypeSeatbeltTongue.Dimension
  > {
    return dressSeatbeltTongue(
      createSeatbeltTongueArchetype(params, seed),
      detail,
    );
  }

  /**
   * Places on the tongue:
   *
   * - `grip`: the moulded head between thumb and finger, `+Y` out of its face
   *   and `+X` up toward the slot.
   * - `mouth`: the middle of the opening the webbing runs through, `+Y` out of
   *   the plate and `+X` away from the blade.
   * - `tip`: the shoulder over the blade, which meets a buckle's mouth, `+Y`
   *   away from the blade and `+X` through the plate.
   */
  export type Affordance = "grip" | "mouth" | "tip";

  /**
   * What the author states, and the plate's steel round its two openings, which
   * has estimated defaults.
   */
  export type Dimension = StatedDimension | PlateDimension;

  /**
   * The plate round its openings, metres; `REFERENCE` holds when absent:
   *
   * - `slotRib`: the steel above the slot, and between the slot and the grip.
   * - `windowWidth`, `windowHeight`: the window in the blade that a buckle's catch
   *   enters.
   * - `windowRib`: the steel between that window and the blade's end.
   */
  export type PlateDimension =
    | "slotRib"
    | "windowWidth"
    | "windowHeight"
    | "windowRib";

  /**
   * The measurements, metres except `mass` in kilograms: the head's `width`,
   * the plate's `thickness`, the slot's, the blade's and the grip's sizes, and
   * the `mass` of the whole tongue.
   */
  export type StatedDimension =
    | "width"
    | "thickness"
    | "slotWidth"
    | "slotHeight"
    | "bladeWidth"
    | "bladeLength"
    | "gripHeight"
    | "gripThickness"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends
      Record<StatedDimension, number>,
      Partial<Record<PlateDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `seatbeltTongue`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a color of its own: the steel `plate` and the moulded `grip`. */
  export type Colored = keyof typeof SEATBELT_TONGUE_COLORS;

  /** The authored colors of a tongue whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SEATBELT_TONGUE_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SEATBELT_TONGUE_UNITS;

  /**
   * One tongue whose blade fits the buckles of `AutoMovieArchetypeCar`. Its
   * sizes are estimates.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SEATBELT_TONGUE_REFERENCE;

  /** Sizes that differ from {@link REFERENCE}, each a number or a relation of drawn sizes. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** High-detail forms in the frames of the solids, by `body-plate` and `body-grip`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The same tongue as a part, which joins a buckle by its port `tip` or a rest by `mouth`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSeatbeltTonguePart(params);
  }
}
