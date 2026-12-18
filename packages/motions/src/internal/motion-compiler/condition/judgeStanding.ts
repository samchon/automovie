import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieJoint,
  IAutoMovieMotionConditionStanding,
  IAutoMovieMotionConditionVerdict,
} from "@automovie/interface";

import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import type { IMotionConditionSpan } from "./IMotionConditionSpan";
import { findConditionBreaches } from "./findConditionBreaches";
import { listConditionTimes } from "./listConditionTimes";
import { readConditionVerdict } from "./readConditionVerdict";
import { readConditionWindow } from "./readConditionWindow";

/**
 * Judge whether joints rest at stated values. A joint stands as finely as the
 * film refines a position or an angle.
 */
export function judgeStanding(
  condition: IAutoMovieMotionConditionStanding,
  reads: IMotionConditionReads,
  path: string,
): MovementResult<IAutoMovieMotionConditionVerdict> {
  const { subject, links }: IAutoMovieMotionConditionStanding = condition;
  const window: MovementResult<IAutoMovieMotionConditionVerdict.IInterval> =
    readConditionWindow(condition, reads, path);
  const body: MovementResult<IMotionConditionReads.IBody> = reads.body(
    subject,
    `${path}.subject`,
  );
  const errors: MovementError[] = [window, body].flatMap(
    (read: MovementResult<unknown>): readonly MovementError[] =>
      read.success ? [] : read.errors,
  );
  if (!body.success) return { success: false, value: null, errors };

  const bones: readonly IAutoMovieArticulatedRig.IBone[] =
    body.value.entity?.rig.bones ?? [];
  const scalar = ({ type }: IAutoMovieJoint): boolean =>
    type !== "fixed" && type !== "spherical";
  const tolerances: Map<string, number> = new Map();
  if (Object.keys(links).length === 0)
    errors.push(
      ...refuse("", {}, "No joint is named.", "Name at least one link."),
    );
  for (const link of Object.keys(links)) {
    const joint: IAutoMovieJoint | undefined = bones.find(
      ({ bone }: IAutoMovieArticulatedRig.IBone): boolean => bone === link,
    )?.joint;
    const follows: string | undefined =
      joint !== undefined &&
      "coupling" in joint &&
      body.value.pose(0).travels[link] === undefined
        ? joint.coupling?.leader
        : undefined;
    if (joint === undefined || !scalar(joint))
      errors.push(
        ...refuse(
          `.${link}`,
          link,
          `${subject} has no one-axis joint named ${link}.`,
          "Name a link whose joint turns or slides.",
        ),
      );
    else if (follows !== undefined)
      errors.push(
        ...refuse(
          `.${link}`,
          link,
          `The movement of ${link} follows ${follows}.`,
          `State the value of ${follows}.`,
        ),
      );
    else
      tolerances.set(
        link,
        joint.type === "prismatic"
          ? AutoMovieCoreFilmTolerance.REFINEMENT
          : AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
      );
  }
  if (!window.success || errors.length !== 0)
    return { success: false, value: null, errors };

  const times: readonly number[] = listConditionTimes(window.value, reads.step);
  return {
    success: true,
    value: readConditionVerdict(
      window.value,
      [...tolerances].flatMap(
        ([link, tolerance]: [
          string,
          number,
        ]): IAutoMovieMotionConditionVerdict.IBreach[] => {
          const required: number = links[link]!;
          const value = (t: number): number =>
            body.value.pose(t).travels[link] ?? 0;
          return findConditionBreaches(
            (t: number): number => Math.abs(value(t) - required) - tolerance,
            times,
          ).map(
            (
              span: IMotionConditionSpan,
            ): IAutoMovieMotionConditionVerdict.IBreach => ({
              ...span,
              subject,
              other: link,
              measured: value(span.seconds),
              required,
            }),
          );
        },
      ),
    ),
  };

  function refuse(
    at: string,
    value: unknown,
    reason: string,
    fix: string,
  ): readonly MovementError[] {
    return refuseMovement(
      {
        kind: "type",
        path: `${path}.links${at}`,
        value,
        expected: "the links of one-axis joints",
        feasible: {
          kind: "alternatives",
          values: bones
            .filter(({ joint }: IAutoMovieArticulatedRig.IBone): boolean =>
              scalar(joint),
            )
            .map(({ bone }: IAutoMovieArticulatedRig.IBone): string => bone),
        },
        reason,
        fix,
        location: { subject },
      },
      null,
    ).errors;
  }
}
