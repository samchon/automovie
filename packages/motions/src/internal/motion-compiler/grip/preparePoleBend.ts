import {
  AutoMovieCoreAffordanceValidation,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSequentialConvex,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanObjectAffordanceReader } from "../../object-articulation/IHumanObjectAffordanceReader";
import { locateHumanObjectFinding } from "../../object-articulation/locateHumanObjectFinding";
import { prepareHumanObjectAffordance } from "../../object-articulation/prepareHumanObjectAffordance";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../coupled/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import type { IHumanSequentialConvexRow } from "../coupled/IHumanSequentialConvexRow";
import { createHumanSequentialConvexProblem } from "../coupled/createHumanSequentialConvexProblem";
import { prepareHumanSequentialConvexMinimise } from "../coupled/prepareHumanSequentialConvexMinimise";
import type { IPoleBend } from "./IPoleBend";
import { prepareRodBendCost } from "./prepareRodBendCost";

/**
 * Prepare the bend of a hinged pole between its tip and one grip.
 *
 * The pole is the chain of rigid links that `ModelBuilder.add_rod` of Newton
 * `f895949fd4` (newton/_src/sim/builder.py, Apache-2.0) joins end to end. Pressed
 * between its ends, it rests where the bending energy of its hinges is least
 * (`prepareRodBendCost`) while the ends keep their distance and every hinge
 * keeps its declared travel. The compiler's trust region solver finds that rest
 * (`prepareHumanSequentialConvexMinimise`, `BasicTrustRegionSQP::optimize` of
 * trajopt, BSD-2-Clause and Apache-2.0), from the pole bent to its limits, since
 * a straight pole has no side to leave its line by.
 *
 * Hinges above the grip stay at rest, so the grip keeps its place in the prop.
 *
 * @param prop The pole. Its `tip` affordance rides its hinges.
 * @param grip The grip in the prop's frame, metres.
 * @param path The address of the operand that names the pole.
 * @param filmTime The film second, for the findings.
 * @returns The prepared bend, or an `affordance` finding when the pole has no
 *   articulated tip or no hinge below the grip.
 */
