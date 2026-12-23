import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createPenArchetype } from "../../../internal/handheld-accessories/createPenArchetype";

/** Constructs a pen with a precision grasp, an axial tip and an optional click button. */
export namespace AutoMovieArchetypePen {
  /**
   * Build a cylindrical pen with its base at Z zero and tip toward `+Z`.
   *
   * With `clickButton`, a button stands out of the base toward `-Z` and sinks
   * into the barrel. The barrel, the grasp and the tip stay where they are
   * without it.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypePen.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePen.Affordance,
    StationeryDrawDimension
  > {
    return createPenArchetype(params, seed);
  }

  /**
   * Precision `grip` on the barrel and axial `face` at the `+Z` writing tip. A
   * pen with a click button adds `clickButton` at the `-Z` end, pressed toward
   * `+Z`, and `clickButtonPad`, the button's end face that moves with it.
   */
  export type Affordance = "clickButton" | "clickButtonPad" | "face" | "grip";

  /**
   * Barrel length along Z and diameter as `thickness`, in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness";

  /** The button that clicks a retractable pen, released. Metres. */
  export interface IClickButton {
    /** Length that stands out of the barrel, beyond the barrel's own `length`. */
    length: number;

    /** Diameter, less than the barrel's. */
    diameter: number;

    /** Distance a full press moves it into the barrel, at most its `length`. */
    travel: number;
  }

  /** Measurements for one physical specimen. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `stationery`. */
    id?: string;

    /** The click button of a retractable pen. Absent, the pen has none. */
    clickButton?: IClickButton;
  }
}
