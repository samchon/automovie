import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLegLaw,
  IAutoMovieHumanPolarSection,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { humanLegAnkleSeamLift } from "../../foot/leg-ankle-seam/humanLegAnkleSeamLift";
import { humanLegAnkleSeamResidual } from "../../foot/leg-ankle-seam/humanLegAnkleSeamResidual";
import { humanLegAnkleSeamRing } from "../../foot/leg-ankle-seam/humanLegAnkleSeamRing";
import { humanPolarSectionGirth } from "../../loft-curves/polar-section/humanPolarSectionGirth";
import { humanPolarSectionMeasure } from "../../loft-curves/polar-section/humanPolarSectionMeasure";
import { humanLegCrotchRootRing } from "../leg-crotch-root/humanLegCrotchRootRing";
import { HUMAN_LEG_PRIOR_PRIOR } from "../leg-prior/HUMAN_LEG_PRIOR_PRIOR";
import { HUMAN_LEG_LAW_LAST_INTERIOR } from "./HUMAN_LEG_LAW_LAST_INTERIOR";
import { humanLegLawAxisCurves } from "./humanLegLawAxisCurves";
import { humanLegLawLevel } from "./humanLegLawLevel";
import { humanLegLawPrepareBare } from "./humanLegLawPrepareBare";
import { humanLegLawUnit } from "./humanLegLawUnit";

/** Read the neighbours' keys and solve this person's radius correction. */
export function humanLegLawPrepare(
  calibration: IAutoMovieHumanBodyCalibration,
  side: "left" | "right",
  sign: 1 | -1,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): IAutoMovieHumanLegLaw.IFamily {
  // Keys in the canonical frame.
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
    humanLegCrotchRootRing(calibration, side);
  function planar(
    ring: readonly AutoMovieVector3Tuple[],
  ): [number, number][] {
    return ring.map((p: AutoMovieVector3Tuple): [number, number] => [
      p[0],
      p[2],
    ]);
  }
  const ankle: [number, number][] = planar(ankleWorld);
  const crotch: [number, number][] = crotchWorld.map(
    (p: AutoMovieVector3Tuple): [number, number] => [p[0], sign * p[2]],
  );
  const ankleSection: IAutoMovieHumanPolarSection.ISection =
    humanPolarSectionMeasure(ankle);
  const crotchSection: IAutoMovieHumanPolarSection.ISection =
    humanPolarSectionMeasure(crotch);
  const bottom: number = humanLegLawLevel(ankleWorld);
  const length: number = humanLegLawLevel(crotchWorld) - bottom;
  if (
    length <= 0 ||
    inputs.calf <= 0 ||
    inputs.knee <= 0 ||
    inputs.thigh <= 0
  )
    throw new Error("A leg needs a positive length and positive tapes");

  // The prior's channels.
  function spline(values: readonly number[]): IAutoMovieNaturalCubicSpline {
    return AutoMovieEngineNaturalSpline.create(
      HUMAN_LEG_PRIOR_PRIOR.stations,
      values,
    );
  }
  const shape: IAutoMovieNaturalCubicSpline[] =
    HUMAN_LEG_PRIOR_PRIOR.shape[0]!.map(
      (_: number, k: number): IAutoMovieNaturalCubicSpline =>
        spline(
          HUMAN_LEG_PRIOR_PRIOR.shape.map(
            (row: readonly number[]): number => row[k]!,
          ),
        ),
    );
  const profile: IAutoMovieNaturalCubicSpline = spline(
    HUMAN_LEG_PRIOR_PRIOR.profile,
  );

  // Radius keys: the ankle ring's own radius, then each tape against the
  // hull of the section it wraps.
  function key(u: number, girth: number, ratio: number): [number, number] {
    const hull: number = humanPolarSectionGirth(humanLegLawUnit(shape, u));
    return [
      u,
      Math.log((girth * ratio) / hull / length) -
        AutoMovieEngineNaturalSpline.evaluate(profile, u),
    ];
  }

  // Above its tape the thigh keeps the tape's correction on the prior's own
  // flare: the crotch ring is the skin's way into the trunk, not a section of
  // the thigh, and only the last reach hands over to it.
  const thigh: [number, number] = key(
    HUMAN_LEG_PRIOR_PRIOR.thigh.station,
    inputs.thigh,
    HUMAN_LEG_PRIOR_PRIOR.thigh.ratio,
  );
  const keys: [number, number][] = [
    [
      0,
      Math.log(ankleSection.radius / length) -
        AutoMovieEngineNaturalSpline.evaluate(profile, 0),
    ],
    key(
      HUMAN_LEG_PRIOR_PRIOR.calf.station,
      inputs.calf,
      HUMAN_LEG_PRIOR_PRIOR.calf.ratio,
    ),
    key(
      HUMAN_LEG_PRIOR_PRIOR.knee.station,
      inputs.knee,
      HUMAN_LEG_PRIOR_PRIOR.knee.ratio,
    ),
    thigh,
    [HUMAN_LEG_LAW_LAST_INTERIOR, thigh[1]],
  ];
  const family: IAutoMovieHumanLegLaw.IFamily = {
    bottom,
    length,
    ankle: {
      forward: ankleSection.centre[0],
      lateral: ankleSection.centre[1],
    },
    ankleWorld,
    ankleLift: [],
    crotchOffset: { forward: 0, lateral: 0 },
    crotchCentre: {
      forward: crotchSection.centre[0],
      lateral: crotchSection.centre[1],
    },
    inputs,
    profile,
    forward: spline(HUMAN_LEG_PRIOR_PRIOR.forward),
    axis: humanLegLawAxisCurves(),
    shape,
    correction: AutoMovieEngineNaturalSpline.create(
      keys.map((k: [number, number]): number => k[0]),
      keys.map((k: [number, number]): number => k[1]),
    ),
    ankleResidual: [],
  };
  const bare = humanLegLawPrepareBare(family);

  // The trunk owns the crotch ring's place, so the thigh leans onto it.
  const reached: IAutoMovieHumanLegLaw.IBare = bare(
    HUMAN_LEG_LAW_LAST_INTERIOR,
  );
  family.crotchOffset = {
    forward:
      crotchSection.centre[0] +
      HUMAN_LEG_PRIOR_PRIOR.ring.forward * length -
      reached.centre[0],
    lateral:
      crotchSection.centre[1] +
      HUMAN_LEG_PRIOR_PRIOR.ring.lateral * length -
      reached.centre[1],
  };

  // The ankle ring against the bare law, read about the law's own centre:
  // its radius and its height off its plane.
  const start: IAutoMovieHumanLegLaw.IBare = bare(0);
  family.ankleResidual = humanLegAnkleSeamResidual(
    ankle,
    start.centre,
    start.radii,
  );
  family.ankleLift = humanLegAnkleSeamLift(
    ankle,
    start.centre,
    ankleWorld,
    bottom,
  );

  // The crotch ring is read about the law's own last centre: read about its
  // own, a phase would slide round the outline over the last reach.
  const centre: [number, number] = bare(HUMAN_LEG_LAW_LAST_INTERIOR).centre;
  family.crotchCentre = { forward: centre[0], lateral: centre[1] };
  return family;
}
