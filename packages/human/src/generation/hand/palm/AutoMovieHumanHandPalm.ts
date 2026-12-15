import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieHumanArmF1Lines,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandPalm,
  IAutoMovieLoftChain,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanHandPalmAttachFixed } from "../../../internal/hand/hand-palm/humanHandPalmAttachFixed";
import { humanHandPalmContourCoordinates } from "../../../internal/hand/hand-palm/humanHandPalmContourCoordinates";
import { humanHandPalmFixedCurve } from "../../../internal/hand/hand-palm/humanHandPalmFixedCurve";
import { humanHandPalmFixedPoint } from "../../../internal/hand/hand-palm/humanHandPalmFixedPoint";
import { humanHandPalmFixedSection } from "../../../internal/hand/hand-palm/humanHandPalmFixedSection";
import { humanHandPalmOpenTerminal } from "../../../internal/hand/hand-palm/humanHandPalmOpenTerminal";
import { humanHandPalmPalmOf } from "../../../internal/hand/hand-palm/humanHandPalmPalmOf";

/**
 * The palm's chain, its sections square to the hand's axis, each carrying the
 * palm's reliefs (`AutoMovieHumanPalmRelief`).
 */
export namespace AutoMovieHumanHandPalm {
  /** Restore one exact three-coordinate tuple at the JSON boundary. */
  export function fixedPoint(value: readonly number[]): AutoMovieVector3Tuple {
    return humanHandPalmFixedPoint(value);
  }

  /** Restore cubic tuple widths and literal tags without moving any control. */
  export function fixedCurve(
    value: IAutoMovieHumanHandPalm.IFixedCurveInput,
  ): IAutoMovieCubicBezierCurve64 {
    return humanHandPalmFixedCurve(value);
  }

  /**
   * Restore the unchanged absolute frame and cubic loops of an authored
   * section.
   */
  export function fixedSection(
    value: IAutoMovieHumanHandPalm.IFixedSectionValue,
  ): IAutoMovieHumanHandPalm.IFixedSection {
    return humanHandPalmFixedSection(value);
  }

  /**
   * Read each exact observed plane in the contour loft's common numerical
   * chart.
   */
  export function contourCoordinates(
    rows: readonly IAutoMovieHumanHandPalm.IFixedSection[],
    worldCollar: boolean,
  ): IAutoMovieHumanHandPalm.IContourCoordinates {
    return humanHandPalmContourCoordinates(rows, worldCollar);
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
    return humanHandPalmAttachFixed(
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
    return humanHandPalmOpenTerminal(clay, frame);
  }

  /** The palm's chain, its sections square to the hand's axis. */
  export function palmOf(
    hand: IAutoMovieHumanHandForm,
    map: IAutoMovieHumanHandPalm.PalmOfMap,
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    return humanHandPalmPalmOf(hand, map, side, sign);
  }
}
