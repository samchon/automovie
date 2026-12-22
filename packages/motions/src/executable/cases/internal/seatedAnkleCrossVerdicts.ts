import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "../FamilyCaseKit";
import { requireValue } from "../requireValue";

/** Measure the displayed bearing, chart limits, and solid clearance through the chair cross. */
export function seatedAnkleCrossVerdicts(
  motion: IAutoMovieCompilerMotion,
  reader: IAutoMoviePerformanceReader,
  subject: string,
  chairId: string,
  side: AutoMovieHumanSide,
  chairShapes: readonly IAutoMoviePhysicalShape[] = [],
): IMotionCaptureCase.IVerdict[] {
  const action = reader.actions.find(
    (row) => row.performer === subject && row.action === "crossAnkleOverKnee",
  );
  if (action === undefined)
    throw new Error(`Missing crossAnkleOverKnee action for ${subject}.`);
  const other = side === "left" ? "right" : "left";
  const hip = `${side}UpperLeg` as const;
  const shin = `${side}LowerLeg` as const;
  const ankle = `${side}Foot` as const;
  const toes = `${side}Toes` as const;
  const knee = `${other}LowerLeg` as const;
  const contact = FamilyCaseKit.event(reader, "ankleContact", subject, "crossAnkleOverKnee");
  const release = FamilyCaseKit.event(reader, "ankleRelease", subject, "crossAnkleOverKnee");
  const rate = { numerator: 120, denominator: 1 };
  const bearingMiss = requireValue(motion.audit.compareFrames(reader, {
    first: { type: "joint", performer: subject, path: [ankle] },
    second: { type: "joint", performer: subject, path: [knee] },
    measure: "horizontal",
    extremum: "maximum",
    at: { interval: { start: contact, end: release }, rate },
  })).value;
  const rom = requireValue(motion.audit.rangePeak(reader, subject, {
    interval: action.interval,
    rate,
  })).value;
  let chairPenetration = 0;
  let legPenetration = 0;
  for (const shape of chairShapes) {
    const depths = requireValue(motion.audit.penetration(reader, {
      subject,
      bones: [hip, shin, ankle, toes],
      prop: chairId,
      shape,
      interval: action.interval,
      rate,
      instants: [contact, (contact + release) / 2, release],
    }));
    chairPenetration = Math.max(chairPenetration, depths.rigid);
    legPenetration = Math.max(legPenetration, depths.self);
  }
  const audit = motion.audit.humanVerdicts(reader, rate, action.interval);
  const mm = (distance: number): string => `${(distance * 1000).toFixed(2)} mm`;
  return [
    {
      name: "the ankle stays over the supporting knee in plan throughout the hold",
      passed: bearingMiss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      detail: `farthest from the knee in plan ${mm(bearingMiss)}`,
    },
    {
      name: "the ankle bears on the thigh skin throughout the hold",
      passed: false,
      detail: "Unsupported compiler observation: IAutoMovieCompilerMotion exposes no same-body bone-pair signed surface gap query.",
    },
    {
      name: "the crossed leg clears the chair and the other leg",
      passed:
        chairShapes.length > 0 &&
        chairPenetration <= AutoMovieGeometryFilmToleranceOperations.FILM_RIGID &&
        legPenetration <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF &&
        audit.success &&
        audit.value.clean,
      detail:
        chairShapes.length === 0
          ? "No chair physical shapes supplied for compiler penetration check."
          : `chair penetration ${mm(chairPenetration)}, self penetration ${mm(legPenetration)}`,
    },
    {
      name: "the displayed raised hip stays in its clinical range",
      passed: rom <= 1e-8,
      detail: `largest ROM overshoot ${rom.toFixed(8)}°`,
    },
  ];
}
