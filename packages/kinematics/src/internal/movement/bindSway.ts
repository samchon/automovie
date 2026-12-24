import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
  IAutoMovieMotionMoved as Moved,
} from "@automovie/interface";
import { AutoMoviePhysicsWind as Wind } from "@automovie/physics";

import type { IEntityClock } from "./IEntityClock";
import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { prepareEntityRig } from "./prepareEntityRig";

/** Bind the shared wind at the branches' rest midpoints, before any parent bends. */
export function bindSway(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  source: Extract<IEntityClock["source"], { type: "entity" }>,
): IAutoMovieMotionMovementOutput {
  const { course, travels, model, start = 0, end = Infinity } = source;
  const errors: ReturnType<typeof movementFinding>[] = [];
  function failure(): IAutoMovieMotionMovementOutput {
    return {
      type: "movement",
      occurrence,
      value: { success: false, value: null, errors },
    };
  }
  const travel = travels?.[0];
  if (!travel || travel.type !== "sway" || travels?.length !== 1 || !travel.branches.length ||
      source.loads?.length || (course &&
        (course.type !== "placement" ||
        course.carrier))) {
    errors.push(
      movementFinding(
        occurrence,
        "travels",
        travels,
        "Use one nonempty sway on a fixed plant.",
      ),
    );
    return failure();
  }
  if (!Number.isFinite(start))
    errors.push(movementFinding(occurrence, "start", start, "Use a finite start."));
  if (!(end >=
    start))
    errors.push(movementFinding(occurrence, "end", end, "End at or after the start."));
  const wind = structuredClone(travel.wind);
  const field = Wind.prepare(wind);
  if (!field.success) for (const error of field.errors)
    errors.push(movementFinding(occurrence, "travels.0.wind." + error.axis, error.value, error.reason));
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const placement: Frame = course?.placement ?? {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  let entity: IAutoMovieEntity | undefined;
  if (model) {
    const { id, target, scope } = model;
    const result = movementEntity(request, { id, target, scope });
    if (result.success) entity = result.value;
    else for (const error of result.errors)
      errors.push(movementFinding(occurrence, "model", error.value, error.reason, "parameter", error));
  }
  const links = travel.branches.flatMap((item) =>
    "link" in item ? [item.link] : [],
  );
  const driven = new Set(links);
  const rig = entity && prepareEntityRig(entity, driven);
  if (entity && (!rig || !links.length || driven.size !== links.length ||
      entity.rig.bones.some(({ bone, joint }) => joint.type !== "fixed" && !driven.has(bone))))
    errors.push(movementFinding(occurrence, "travels.0.branches", links,
      "Drive each movable hinge exactly once and keep all other joints fixed."));
  if (errors.length || !field.success) return failure();
  let rest: Readonly<Partial<Record<string, Frame>>> | undefined;
  try {
    if (rig)
      rest =
        rig.prepared.links!(links)({ root: placement, links: {}, travels: {} });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    errors.push(movementFinding(occurrence, "model", model?.id, error.message));
    return failure();
  }
  const joints = new Map(
    entity?.rig.bones.map(({ bone, joint }) => [bone, joint]),
  );
  const angles = new Map<string, (time: number) => number>();
  const bodies: Moved.IBody[] = [];
  function limit(time: number): number {
    return Math.max(start, Math.min(end, time));
  }
  for (const [index, item] of travel.branches.entries()) {
    const path: string = "travels.0.branches." + index;
    const frame: Frame | undefined = "link" in item
      ? rest?.[item.link]
      : undefined;
    const beam: Wind.IBranch | undefined = "base" in item
      ? { ...item.branch, base: item.base, direction: item.direction }
      : frame && { ...item.branch, base: frame.position, direction: Q.rotateVector(frame.rotation, x) };
    if (!beam) {
      errors.push(
        movementFinding(
          occurrence,
          path,
          item,
          "Provide a fixed plant with this branch hinge.",
        ),
      );
      continue;
    }
    const result = Wind.sway(beam, field.value);
    if (!result.success) {
      for (const error of result.errors)
        errors.push(movementFinding(occurrence, path + "." + error.axis, error.value, error.reason));
      continue;
    }
    const sway: Wind.ISway = result.value;
    if (!Number.isFinite(sway.peak)) {
      errors.push(
        movementFinding(
          occurrence,
          path,
          item,
          "The branch needs a finite bend bound.",
        ),
      );
      continue;
    }
    if ("link" in item) {
      const joint = joints.get(item.link);
      if (
        !frame ||
        (joint?.type !== "revolute" &&
        joint?.type !== "continuous") ||
        joint.interlock
      ) {
        errors.push(
          movementFinding(
            occurrence,
            path + ".link",
            item.link,
            "Use an independent hinge.",
          ),
        );
        continue;
      }
      // Longitudinal gusts change the signed slope, never the bend axis.
      // Project the world rotation vector onto the hinge's rest axis.
      const axis: IAutoMovieVector3 = Q.rotateVector(
        frame.rotation,
        V.normalize(joint.axis),
      );
      const first: Wind.IBend = sway(start);
      const projection: number = V.dot(axis, first.axis);
      const peak: number = Math.abs(projection) * sway.peak;
      const steady: number = projection * first.angle(1);
      const gusts: boolean = (wind.gusts?.intensity ?? 0) > 0;
      if (!Number.isFinite(steady) || (joint.type === "revolute" &&
          (joint.limit.min > (gusts ? -peak : steady) ||
            joint.limit.max < (gusts ? peak : steady)))) {
        errors.push(
          movementFinding(
            occurrence,
            path + ".link",
            item.link,
            "The wind can exceed this hinge's range.",
          ),
        );
        continue;
      }
      angles.set(
        item.link,
        gusts ? (time) => projection * sway(time).angle(1) : () => steady,
      );
    } else {
      const initial = Rotation.shortestArcBetween(x, item.direction);
      const base: IAutoMovieVector3 = { ...item.base };
      function root(time: number): Frame {
        const bend: Wind.IBend = sway(limit(time));
        return {
          position: { ...base },
          rotation: Q.multiply(
            Rotation.axisAngle(bend.axis, bend.angle(1)),
            initial,
          ),
        };
      }
      bodies.push({
        start,
        end,
        cycles: [],
        instants: [],
        root,
        frame: () => null,
        rate: () => null,
        pose: (time) => ({ root: root(time), links: {}, travels: {} }),
      });
    }
  }
  if (errors.length) return failure();
  if (rig && entity) {
    function root(): Frame {
      return structuredClone(placement);
    }
    function pose(time: number): IAutoMovieMotionPose {
      const t: number = limit(time);
      const values: Record<string, number> = Object.create(null);
      for (const [link, sample] of angles) values[link] = sample(t);
      return { root: root(), travels: values, links: {} };
    }
    bodies.push({
      start,
      end,
      entity,
      cycles: [],
      instants: [],
      root,
      pose,
      frame: (type, id, time) => rig.frame(pose(time), type, id),
      rate: () => null,
    });
  }
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { wind, bodies } },
  };
}
