import {
  IAutoMovieBody,
  IAutoMovieCapsuleProxy,
  IAutoMovieInteractionEvent,
  IAutoMovieVector3,
  type IAutoMovieBodyCollisionResult,
  type IAutoMovieClosestSegmentPoints,
  type IAutoMovieCollisionResponse,
  type IAutoMovieDetectBodyCollision,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { prepareWindowSampleTimes } from "../keyframes/motion-sampling/prepareWindowSampleTimes";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { DEFAULT_FRAME_RATE } from "../production-clock/DEFAULT_FRAME_RATE";
import { roundToThousandths } from "../scalar-arithmetic/scalarArithmetic/roundToThousandths";
import { closestPointsBetweenSegments } from "../segment-geometry/segmentDistanceOperations/closestPointsBetweenSegments";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { prepareValidationPose } from "../validation-shared/prepareValidationPose";
import { add } from "../vectors/vector3/add";
import { scale } from "../vectors/vector3/scale";
import { DEFAULT_GAIN } from "./DEFAULT_GAIN";
import type { IPenetration } from "./IPenetration";
import { suggestResponse } from "./suggestResponse";
import { validateActorCapsules } from "./validateActorCapsules";

/**
 * Sample two capsule-proxy actors and return overlap advice, contact events
 * and an optional response.
 */
export function detectBodyCollision(
  props: IAutoMovieDetectBodyCollision.IProps,
): IAutoMovieBodyCollisionResult {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const path: string = props.path ?? "$input";
  const sampleRate: number =
    props.sampleRate === undefined ? DEFAULT_FRAME_RATE : props.sampleRate;
  const gain: number =
    props.gainDegPerImpulse === undefined
      ? DEFAULT_GAIN
      : props.gainDegPerImpulse;
  const suppressed: boolean = props.physicsIntent !== undefined;

  if (sampleRate <= 0) {
    collector.push(
      "range",
      `${path}.sampleRate`,
      `sampleRate must be > 0, but was ${sampleRate}`,
      sampleRate,
    );
    return {
      validation: collector.toValidation(),
      events: [],
      response: null,
    };
  }

  // Validate every capsule against its actor's rig before sampling, the same
  // precondition validateSelfIntersection enforces on itself. A malformed
  // capsule (bone not on the rig, FK-unreachable, non-distinct endpoints, bad
  // radius) resolves to an undefined world position and a NaN distance (or
  // crashes outright, #1056), and `NaN < minimum` is false, so an unguarded
  // run would drop the overlap in silence. These are structural errors, not
  // physics warnings: return before sampling.
  const topologyA: IAutoMovieSkeletonTopology = indexSkeletonTopology(
    props.a.skeleton,
  );
  const topologyB: IAutoMovieSkeletonTopology = indexSkeletonTopology(
    props.b.skeleton,
  );
  const capsulesValid: boolean = [
    validateActorCapsules(props.a, `${path}.a`, topologyA, collector),
    validateActorCapsules(props.b, `${path}.b`, topologyB, collector),
  ].every(Boolean);
  if (!capsulesValid)
    return { validation: collector.toValidation(), events: [], response: null };

  const duration: number = Math.min(
    props.a.motion.duration,
    props.b.motion.duration,
  );
  const times: number[] = prepareWindowSampleTimes(0, duration, sampleRate);
  function positions(
    actor: typeof props.a,
    topology: IAutoMovieSkeletonTopology,
  ): IAutoMovieVector3[][] {
    const read = prepareValidationPose(actor, topology);
    return times.map((t: number): IAutoMovieVector3[] => {
      const positions: IAutoMovieVector3[] = [];
      for (const bone of read(t))
        positions[BONE_INDEX[bone.bone]] = bone.worldPosition;
      return positions;
    });
  }
  const posesA: IAutoMovieVector3[][] = positions(props.a, topologyA);
  const posesB: IAutoMovieVector3[][] = positions(props.b, topologyB);
  const endpoints = ({ from, to, radius }: IAutoMovieCapsuleProxy) => ({
    from,
    first: BONE_INDEX[from],
    last: BONE_INDEX[to],
    radius,
  });
  const capsulesA = props.a.capsules.map(endpoints);
  const capsulesB = props.b.capsules.map(endpoints);
  const pairs = capsulesA.flatMap((first) =>
    capsulesB.map((second) => ({
      first,
      second,
      minimum: first.radius + second.radius,
    })),
  );

  const penetrations: IPenetration[] = [];
  times.forEach((time: number, frame: number): void => {
    for (const { first: ca, second: cb, minimum } of pairs) {
      const closest: IAutoMovieClosestSegmentPoints =
        closestPointsBetweenSegments(
          posesA[frame]![ca.first]!,
          posesA[frame]![ca.last]!,
          posesB[frame]![cb.first]!,
          posesB[frame]![cb.last]!,
        );
      if (closest.distance < minimum)
        penetrations.push({
          frame,
          time,
          from: ca.from,
          otherFrom: cb.from,
          depth: minimum - closest.distance,
          pointA: closest.pointA,
          pointB: closest.pointB,
        });
    }
  });

  const events: IAutoMovieInteractionEvent[] = penetrations.map(
    (
      pen: IPenetration,
      i: number,
    ): {
      id: string;
      kind: "contact";
      source: "sampledProximity";
      time: number;
      actor: string;
      target: string;
      object: null;
      point: IAutoMovieVector3;
      actionIndex: null;
      reaction: null;
    } => ({
      id: `contact:${i}`,
      kind: "contact",
      source: "sampledProximity",
      time: pen.time,
      actor: props.a.node,
      target: props.b.node,
      object: null,
      point: scale(add(pen.pointA, pen.pointB), 0.5),
      actionIndex: null,
      reaction: null,
    }),
  );

  if (suppressed || penetrations.length === 0)
    return { validation: collector.toValidation(), events, response: null };

  penetrations.forEach((pen: IPenetration, i: number): void => {
    collector.warn(
      "physics",
      `${path}.contacts[${i}].distance`,
      `bodies "${props.a.node}" and "${props.b.node}" overlap by ${roundToThousandths(pen.depth)}m at t=${roundToThousandths(pen.time)}s`,
      pen.depth,
      pen.depth,
    );
  });

  // Geometry is already observed. Only a requested response needs authored
  // physical quantities; report both actors' faults without inventing them.
  const beforeResponseAdmission: number = collector.items.length;
  for (const [side, actor] of [
    ["a", props.a],
    ["b", props.b],
  ] as const) {
    const body: IAutoMovieBody | null = actor.body;
    const bodyPath: string = `${path}.${side}.body`;
    if (body === null || body === undefined) {
      collector.push(
        "type",
        bodyPath,
        `actor "${actor.node}" needs an authored physical body with mass and restitution before a collision response can be suggested`,
        body,
      );
      continue;
    }
    if (body.mass <= 0)
      collector.push(
        "range",
        `${bodyPath}.mass`,
        `body "${actor.node}" needs a positive authored mass in kilograms`,
        body.mass,
      );
    if (body.restitution === undefined)
      collector.push(
        "type",
        `${bodyPath}.restitution`,
        `body "${actor.node}" needs an explicitly authored or calibrated body restitution parameter before a collision response can be suggested`,
        body.restitution,
      );
    else
      collector.range(
        `${bodyPath}.restitution`,
        body.restitution,
        0,
        1,
        "body restitution",
      );
  }
  if (collector.items.length !== beforeResponseAdmission)
    return { validation: collector.toValidation(), events, response: null };

  const response: IAutoMovieCollisionResponse = suggestResponse(
    props,
    penetrations,
    sampleRate,
    posesA,
    posesB,
    gain,
  );
  return { validation: collector.toValidation(), events, response };
}