export function preparePoleBend(
  prop: IAutoMovieMotionHumanProp,
  grip: IAutoMovieVector3,
  path: string,
  filmTime: number,
): IAutoMovieResult<IPoleBend, IAutoMovieMotionError, null> {
  const { rest, articulated }: IHumanObjectAffordanceReader =
    prepareHumanObjectAffordance(prop, "tip");
  const foot: IAutoMovieVector3 | undefined = rest?.frame.translation;
  const sites: readonly IAutoMovieAffordance[] = (prop.affordances ?? [])
    .filter(
      (site: IAutoMovieAffordance): boolean =>
        site.kind === "hinge" && site.frame.translation.y < grip.y,
    )
    .sort(
      (a: IAutoMovieAffordance, b: IAutoMovieAffordance): number =>
        a.frame.translation.y - b.frame.translation.y,
    );
  if (foot === undefined || articulated === undefined || sites.length === 0)
    return refuseHumanMotion({
      kind: "affordance",
      axis: `${path}.props.prop`,
      value: prop.subject,
      reason: "the held pole needs a tip and hinges between the tip and the grip",
      fix: "use a hinged vaulting pole held above its bending section",
    }, filmTime);

  const straight: number = AutoMovieCoreVector3.distance(foot, grip);
  const hinges: readonly IHumanObjectAffordanceReader[] = sites.map(
    ({ id }: IAutoMovieAffordance): IHumanObjectAffordanceReader =>
      prepareHumanObjectAffordance(prop, id),
  );
  const cost: ReturnType<typeof prepareRodBendCost> = prepareRodBendCost([
    foot.y,
    ...sites.map((site: IAutoMovieAffordance): number => site.frame.translation.y),
    grip.y,
  ]);
  // The pole bows toward its positive travel, away from the hands.
  const low: readonly number[] = sites.map((): number => 0);
  const most: readonly number[] = sites.map(
    (site: IAutoMovieAffordance): number =>
      AutoMovieCoreAffordanceValidation.affordanceTravelRange(site).maximum!,
  );
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;

  /** Travel in degrees; a quadratic step meets its box to the solver's residual. */
  function travelOf(angles: readonly number[]): readonly number[] {
    return angles.map((angle: number, i: number): number =>
      Math.min(most[i]!, Math.max(0, (angle * 180) / Math.PI)));
  }

  function pose(
    read: IHumanObjectAffordanceReader,
    travel: readonly number[],
    time: number,
  ): IAutoMovieResult<IAutoMovieAffordance["frame"], IAutoMovieMotionError, null> {
    const errors: IAutoMovieMotionError[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    const posed: IAutoMovieAffordance | undefined = read.articulated!(
      Object.fromEntries(
        sites.map(({ id }: IAutoMovieAffordance, i: number): [string, number] =>
          [id, travel[i]!]),
      ),
      (finding: IAutoMovieArchetypeError): void => {
        (finding.severity === "warning" ? warnings : errors).push(
          locateHumanObjectFinding(finding, time),
        );
      },
    );
    const told: { warnings?: IAutoMovieMotionError[] } =
      warnings.length === 0 ? {} : { warnings };
    if (errors.length > 0)
      return { success: false, value: null, errors, ...told };
    return posed === undefined
      ? {
          ...refuseHumanMotion({
            kind: "affordance",
            axis: `${path}.props.prop`,
            value: read.rest!.id,
            reason: `${prop.subject} does not expose its posed ${read.rest!.id}`,
            fix: "stage a pole with readable articulated links",
          }, time),
          ...told,
        }
      : { success: true, value: posed.frame, ...told };
  }

  const tipOf: IHumanObjectAffordanceReader = prepareHumanObjectAffordance(prop, "tip");
  function tip(
    travel: readonly number[],
    time: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read: ReturnType<typeof pose> = pose(tipOf, travel, time);
    return read.success ? { ...read, value: read.value.translation } : read;
  }

  function fit(
    chord: number,
    time: number,
  ): IAutoMovieResult<readonly number[], IAutoMovieMotionError, null> {
    // Distances within the film's site tolerance are the same place.
    if (chord >= straight)
      return chord > straight + tolerance
        ? refuseHumanMotion({
            kind: "reach",
            axis: `${path}.props.plant`,
            value: chord,
            feasible: { kind: "range", minimum: 0, maximum: straight, unit: "m" },
            reason: `the straight pole cannot reach across ${chord} m`,
            fix: "stage the plant and the top hand within the pole's length",
          }, time)
        : { success: true, value: low };

    const high: readonly number[] = most.map(
      (degrees: number): number => (degrees * Math.PI) / 180,
    );
    const findings: IAutoMovieMotionError[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    /** A posed frame, at rest once the model has refused to pose one. */
    function frameOf(
      read: IHumanObjectAffordanceReader,
      angles: readonly number[],
    ): IAutoMovieAffordance["frame"] {
      const posed: ReturnType<typeof pose> = pose(read, travelOf(angles), time);
      warnings.push(...(posed.warnings ?? []));
      if (posed.success) return posed.value;
      findings.push(...posed.errors);
      return read.rest!.frame;
    }
    function span(angles: readonly number[]): IAutoMovieVector3 {
      return AutoMovieCoreVector3.subtract(
        frameOf(tipOf, angles).translation,
        grip,
      );
    }
    const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
      readonly number[],
      IAutoMovieMotionHumanSequentialConvex.IEvaluation
    > = prepareHumanSequentialConvexMinimise(
      createHumanSequentialConvexProblem({
        costs: [cost],
        constraints: [
          {
            equality: true,
            g: (angles: readonly number[]): readonly number[] => [
              AutoMovieCoreVector3.length(span(angles)) - chord,
            ],
            // Each hinge carries the tip about its own axis, as `mj_jac` of
            // MuJoCo (src/engine/engine_core_util.c, Apache-2.0) reads a point.
            linearise: (
              angles: readonly number[],
            ): readonly IHumanSequentialConvexRow[] => {
              const across: IAutoMovieVector3 = span(angles);
              const distance: number = AutoMovieCoreVector3.length(across);
              const end: IAutoMovieVector3 = AutoMovieCoreVector3.add(across, grip);
              return [
                {
                  value: distance - chord,
                  index: angles.map((_: number, i: number): number => i),
                  slope: hinges.map((hinge: IHumanObjectAffordanceReader): number => {
                    const { translation, rotation } = frameOf(hinge, angles);
                    return AutoMovieCoreVector3.dot(
                      across,
                      AutoMovieCoreVector3.cross(
                        AutoMovieCoreQuaternion.rotateVector(rotation, AXIS),
                        AutoMovieCoreVector3.subtract(end, translation),
                      ),
                    ) / distance;
                  }),
                },
              ];
            },
          },
        ],
        low,
        high,
      }),
      PARAMETERS,
    )(high);

    const told: { warnings?: IAutoMovieMotionError[] } =
      warnings.length === 0 ? {} : { warnings };
    if (findings.length > 0)
      return { success: false, value: null, errors: findings.slice(0, 1), ...told };
    const miss: number = solved.evaluation.violations[0]!;
    if (miss > tolerance)
      return {
        ...refuseHumanMotion({
          kind: "reach",
          axis: `${path}.props.plant`,
          value: chord,
          ...(solved.status === "penaltyIterationLimit"
            ? {
                feasible: {
                  kind: "range",
                  minimum: chord + miss,
                  maximum: straight,
                  unit: "m",
                } as const,
              }
            : {}),
          reason: `the pole's hinges stay ${miss.toFixed(3)} m from a bend across ${chord.toFixed(3)} m`,
          fix: "stage the plant and the top hand within the distances the pole bends to",
        }, time),
        ...told,
      };
    return { success: true, value: travelOf(solved.x), ...told };
  }

  return {
    success: true,
    value: {
      hinges: sites.map(({ id }: IAutoMovieAffordance): string => id),
      straight,
      fit,
      tip,
    },
  };
}

/** A hinge turns about its frame's `+Y`. */
const AXIS: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Trajopt's own settings for a coupled quadratic, which settle finer than its
 * defaults (`QuadraticNonseparable`, trajopt_sco/test/small-problems-unit.cpp,
 * tesseract-robotics/trajopt 23335de0). A hinge turns within its box in the
 * default first step.
 */
const PARAMETERS: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters> = {
  ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
  minTrustBoxSize: 1e-5,
  minApproxImprove: 1e-6,
};
