import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieHumanArmF1Lines,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandPalm,
  IAutoMovieLoftChain,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import * as implementation from "../internal/hand/humanHandPalm";

/**
 * The palm's chain, its sections square to the hand's axis, each carrying the
 * palm's reliefs (`AutoMovieHumanPalmRelief`).
 */
export namespace AutoMovieHumanHandPalm {
  /** Restore one exact three-coordinate tuple at the JSON boundary. */
  export function fixedPoint(value: readonly number[]): AutoMovieVector3Tuple {
    return implementation.fixedPoint(value);
  }

  /** Restore cubic tuple widths and literal tags without moving any control. */
  export function fixedCurve(
    value: IAutoMovieHumanHandPalm.IFixedCurveInput,
  ): IAutoMovieCubicBezierCurve64 {
    return implementation.fixedCurve(value);
  }

  /**
   * Restore the unchanged absolute frame and cubic loops of an authored
   * section.
   */
  export function fixedSection(
    value: IAutoMovieHumanHandPalm.IFixedSectionValue,
  ): IAutoMovieHumanHandPalm.IFixedSection {
    return implementation.fixedSection(value);
  }

  /**
   * Read each exact observed plane in the contour loft's common numerical
   * chart.
   */
  export function contourCoordinates(
    rows: readonly IAutoMovieHumanHandPalm.IFixedSection[],
    worldCollar: boolean,
  ): IAutoMovieHumanHandPalm.IContourCoordinates {
    return implementation.contourCoordinates(rows, worldCollar);
  }

  /**
   * Continue the actual open clay boundary through a parallel archive span. The
   * first strip owns the existing boundary vertices; subsequent rows use the
   * original Bézier curves and only a measured terminal closes it.
   */
  export function attachFixed(
    clay: IAutoMovieHumanArmF1Lines.IFixedMesh,
    sections: readonly IAutoMovieHumanHandPalm.IFixedSection[],
    observedRoot: readonly AutoMovieVector3Tuple[],
    frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]>,
    terminal?: IAutoMovieHumanHandPalm.IFixedTerminal,
    coordinates?: IAutoMovieHumanHandPalm.IContourCoordinates,
  ): string {
    return implementation.attachFixed(
      clay,
      sections,
      observedRoot,
      frame,
      terminal,
      coordinates,
    );
  }

  /** Read the actual open capture edge and verify every directed mesh edge. */
  export function openTerminal(
    clay: IAutoMovieHumanArmF1Lines.IFixedMesh,
    frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]>,
  ): IAutoMovieHumanHandPalm.IOpenTerminalResult {
    return implementation.openTerminal(clay, frame);
  }

  /** The palm's chain, its sections square to the hand's axis. */
  export function palmOf(
    hand: IAutoMovieHumanHandForm,
    map: IAutoMovieHumanHandPalm.PalmOfMap,
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    return implementation.palmOf(hand, map, side, sign);
  }
}
