import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGraspFrame } from "../../internal/grasp/IHumanGraspFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Prepare the handle frame and colliders, retaining the prop's authored findings. */
export function prepareHumanGraspTargetModel(
  prop: IAutoMovieMotionHumanProp,
  handle: string | IAutoMovieAffordance,
  filmTime?: number,
): IAutoMovieResult<IHumanGraspTargetResult, IAutoMovieMotionError, null> {
  const subject: string = prop.subject;
  // The authored id is resolved to its record here, once.
  const id: string = typeof handle === "string" ? handle : handle.id;
  const found: IAutoMovieAffordance | undefined = typeof handle !== "string"
    ? handle
    : prop.affordances?.find(
        (value: IAutoMovieAffordance): boolean => value.id === id,
      );
  if (found === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "handle",
      value: id,
      feasible: {
        kind: "alternatives",
        values: (prop.affordances ?? []).map(
          (value: IAutoMovieAffordance): string => value.id,
        ),
      },
      reason: `Prop ${subject} has no affordance ${id}; it has ${(prop.affordances ?? []).map((value: IAutoMovieAffordance): string => value.id).join(", ") || "none"}`,
      fix: "name one of the prop's affordances, or declare this one on the prop",
    }, filmTime);
  // Bound after narrowing: the hoisted `pointAt` and `read` below read it.
  const affordance: IAutoMovieAffordance = found;
  const shapes: readonly IAutoMoviePhysicalShape[] = prop.shapes ?? [];
  if (shapes.length === 0)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: `Prop ${subject} declares no colliders; a grasp closes the fingers on them`,
      fix: "give the prop the shapes the fingers close on",
    }, filmTime);
  function pointAt(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        affordance.frame.translation,
      ),
    );
  }

  // The handle's width is the prop's own: the authored aperture, or the
  // span along the approach of the collider whose centre lies nearest the
  // grip point. Both are distances in the rigid prop's own frame, which no
  // placement of the prop changes, so the width is read once there.
  const width: number =
    affordance.aperture ??
    ((): number => {
      let nearest: IAutoMoviePhysicalShape = shapes[0]!;
      let nearestDistance: number = AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(
          nearest.transform.position,
          affordance.frame.translation,
        ),
      );
      for (let index: number = 1; index < shapes.length; ++index) {
        const shape: IAutoMoviePhysicalShape = shapes[index]!;
        const candidate: number = AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.subtract(
            shape.transform.position,
            affordance.frame.translation,
          ),
        );
        if (candidate < nearestDistance) {
          nearest = shape;
          nearestDistance = candidate;
        }
      }
      const [low, high]: readonly [number, number] =
        AutoMovieCorePhysics.preparePhysicalShapeSpan(nearest)(
          {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          AutoMovieCoreQuaternion.rotateVector(affordance.frame.rotation, {
            x: 0,
            y: -1,
            z: 0,
          }),
        );
      return high - low;
    })();
  // One fixed palm can bear on a box face while the other bears on the
  // opposite face. Their separation is not a bar radius for either palm.
  // Test the authored marker once in the box frame, before any world pose.
  const palmFace: boolean = (() => {
    const shape = shapes[0];
    if (affordance.grip !== "two-hand" || (affordance.symmetry ?? "none") !== "none" ||
        shapes.length !== 1 || shape?.kind !== "box") return false;
    const inverse = AutoMovieCoreQuaternion.inverse(shape.transform.rotation);
    const marker = AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(affordance.frame.translation, shape.transform.position),
    );
    const outward = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(inverse, affordance.frame.rotation),
      { x: 0, y: 1, z: 0 },
    );
    const axes = ["x", "y", "z"] as const;
    const tolerance = AutoMovieCoreFilmTolerance.REFINEMENT;
    return axes.every((axis) => Math.abs(marker[axis]) <= shape.halfExtents[axis] + tolerance) &&
      axes.some((axis) => Math.abs(outward[axis]) >=
        Math.cos(AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180) &&
        Math.abs(marker[axis] - Math.sign(outward[axis]) * shape.halfExtents[axis]) <= tolerance);
  })();
  function read(frame: IAutoMovieRigidTransform): IHumanGraspFrame {
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      affordance.frame.rotation,
    );
    return {
      point: pointAt(frame),
      approach: AutoMovieCoreQuaternion.rotateVector(turn, {
        x: 0,
        y: -1,
        z: 0,
      }),
      axis: AutoMovieCoreQuaternion.rotateVector(turn, { x: 1, y: 0, z: 0 }),
      width,
      ...(palmFace ? { palmFace: true } : {}),
    };
  }
  const value: IHumanGraspTargetResult = {
    width,
    point: pointAt,
    frame: read,
    at: (
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanGrasp.ITarget => ({
      ...read(frame),
      grip: affordance.grip ?? "power",
      colliders: shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
      ),
    }),
  };
  return { success: true, value };
}

/**
 * The record of `IHumanGraspTargetResult`'s site.
 */
type IHumanGraspTargetResult = {
  /** The measured aperture of the handle, metres. */
  width: number;
  /**
   * The handle's world grip point.
   */
  point: (frame: IAutoMovieRigidTransform) => IAutoMovieVector3;

  /**
   * The handle's grip point, approach, wrapped axis and width.
   */
  frame: (frame: IAutoMovieRigidTransform) => IHumanGraspFrame;

  /**
   * The hand frame with the prop's colliders and the handle's grip kind
   * (`power` when it names none).
   */
  at: (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanGrasp.ITarget;
};
