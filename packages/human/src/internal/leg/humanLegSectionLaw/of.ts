import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyCalibration, IAutoMovieHumanLegConstruction, IAutoMovieHumanLegCrotchRoot, IAutoMovieHumanLegProfile, IAutoMovieHumanLegRingRow, IAutoMovieHumanLegSectionLaw, IAutoMovieHumanLegStations, IAutoMovieHumanLegTube, IAutoMovieLoftContract } from "@automovie/interface";
import { AutoMovieHumanPolarSection } from "../../../lofting/AutoMovieHumanPolarSection";
import { AutoMovieHumanLegAnkleSeam } from "../../../generation/AutoMovieHumanLegAnkleSeam";
import { AutoMovieHumanLegCrotchRoot } from "../../../generation/AutoMovieHumanLegCrotchRoot";
import { AutoMovieHumanLegGirth } from "../../../generation/AutoMovieHumanLegGirth";
import { AutoMovieHumanLegProfile } from "../../../generation/AutoMovieHumanLegProfile";
import { AutoMovieHumanLegReliefs } from "../../../generation/AutoMovieHumanLegReliefs";
import { AutoMovieHumanLegRingRow } from "../../../generation/AutoMovieHumanLegRingRow";
import { AutoMovieHumanLegSectionRows } from "../../../generation/AutoMovieHumanLegSectionRows";
import { AutoMovieHumanLegTube } from "../../../generation/AutoMovieHumanLegTube";

export function of(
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
  const ankleWorld: AutoMovieVector3Tuple[] = AutoMovieHumanLegAnkleSeam.ring(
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
    AutoMovieHumanLegCrotchRoot.ring(calibration, side).map(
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
    AutoMovieHumanPolarSection.measure(ankle).centre;
  const crotchCentre: [number, number] = AutoMovieHumanPolarSection.measure(
    planar(crotchWorld),
  ).centre;

  // The spans from each ring to its first kept landmark row.
  const rows: readonly IAutoMovieHumanLegProfile.IRow[] =
    AutoMovieHumanLegSectionRows.GUIDES[0]!.rows;
  const ankleReach: number = AutoMovieHumanLegProfile.reach(
    rows,
    bones,
    bottom,
    "bottom",
  );
  const crotchReach: number = AutoMovieHumanLegProfile.reach(
    rows,
    bones,
    top,
    "top",
  );

  // The rings as rows: the ankle ring about its centroid, and the trunk's
  // rounded loop at depth 0 (the arc closed by the slit) about the arc's.
  const root: IAutoMovieHumanLegCrotchRoot.IRoot =
    AutoMovieHumanLegCrotchRoot.of(calibration, side, sign, crotchCentre);
  function about(
    ring: readonly [number, number][],
    c: readonly [number, number],
  ): [number, number][] {
    return ring.map((p: [number, number]): [number, number] => [
      p[0] - c[0],
      p[1] - c[1],
    ]);
  }
  const low: IAutoMovieHumanLegRingRow.IRow = AutoMovieHumanLegRingRow.of(
    about(ankle, ankleCentre),
  );
  const high: IAutoMovieHumanLegRingRow.IRow = AutoMovieHumanLegRingRow.of(
    about(planar(root.ring.points), crotchCentre),
  );

  // The girth law and the tube, both ending on the rings.
  const girth: (s: number) => number = AutoMovieHumanLegGirth.of({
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
    AutoMovieHumanLegTube.of({
      bones,
      girth,
      reliefs: AutoMovieHumanLegReliefs.of(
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
