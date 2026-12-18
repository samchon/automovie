import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCourse,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "./IMovementRoot";
import type { MovementError } from "./MovementError";
import type { MovementResult } from "./MovementResult";
import type { PrepareMovement } from "./PrepareMovement";
import { prepareMovementCourse } from "./course/prepareMovementCourse";
import { holdMovementLoad } from "./holdMovementLoad";
import { prepareMovementLoad } from "./prepareMovementLoad";
import { refuseMovement } from "./refuseMovement";
import type { IMovementTravels } from "./travel/IMovementTravels";
import { prepareMovementTravels } from "./travel/prepareMovementTravels";

const ORIGIN: IAutoMovieMotionCourse = {
  type: "placement",
  placement: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/**
 * Move an entity's root on its course while its joints travel.
 *
 * The course and every travel have their own service and source. This one joins
 * them on the film clock: the root as `course * lead`, the joints together, and
 * the cues and cycles of both. The movement plays from its first clock to its
 * last, and a stated start or end holds the pose it has there.
 *
 * @param movement The entity, its course, its travels and its loads.
 * @param prepare The movement service, for a carrier the course names.
 * @returns The carrier's bodies, the entity, its parts and its loads, or the
 *   findings with whatever still plays: the root alone when no joint can move.
 */
export function prepareEntityMovement(
  movement: IAutoMovieMotionMovementEntity,
  prepare: PrepareMovement,
): MovementResult<IAutoMovieMotionMoved> {
  const {
    entity,
    course = ORIGIN,
    travels = [],
    loads = [],
    start,
    end,
  }: IAutoMovieMotionMovementEntity = movement;
  const location: IAutoMovieErrorLocation =
    entity === undefined ? {} : { subject: entity.id };
  for (const field of ["start", "end"] as const) {
    const value: number | undefined = movement[field];
    if (value === undefined) continue;
    const least: number | undefined = field === "end" ? start : undefined;
    if (Number.isNaN(value) || (least !== undefined && !(value > least)))
      return refuseMovement(
        {
          kind: "temporal",
          path: `$input.${field}`,
          value,
          feasible: {
            kind: "range",
            minimum: least ?? null,
            maximum: null,
            unit: "s",
          },
          expected: least === undefined ? "a film second" : "a second after the start",
          reason: "The movement's window is empty.",
          fix: "Give a later end.",
          location,
        },
        null,
      );
  }

  const followed: MovementResult<IMovementRoot> = prepareMovementCourse(
    course,
    travels,
    start ?? 0,
    location,
    prepare,
  );
  if (followed.value === null) {
    if (followed.success)
      throw new Error("An admitted course must provide its root.");
    return { ...followed, value: null };
  }
  const root: IMovementRoot = followed.value;
  const moved: MovementResult<IMovementTravels> | undefined =
    travels.length === 0 && !(course.type === "sail" && course.boom !== undefined)
      ? undefined
      : prepareMovementTravels(
          movement,
          root,
          {
            start: start ?? root.span?.start ?? 0,
            end: end ?? root.span?.end ?? Infinity,
          },
          start ?? root.span?.start ?? 0,
          location,
        );
  const joints: IMovementTravels | null = moved?.value ?? null;
  const errors: MovementError[] = [
    ...(followed.success ? [] : followed.errors),
    ...(moved === undefined || moved.success ? [] : moved.errors),
  ];
  const warnings: MovementError[] = [
    ...(followed.warnings ?? []),
    ...(moved?.warnings ?? []),
  ];

  const clocks: IAutoMovieMotionInterval[] = [root.span, joints?.span].filter(
    (span): span is IAutoMovieMotionInterval => span !== null && span !== undefined,
  );
  const window: IAutoMovieMotionInterval = {
    start:
      start ??
      (clocks.length === 0
        ? -Infinity
        : Math.min(...clocks.map((span): number => span.start))),
    end:
      end ??
      (clocks.length === 0
        ? Infinity
        : Math.max(...clocks.map((span): number => span.end))),
  };
  const within = (t: number): number =>
    Math.max(start ?? -Infinity, Math.min(t, end ?? Infinity));
  const place = (t: number): IAutoMovieRigidTransform => {
    const frame: IAutoMovieRigidTransform = root.at(within(t));
    return joints?.lead === undefined
      ? frame
      : AutoMovieCoreRigidTransform.prepareCompose(frame)(joints.lead(within(t)));
  };
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [...root.instants];
  for (const instant of joints?.instants ?? [])
    if (!instants.some((own) => own.name === instant.name && own.time === instant.time))
      instants.push(instant);
  instants.sort((a, b): number => a.time - b.time);
  const shared: Pick<
    IAutoMovieMotionMoved.IBody,
    "start" | "end" | "instants" | "cycles"
  > = { ...window, instants, cycles: [...(joints?.cycles ?? [])] };

  const body: IAutoMovieMotionMoved.IBody = {
    ...shared,
    ...(entity === undefined ? {} : { entity }),
    root: place,
    pose: (t: number): IAutoMovieMotionPose => ({
      root: place(t),
      links: {},
      travels: joints?.values(within(t)) ?? {},
    }),
    rate: (t: number): IAutoMovieMotionFrameSample | null => {
      if (joints?.lead !== undefined) return null;
      const sample: IAutoMovieMotionFrameSample | null = root.rate(within(t));
      return sample === null || within(t) === t
        ? sample
        : {
            transform: sample.transform,
            velocity: AutoMovieCoreVector3.create(),
            angularVelocity: AutoMovieCoreVector3.create(),
            acceleration: AutoMovieCoreVector3.create(),
          };
    },
  };
  const parts: IAutoMovieMotionMoved.IBody[] = (joints?.parts ?? []).map(
    (read): IAutoMovieMotionMoved.IBody => {
      const at = (t: number): IAutoMovieRigidTransform => read(within(t));
      return {
        ...shared,
        root: at,
        rate: (): null => null,
        pose: (t: number): IAutoMovieMotionPose => ({
          root: at(t),
          links: {},
          travels: {},
        }),
      };
    },
  );
  const bodies: IAutoMovieMotionMoved.IBody[] = [
    ...(course.type === "placement" && course.carrier !== undefined
      ? (prepare(course.carrier, "$input.course.carrier").value?.bodies ?? [])
      : []),
    ...(entity === undefined && parts.length !== 0 ? [] : [body]),
    ...parts,
  ];
  for (const [i, load] of loads.entries()) {
    // A carrier that cannot play its whole motion takes nothing.
    if (errors.length !== 0) {
      bodies.push(holdMovementLoad(load));
      continue;
    }
    const carried: MovementResult<IAutoMovieMotionMoved.IBody> =
      prepareMovementLoad(load, `$input.loads[${i}]`, body, location);
    if (!carried.success) errors.push(...carried.errors);
    warnings.push(...(carried.warnings ?? []));
    bodies.push(carried.value ?? holdMovementLoad(load));
  }
  const noted: { readonly warnings?: MovementError[] } =
    warnings.length === 0 ? {} : { warnings };
  const value: IAutoMovieMotionMoved = {
    bodies,
    ...(joints?.wind === undefined ? {} : { wind: joints.wind }),
  };
  return errors.length === 0
    ? { success: true, value, ...noted }
    : {
        success: false,
        value,
        errors,
        ...noted,
      };
}
