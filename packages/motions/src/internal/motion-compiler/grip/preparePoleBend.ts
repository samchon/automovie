import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { locateHumanObjectFinding } from "../../object-articulation/locateHumanObjectFinding";
import { prepareHumanObjectAffordance } from "../../object-articulation/prepareHumanObjectAffordance";
import type { IPoleBend } from "./IPoleBend";

/**
 * Prepare the bend of a hinged pole between its tip and one grip.
 *
 * The pole is the chain of rigid links that `ModelBuilder.add_rod` of Newton
 * `f895949fd4` (newton/_src/sim/builder.py, Apache-2.0) joins end to end. Each
 * hinge takes the turn between the two links it joins, which is the turn that
 * `Compute_Rod_Bending_Energy` of Codim-IPC (Library/FEM/Shell/Rod/
 * ROD_BENDING.h, Apache-2.0) and Bergou et al. (2008), section 4.1, read as the
 * bend of a discrete rod.
 *
 * The links lie along the first-mode elastica of a slender rod pinned at both
 * ends (Timoshenko and Gere 1961, section 2.7), each at the slope in its
 * middle. One parameter then sets every hinge. It is solved on the posed
 * model's own tip, so the links meet the distance exactly and not as the
 * smooth curve would.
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
  const { rest, articulated }: ReturnType<typeof prepareHumanObjectAffordance> =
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

  const length: number = grip.y - foot.y;
  const straight: number = AutoMovieCoreVector3.distance(foot, grip);
  const ends: readonly number[] = [
    0,
    ...sites.map((site: IAutoMovieAffordance): number =>
      site.frame.translation.y - foot.y),
    length,
  ];
  const middles: readonly number[] = ends
    .slice(1)
    .map((upper: number, i: number): number => (upper + ends[i]!) / (2 * length));
  // The shape whose ends meet is the most the pinned rod can bend.
  const closed: number = AutoMovieCoreMath.preparePinnedElasticaParameter()(0);
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;

  /** Each hinge's turn at an elastica parameter, within its declared travel. */
  function turns(m: number): readonly number[] {
    const slopes: readonly number[] = middles.map(
      AutoMovieCoreMath.preparePinnedElasticaSlope(m),
    );
    return sites.map((site: IAutoMovieAffordance, i: number): number =>
      Math.min(
        site.travel ?? 0,
        ((slopes[i]! - slopes[i + 1]!) * 180) / Math.PI,
      ));
  }

  function tip(
    travel: readonly number[],
    time: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const errors: IAutoMovieMotionError[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    const posed: IAutoMovieAffordance | undefined = articulated!(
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
            value: "tip",
            reason: `${prop.subject} does not expose its posed tip`,
            fix: "stage a pole with readable articulated links",
          }, time),
          ...told,
        }
      : { success: true, value: posed.frame.translation, ...told };
  }

  function fit(
    chord: number,
    time: number,
  ): IAutoMovieResult<readonly number[], IAutoMovieMotionError, null> {
    let failed: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
    const warnings: IAutoMovieMotionError[] = [];
    function excess(m: number): number | null {
      const read: ReturnType<typeof tip> = tip(turns(m), time);
      warnings.push(...(read.warnings ?? []));
      if (read.success)
        return AutoMovieCoreVector3.distance(read.value, grip) - chord;
      failed = read;
      return null;
    }
    function refuse(minimum: number): typeof failed & {} {
      return refuseHumanMotion({
        kind: "reach",
        axis: `${path}.props.plant`,
        value: chord,
        feasible: { kind: "range", minimum, maximum: straight, unit: "m" },
        reason: `the pole cannot join its plant and its grip across ${chord} m`,
        fix: "stage the plant and the top hand within the lengths the pole bends to",
      }, time);
    }
    function tell<Result extends IAutoMovieResult<unknown, IAutoMovieMotionError>>(
      result: Result,
    ): Result {
      return warnings.length === 0 ? result : { ...result, warnings };
    }

    // Distances within the film's site tolerance are the same place.
    if (chord >= straight - tolerance / 4)
      return chord > straight + tolerance
        ? refuse(0)
        : { success: true, value: sites.map((): number => 0) };
    const least: number | null = excess(closed);
    if (least === null) return tell(failed!);
    if (least > 0)
      return tell(
        least > tolerance
          ? refuse(chord + least)
          : { success: true, value: turns(closed) },
      );
    const root: ReturnType<typeof AutoMovieCoreMath.bracketedRootSearch> =
      AutoMovieCoreMath.bracketedRootSearch(
        (m: number): number | null =>
          m === 0 ? straight - chord : m === closed ? least : excess(m),
        0,
        closed,
        AutoMovieCoreMath.PINNED_ELASTICA_TOLERANCE,
      );
    if (failed !== undefined) return tell(failed);
    return tell(
      root.success
        ? { success: true, value: turns(root.value) }
        : refuseHumanMotion({
            kind: "reach",
            axis: `${path}.props.plant`,
            value: chord,
            reason: root.errors[0]!.reason,
            fix: root.errors[0]!.fix,
            source: root.errors[0]!,
          }, time),
    );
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
