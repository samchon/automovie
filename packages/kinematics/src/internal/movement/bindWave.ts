import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPose,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareSerpenoid } from "./prepareSerpenoid";
import { prepareTransverse } from "./prepareTransverse";

/** Measure the ordered neutral chain once, before binding its travelling wave. */
export function bindWave(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  source: Extract<IEntityClock["source"], { type: "entity" }>,
): IAutoMovieMotionMovementOutput {
  const { course, model, start = 0, end = Infinity } = source;
  const wave = source.travels?.[0];
  function refuse(
    reason: string,
    field = "travels.0",
    value: unknown = wave,
  ): IAutoMovieMotionMovementOutput {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, field, value, reason)],
      },
    };
  }
  if (!(wave && (wave.type === "wave" || wave.type === "chainWave")) ||
      source.travels?.length !== 1 || source.loads?.length ||
      (course && (course.type !== "placement" || course.carrier)))
    return refuse("Use one travelling wave with a fixed head position.");
  const neutral: Frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: Q.identity(),
  };
  const placement = course?.placement ?? neutral;
  const { frequency, phase = 0, shape, plane, hinges = [] } = wave;
  function prepare(lengths: readonly number[], wavelength: number) {
    return shape.type === "serpenoid"
      ? prepareSerpenoid(
          lengths,
          wavelength,
          frequency,
          phase,
          shape.winding,
          shape.bias ?? 0,
          plane,
          placement,
          start,
          end,
        )
      : prepareTransverse(
          lengths,
          wavelength,
          frequency,
          phase,
          shape.type === "quadratic" ? shape.tailRatio : shape.amplitudes,
          plane,
          placement,
          start,
          end,
        );
  }
  if (!model) {
    if (wave.type !== "wave" || hinges.length)
      return refuse("Supply a rig for the chain hinges.");
    const plan = prepare(wave.links, wave.wavelength);
    if (!plan)
      return refuse("Use finite positive lengths and keep adjacent links from folding back.");
    return {
      type: "movement",
      occurrence,
      value: { success: true, value: { bodies: plan.parts() } },
    };
  }
  const { id, target, scope } = model;
  const ref = { id, target, scope };
  const result = movementEntity(request, ref);
  if (!result.success) return { type: "movement", occurrence, value: { success: false, value: null,
    errors: result.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
  const entity = result.value;
  const driven = new Set(hinges);
  const rig = prepareEntityRig(entity, driven);
  if (!rig || driven.size !== hinges.length)
    return refuse("Drive each hinge exactly once.");
  const bones = new Map(entity.rig.bones.map((bone) => [bone.bone, bone]));
  const restPose = { root: neutral, links: {}, travels: {} };
  if (!rig.admits(restPose))
    return refuse("The chain must admit the neutral pose.");
  const rest = rig.prepared.links!(hinges)(restPose);
  let lengths: readonly number[];
  let wavelength: number;
  if (wave.type === "chainWave") {
    const dimensions = request.model.product(ref, { type: "dimensions" });
    if (!dimensions.success) return { type: "movement", occurrence, value: { success: false, value: null,
      errors: dimensions.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
    const total = dimensions.value[wave.length];
    if (!(total !== undefined &&
      total > 0))
      return refuse("Name the total chain length.", "travels.0.length", wave.length);
    const stations = [
      0,
      ...hinges.map((name) => -rest[name]!.position.z),
      total,
    ];
    lengths = stations.slice(1).map((station, i) => station - stations[i]!);
    wavelength = total * wave.wavelengthRatio;
  } else {
    lengths = wave.links;
    wavelength = wave.wavelength;
  }
  const plan = prepare(lengths, wavelength);
  if (!plan || plan.turns.length !== hinges.length)
    return refuse("Use increasing chain stations and a wave that cannot fold back.");
  for (const [i, name] of hinges.entries()) {
    const bone = bones.get(name)!;
    const { joint, parent } = bone;
    if ((i ? parent !== hinges[i - 1] : !parent || bones.get(parent)?.parent !== null) ||
        (joint.type !== "revolute" &&
          joint.type !== "continuous") || joint.coupling)
      return refuse("Order independent hinges from the root to the tail.", "travels.0.hinges." + i, name);
    const axis = Q.rotateVector(rest[name]!.rotation, V.normalize(joint.axis));
    const turn = plan.turns[i]!;
    if (!(V.length(V.cross(axis, plan.axis)) <= 2 * Math.PI * Number.EPSILON &&
      V.dot(axis, plan.axis) > 0) ||
        (joint.type === "revolute" &&
          (turn.fixed - turn.swing < joint.limit.min ||
            turn.fixed + turn.swing > joint.limit.max)))
      return refuse("Align the hinge axis with the wave and admit its full turn.", "travels.0.hinges." + i, name);
  }
  const pose = (time: number): IAutoMovieMotionPose => plan.pose(time, hinges);
  return {
    type: "movement",
    occurrence,
    value: {
      success: true,
      value: {
        bodies: [
          {
            start,
            end,
            entity,
            cycles: [],
            instants: [],
            root: plan.root,
            pose,
            frame: (type, name, time) => rig.frame(pose(time), type, name),
            rate: () => null,
          },
        ],
      },
    },
  };
}
