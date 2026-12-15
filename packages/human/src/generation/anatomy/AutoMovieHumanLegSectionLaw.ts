import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLegSectionLaw,
  IAutoMovieHumanLegStations,
  IAutoMovieHumanLegTube,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanLegSectionLawOf } from "../../internal/leg/leg-section-law/humanLegSectionLawOf";
import { humanLegSectionLawPoints } from "../../internal/leg/leg-section-law/humanLegSectionLawPoints";
import { humanLegSectionLawRadii } from "../../internal/leg/leg-section-law/humanLegSectionLawRadii";

/**
 * The leg's section law: at every station the tube of
 * {@link AutoMovieHumanLegTube} (eight guides, eight compartment sectors and the
 * reliefs, scaled on its own hull to the girth law), with the two neighbours'
 * rings as the first and last rows of every channel.
 *
 * The foot's ankle ring and the trunk's crotch ring are read as rows
 * ({@link AutoMovieHumanLegRingRow}): each guide's jet, each sector's fullness
 * and the ring's taut girth stand at the ring's station, so the shape and the
 * girth leave each ring with the ring's own values and the natural splines
 * carry them to the first landmark rows. Over the span from each ring to its
 * first landmark row the leg chain composes a root strip
 * (`AutoMovieHumanLimbRootStrip`): from the foot's ankle ring with the foot's
 * jet, and from the trunk's rounded crotch ring with the trunk's jet, each to
 * the law's own section there. The residual the eight guides could not hold of
 * the ankle ring had been faded to the law by a smootherstep, the registry's
 * "two fits and a fade". Both spans are the distance from the ring to the first
 * landmark row kept beside it, so no share of the leg's length enters.
 */
export namespace AutoMovieHumanLegSectionLaw {
  /**
   * One leg's law.
   *
   * @param calibration Calibration holding `trunk` and the feet.
   * @param side The leg's side.
   * @param sign 1 for the left leg, -1 for the right's reflection.
   * @param inputs Tape measures in calibration millimetres.
   * @param bones The joints' heights, mm.
   * @param diagnostics The list a relief that breaks its contract is recorded
   *   in; the relief is then left out.
   */
  export function of(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
    sign: 1 | -1,
    inputs: IAutoMovieHumanLegConstruction.IInputs,
    bones: IAutoMovieHumanLegStations.IBones,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[] | undefined = undefined,
  ): IAutoMovieHumanLegSectionLaw.ILaw {
    return humanLegSectionLawOf(
      calibration,
      side,
      sign,
      inputs,
      bones,
      diagnostics,
    );
  }

  /**
   * The tube's radius about its chart origin at every leg phase.
   *
   * @param section The tube's section at a station.
   */
  export function radii(section: IAutoMovieHumanLegTube.ISection): number[] {
    return humanLegSectionLawRadii(section);
  }

  /**
   * World points of the law's section at a station, canonical, at the leg's
   * phases.
   *
   * @param law The law.
   * @param s The station.
   * @param frame The section plane at the station.
   * @param centre The chart origin's offset from the frame origin, `[along u,
   *   along v]` mm.
   */
  export function points(
    law: IAutoMovieHumanLegSectionLaw.ILaw,
    s: number,
    frame: IAutoMovieHumanLegAxis.IFrame,
    centre: IAutoMovieHumanLegSectionLaw.PointsCentre,
  ): AutoMovieVector3Tuple[] {
    return humanLegSectionLawPoints(law, s, frame, centre);
  }
}
