import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLegCrotchRoot,
  IAutoMovieHumanLegProfile,
  IAutoMovieHumanLegRingRow,
  IAutoMovieHumanLegSectionLaw,
  IAutoMovieHumanLegStations,
  IAutoMovieHumanLegTube,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanLegAnkleSeamRing } from "../../foot/leg-ankle-seam/humanLegAnkleSeamRing";
import { humanPolarSectionMeasure } from "../../loft-curves/polar-section/humanPolarSectionMeasure";
import { humanLegCrotchRootOf } from "../leg-crotch-root/humanLegCrotchRootOf";
import { humanLegCrotchRootRing } from "../leg-crotch-root/humanLegCrotchRootRing";
import { humanLegGirthOf } from "../leg-girth/humanLegGirthOf";
import { humanLegProfileReach } from "../leg-profile/humanLegProfileReach";
import { humanLegReliefsOf } from "../leg-reliefs/humanLegReliefsOf";
import { humanLegRingRowOf } from "../leg-ring-row/humanLegRingRowOf";
import { HUMAN_LEG_SECTION_ROWS_GUIDES } from "../leg-section-rows/HUMAN_LEG_SECTION_ROWS_GUIDES";
import { humanLegTubeOf } from "../leg-tube/humanLegTubeOf";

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
export function humanLegSectionLawOf(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
  sign: 1 | -1,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
  bones: IAutoMovieHumanLegStations.IBones,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
): IAutoMovieHumanLegSectionLaw.ILaw {
  function planar(
    ring: readonly AutoMovieVector3Tuple[],
  ): [number, number][] {
    return ring.map((p: AutoMovieVector3Tuple): [number, number] => [
      p[0],
      p[2],
    ]);
  }
  function level(ring: readonly AutoMovieVector3Tuple[]): number {
    return (
      ring.reduce(
        (sum: number, p: AutoMovieVector3Tuple): number => sum + p[1],
        0,
      ) / ring.length
    );
  }

  // The two rings, canonical, and their centroids.
  const ankleWorld: AutoMovieVector3Tuple[] = humanLegAnkleSeamRing(
    calibration,
    side,
  ).map(
    (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
      p[0],
      p[1],
      sign * p[2],
    ],
  );
  const crotchWorld: AutoMovieVector3Tuple[] =
    humanLegCrotchRootRing(calibration, side).map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        p[0],
        p[1],
        sign * p[2],
      ],
    );
  const bottom: number = level(ankleWorld);
  const top: number = level(crotchWorld);
  if (
    top <= bottom ||
    inputs.calf <= 0 ||
    inputs.knee <= 0 ||
    inputs.thigh <= 0
  )
    throw new Error("A leg needs a positive length and positive tapes");
  const ankle: [number, number][] = planar(ankleWorld);
  const ankleCentre: [number, number] =
    humanPolarSectionMeasure(ankle).centre;
  const crotchCentre: [number, number] = humanPolarSectionMeasure(
    planar(crotchWorld),
  ).centre;

  // The spans from each ring to its first kept landmark row.
  const rows: readonly IAutoMovieHumanLegProfile.IRow[] =
    HUMAN_LEG_SECTION_ROWS_GUIDES[0]!.rows;
  const ankleReach: number = humanLegProfileReach(
    rows,
    bones,
    bottom,
    "bottom",
  );
  const crotchReach: number = humanLegProfileReach(rows, bones, top, "top");

  // The rings as rows: the ankle ring about its centroid, and the trunk's
  // rounded loop at depth 0 (the arc closed by the slit) about the arc's.
  const root: IAutoMovieHumanLegCrotchRoot.IRoot =
    humanLegCrotchRootOf(calibration, side, sign, crotchCentre);
  function about(
    ring: readonly [number, number][],
    c: readonly [number, number],
  ): [number, number][] {
    return ring.map((p: [number, number]): [number, number] => [
      p[0] - c[0],
      p[1] - c[1],
    ]);
  }
  const low: IAutoMovieHumanLegRingRow.IRow = humanLegRingRowOf(
    about(ankle, ankleCentre),
  );
  const high: IAutoMovieHumanLegRingRow.IRow = humanLegRingRowOf(
    about(planar(root.ring.points), crotchCentre),
  );

  // The girth law and the tube, both ending on the rings.
  const girth: (s: number) => number = humanLegGirthOf({
    tapes: { thigh: inputs.thigh, knee: inputs.knee, calf: inputs.calf },
    bones,
    scale: inputs.scale,
    ends: {
      bottom: { at: bottom, values: [low.girth] },
      top: { at: top, values: [high.girth] },
    },
    site: inputs.furrow,
  });
  const tube: (s: number) => IAutoMovieHumanLegTube.ISection =
    humanLegTubeOf({
      bones,
      girth,
      reliefs: humanLegReliefsOf(
        bones,
        girth,
        [bottom, top],
        crotchReach,
        diagnostics,
        inputs.furrow,
      ),
      ends: {
        bottom: { at: bottom, shape: low.shape },
        top: { at: top, shape: high.shape },
      },
    });
  return {
    bottom,
    top,
    ankleWorld,
    ankleCentre,
    crotchCentre,
    ankleReach,
    crotchReach,
    girth,
    tube,
    root,
  };
}
