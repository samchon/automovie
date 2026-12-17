import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionConditionClear,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";
import type { IMotionConditionSpan } from "./IMotionConditionSpan";
import { findConditionBreaches } from "./findConditionBreaches";
import { listConditionTimes } from "./listConditionTimes";
import { measureConditionEnvelope } from "./measureConditionEnvelope";
import { placeConditionOutline } from "./placeConditionOutline";
import { readConditionVerdict } from "./readConditionVerdict";
import { readConditionWindow } from "./readConditionWindow";

/** Judge whether passing bodies keep their distance on the floor. */
export function judgeClear(
  condition: IAutoMovieMotionConditionClear,
  reads: IMotionConditionReads,
  path: string,
): MovementResult<IAutoMovieMotionConditionVerdict> {
  type Frame = (t: number) => IAutoMovieRigidTransform;
  interface IOutline {
    readonly subject: string;
    readonly margin: number;
    readonly radius: number;
    readonly at: (t: number) => readonly IAutoMovieVector3[];
    readonly sampled: readonly (readonly IAutoMovieVector3[])[];
  }
  const {
    movers,
    fixed = [],
  }: IAutoMovieMotionConditionClear = condition;
  const errors: MovementError[] = [];
  const names: Set<string> = new Set();
  if (movers.length === 0)
    errors.push(
      ...refuse("movers", movers, "Nothing moves, so nothing is judged.", "Name at least one mover."),
    );
  const ends: number[] = [];
  const roots: (Frame | undefined)[] = movers.map(
    (mover: IAutoMovieMotionConditionClear.IMover, i: number) => {
      admit(mover, `movers[${i}]`);
      const body: MovementResult<IMotionConditionReads.IBody> = reads.body(
        mover.subject,
        `${path}.movers[${i}].subject`,
      );
      if (!body.success) {
        errors.push(...body.errors);
        return undefined;
      }
      ends.push(body.value.end);
      return (t: number): IAutoMovieRigidTransform => body.value.pose(t).root;
    },
  );
  for (const [i, body] of fixed.entries()) admit(body, `fixed[${i}]`);
  if (errors.length !== 0) return { success: false, value: null, errors };

  const window: MovementResult<IAutoMovieMotionConditionVerdict.IInterval> =
    readConditionWindow(condition, reads, path, Math.max(...ends));
  if (!window.success) return { ...window, value: null };
  const times: readonly number[] = listConditionTimes(window.value, reads.step);

  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieCoreMath.prepareConvexHull2D();
  const moving: IOutline[] = movers.flatMap(
    (mover: IAutoMovieMotionConditionClear.IMover, i: number): IOutline[] => {
      const root: Frame = roots[i]!;
      let { footprint }: IAutoMovieMotionConditionClear.IMover = mover;
      if (footprint === undefined) {
        const extent: ReturnType<IMotionConditionReads["extent"]> =
          reads.extent(mover.subject, `${path}.movers[${i}].footprint`);
        if (!extent.success) {
          errors.push(...extent.errors);
          return [];
        }
        const outline: readonly IAutoMovieVector3[] = measureConditionEnvelope(
          root,
          extent.value,
          times,
        );
        if (outline.length === 0) {
          errors.push(
            ...refuse(
              `movers[${i}].footprint`,
              footprint,
              `The film draws nothing of ${mover.subject} to measure.`,
              "Give the mover a footprint.",
            ),
          );
          return [];
        }
        footprint = { outline, radius: 0 };
      }
      const outline: IAutoMovieVector3[] = hull(footprint.outline);
      const at = (t: number): readonly IAutoMovieVector3[] =>
        placeConditionOutline(root(t), outline);
      const { subject, margin }: IAutoMovieMotionConditionClear.IMover = mover;
      return [
        {
          subject,
          margin,
          radius: footprint.radius,
          at,
          sampled: times.map(at),
        },
      ];
    },
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const standing: IOutline[] = fixed.map(
    ({
      subject,
      margin,
      footprint,
    }: IAutoMovieMotionConditionClear.IFixed): IOutline => {
      const outline: IAutoMovieVector3[] = hull(footprint.outline);
      return {
        subject,
        margin,
        radius: footprint.radius,
        at: (): IAutoMovieVector3[] => outline,
        sampled: times.map((): IAutoMovieVector3[] => outline),
      };
    },
  );
  const breaches: IAutoMovieMotionConditionVerdict.IBreach[] = moving.flatMap(
    (a: IOutline, i: number): IAutoMovieMotionConditionVerdict.IBreach[] =>
      [...moving.slice(i + 1), ...standing].flatMap(
        (b: IOutline): IAutoMovieMotionConditionVerdict.IBreach[] => {
          const required: number = Math.max(a.margin, b.margin);
          const gap = (
            first: readonly IAutoMovieVector3[],
            second: readonly IAutoMovieVector3[],
          ): number =>
            AutoMovieCoreMath.hullDistance2D(first, second) -
            a.radius -
            b.radius;
          return findConditionBreaches(
            (t: number): number => required - gap(a.at(t), b.at(t)),
            times,
            times.map(
              (_: number, k: number): number =>
                required - gap(a.sampled[k]!, b.sampled[k]!),
            ),
          ).map(
            (
              span: IMotionConditionSpan,
            ): IAutoMovieMotionConditionVerdict.IBreach => ({
              ...span,
              subject: a.subject,
              other: b.subject,
              measured: gap(a.at(span.seconds), b.at(span.seconds)),
              required,
            }),
          );
        },
      ),
  );
  return {
    success: true,
    value: readConditionVerdict(window.value, breaches),
  };

  function admit(
    {
      subject,
      margin,
      footprint,
    }:
      | IAutoMovieMotionConditionClear.IMover
      | IAutoMovieMotionConditionClear.IFixed,
    at: string,
  ): void {
    if (names.has(subject))
      errors.push(
        ...refuse(
          `${at}.subject`,
          subject,
          "Two bodies have this name.",
          "Give every mover and fixed body its own name.",
        ),
      );
    names.add(subject);
    if (!(margin >= 0))
      errors.push(
        ...refuse(
          `${at}.margin`,
          margin,
          "A margin is a distance.",
          "Give metres of zero or more.",
        ),
      );
    if (footprint !== undefined && !(footprint.radius >= 0))
      errors.push(
        ...refuse(
          `${at}.footprint.radius`,
          footprint.radius,
          "A radius is a distance.",
          "Give metres of zero or more.",
        ),
      );
    if (footprint?.outline.length === 0)
      errors.push(
        ...refuse(
          `${at}.footprint.outline`,
          footprint.outline,
          "An outline without points has no place.",
          "Give at least one point.",
        ),
      );
  }

  function refuse(
    at: string,
    value: unknown,
    reason: string,
    fix: string,
  ): readonly MovementError[] {
    return refuseMovement(
      {
        kind: "range",
        path: `${path}.${at}`,
        value,
        expected: fix,
        reason,
        fix,
      },
      null,
    ).errors;
  }
}
