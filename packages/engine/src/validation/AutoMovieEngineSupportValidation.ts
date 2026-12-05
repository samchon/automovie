import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieCapsuleProxy,
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
  IAutoMovieValidation,
  IAutoMovieVector3,
  type IAutoMovieDetectFreeFall,
  type IAutoMovieDetectSupportToppling,
  type IAutoMovieFootContactWindow,
  type IAutoMovieFreeFallResult,
  type IAutoMovieHullEdge,
  type IAutoMovieResolvedBone,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieSupportResult,
  type IAutoMovieValidateBalanceSupport,
  type IAutoMovieValidateFootSkate,
  type IAutoMovieValidateGroundContact,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../kinematics";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineSpace } from "../space";
import { AutoMovieEngineShapeValidation } from "./AutoMovieEngineShapeValidation";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { CENTER_BONE_EXPECTED } from "../internal/support-validation/CENTER_BONE_EXPECTED";
import { CENTER_BONE_REACHABLE } from "../internal/support-validation/CENTER_BONE_REACHABLE";
import { DEFAULT_FALL_DURATION } from "../internal/support-validation/DEFAULT_FALL_DURATION";
import { DEFAULT_FOOT_BONES } from "../internal/support-validation/DEFAULT_FOOT_BONES";
import { DEFAULT_FPS } from "../internal/support-validation/DEFAULT_FPS";
import { DEFAULT_MARGIN } from "../internal/support-validation/DEFAULT_MARGIN";
import { DEFAULT_MAX_HORIZONTAL_SPEED } from "../internal/support-validation/DEFAULT_MAX_HORIZONTAL_SPEED";
import { DEFAULT_SAMPLE_RATE } from "../internal/validation-shared/DEFAULT_SAMPLE_RATE";
import { DEFAULT_VELOCITY } from "../internal/support-validation/DEFAULT_VELOCITY";
import type { IGroundPenetration } from "../internal/formation-ground-admission/IGroundPenetration";
import type { ITimedPosition } from "../internal/support-validation/ITimedPosition";
import { MARGIN_EXPECTED } from "../internal/support-validation/MARGIN_EXPECTED";
import { SUPPORT_BONES_EXPECTED } from "../internal/support-validation/SUPPORT_BONES_EXPECTED";
import { SUPPORT_BONE_EXPECTED } from "../internal/support-validation/SUPPORT_BONE_EXPECTED";
import { SUPPORT_BONE_REACHABLE } from "../internal/support-validation/SUPPORT_BONE_REACHABLE";
import { admitMotionSampleRate } from "../internal/validation-shared/admitMotionSampleRate";
import { empty } from "../internal/support-validation/empty";
import { horizontalSpeed } from "../internal/support-validation/horizontalSpeed";
import { prepareValidationPose } from "../internal/validation-shared/prepareValidationPose";
import { prepareWeightedCenterOfMass } from "../internal/support-validation/prepareWeightedCenterOfMass";
import { sampleWindow } from "../internal/support-validation/sampleWindow";

/** Validate support, balance, ground contact and foot skate. */
export namespace AutoMovieEngineSupportValidation {
  /**
   * Advise free fall for an unsupported, unattached body that is not already
   * falling.
   */
  export function detectFreeFall(
    props: IAutoMovieDetectFreeFall.IProps,
  ): IAutoMovieFreeFallResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const margin: number =
      props.margin === undefined ? DEFAULT_MARGIN : props.margin;
    const fallDuration: number =
      props.fallDuration === undefined
        ? DEFAULT_FALL_DURATION
        : props.fallDuration;
    const node: string | null = props.node ?? null;

    if (margin < 0) {
      collector.push(
        "range",
        `${path}.margin`,
        `margin must be >= 0, but was ${margin}`,
        margin,
      );
      return empty(collector);
    }
    if (fallDuration <= 0) {
      collector.push(
        "range",
        `${path}.fallDuration`,
        `fallDuration must be > 0, but was ${fallDuration}`,
        fallDuration,
      );
      return empty(collector);
    }

    const supported: boolean =
      props.support.length > 0 &&
      AutoMovieEngineMath.preparePointHullDistance(
        AutoMovieEngineMath.prepareConvexHull2D()(props.support),
      )(props.centerOfMass) <= margin;
    const expectedToFall: boolean =
      props.body !== null && !supported && !props.attached && !props.falling;
    if (!expectedToFall) return empty(collector);

    const event: IAutoMovieInteractionEvent = {
      id: "fall:0",
      kind: "fall",
      source: "sampledProximity",
      time: 0,
      actor: node,
      target: null,
      object: null,
      point: props.centerOfMass,
      actionIndex: null,
      reaction: null,
    };
    if (props.physicsIntent !== undefined)
      return {
        validation: collector.toValidation(),
        events: [event],
        trajectory: null,
      };

    collector.warn(
      "physics",
      `${path}.gravity`,
      `object${node === null ? "" : ` "${node}"`} is unsupported and would fall`,
      props.centerOfMass,
    );
    const trajectory: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
      node ?? "object",
      {
        origin: props.centerOfMass,
        velocity: props.velocity ?? DEFAULT_VELOCITY,
        gravity: props.gravity ?? AutoMovieEngineGravity.DOWN,
      },
      fallDuration,
      props.fps ?? DEFAULT_FPS,
    );
    return {
      validation: collector.toValidation(),
      events: [event],
      trajectory,
    };
  }

  /** Advise a topple when an XZ center lies beyond a support hull and margin. */
  export function detectSupportToppling(
    props: IAutoMovieDetectSupportToppling.IProps,
  ): IAutoMovieSupportResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const path: string = props.path ?? "$input";
    const margin: number =
      props.margin === undefined ? DEFAULT_MARGIN : props.margin;
    const node: string | null = props.node ?? null;

    if (props.support.length === 0) {
      collector.push(
        "type",
        `${path}.support`,
        "support must contain at least one contact point",
        props.support,
      );
      return {
        validation: collector.toValidation(),
        events: [],
        toppling: null,
      };
    }
    if (margin < 0) {
      collector.push(
        "range",
        `${path}.margin`,
        `margin must be >= 0, but was ${margin}`,
        margin,
      );
      return {
        validation: collector.toValidation(),
        events: [],
        toppling: null,
      };
    }

    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D()(
      props.support,
    );
    const distance: number = AutoMovieEngineMath.preparePointHullDistance(hull)(
      props.centerOfMass,
    );
    if (distance <= margin)
      return { validation: collector.toValidation(), events: [], toppling: null };

    const edge: IAutoMovieHullEdge = AutoMovieEngineMath.prepareNearestHullEdge(hull)(
      props.centerOfMass,
    );
    const nearest: IAutoMovieVector3 =
      AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
        edge.start,
        edge.end,
      )(props.centerOfMass);
    const fallDirection: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: props.centerOfMass.x - nearest.x,
      y: 0,
      z: props.centerOfMass.z - nearest.z,
    });
    const overshoot: number = distance - margin;
    const event: IAutoMovieInteractionEvent = {
      id: "fall:0",
      kind: "fall",
      source: "sampledProximity",
      time: 0,
      actor: node,
      target: null,
      object: null,
      point: { x: nearest.x, y: props.centerOfMass.y, z: nearest.z },
      actionIndex: null,
      reaction: null,
    };

    if (props.physicsIntent !== undefined)
      return {
        validation: collector.toValidation(),
        events: [event],
        toppling: null,
      };

    collector.warn(
      "physics",
      `${path}.support.overshoot`,
      `object${node === null ? "" : ` "${node}"`} center of mass overhangs its support by ${AutoMovieEngineMath.roundToThousandths(overshoot)}m and would topple`,
      overshoot,
      overshoot,
    );
    return {
      validation: collector.toValidation(),
      events: [event],
      toppling: {
        tipEdgeStart: edge.start,
        tipEdgeEnd: edge.end,
        fallDirection,
        overshoot,
      },
    };
  }

  /**
   * Sample FK within valid support windows, project a single-bone or weighted
   * joint-position center onto XZ, and warn beyond the support hull plus a
   * finite nonnegative margin in metres. Invalid rates and margins give range
   * findings.
   */
  export function validateBalanceSupport(
    props: IAutoMovieValidateBalanceSupport.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number =
      props.sampleRate === undefined ? DEFAULT_SAMPLE_RATE : props.sampleRate;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);
    const reachableBones = topology.reachableBones;
    const readPose = prepareValidationPose(props, topology);

    const sampleRateValid: boolean = admitMotionSampleRate(
      collector,
      path,
      sampleRate,
    );

    const centerOfMass = prepareWeightedCenterOfMass(reachableBones);
    const hullOf = AutoMovieEngineMath.prepareConvexHull2D();
    const reachable = new Map(
      reachableBones.map((bone, place) => [bone, place] as const),
    );
    for (const [supportIndex, support] of props.supports.entries()) {
      const sp: string = `${path}.supports[${supportIndex}]`;
      const centerBone: AutoMovieHumanoidBone | undefined = support.centerBone;
      const margin: number = support.margin ?? DEFAULT_MARGIN;
      // A single-bone override is validated for membership/reachability; the
      // default whole-body COM reads every resolved bone and needs no such gate.
      const centerMissing: boolean =
        centerBone !== undefined && !skeletonBones.has(centerBone);
      // A declared-but-detached bone (its parent chain never reaches a root) is
      // never returned by FK, so reading its resolved position would crash rather
      // than report the malformed rig. Gate on FK-reachability, not just
      // declaration.
      const centerUnreachable: boolean =
        centerBone !== undefined &&
        skeletonBones.has(centerBone) &&
        !reachable.has(centerBone);
      const emptySupport: boolean = support.supportBones.length === 0;
      let missingSupport: boolean = false;
      let unreachableSupport: boolean = false;
      const temporalInvalid: boolean = support.end <= support.start;
      const marginInvalid: boolean = margin < 0;

      if (centerMissing)
        collector.push(
          "type",
          `${sp}.centerBone`,
          CENTER_BONE_EXPECTED,
          centerBone,
        );
      if (centerUnreachable)
        collector.push(
          "type",
          `${sp}.centerBone`,
          CENTER_BONE_REACHABLE,
          centerBone,
        );
      if (emptySupport)
        collector.push(
          "type",
          `${sp}.supportBones`,
          SUPPORT_BONES_EXPECTED,
          support.supportBones,
        );
      const supportAt: number[] = [];
      for (const bone of support.supportBones) {
        const place = reachable.get(bone);
        if (!skeletonBones.has(bone)) {
          missingSupport = true;
          collector.push(
            "type",
            `${sp}.supportBones`,
            SUPPORT_BONE_EXPECTED,
            bone,
          );
        } else if (place === undefined) {
          unreachableSupport = true;
          collector.push(
            "type",
            `${sp}.supportBones`,
            SUPPORT_BONE_REACHABLE,
            bone,
          );
        } else supportAt.push(place);
      }
      if (temporalInvalid)
        collector.push(
          "temporal",
          sp,
          `support window must have end > start, but was [${support.start}, ${support.end}]`,
          { start: support.start, end: support.end },
        );
      if (marginInvalid)
        collector.push("range", `${sp}.margin`, MARGIN_EXPECTED, margin);
      if (
        !sampleRateValid ||
        centerMissing ||
        centerUnreachable ||
        emptySupport ||
        missingSupport ||
        unreachableSupport ||
        temporalInvalid ||
        marginInvalid
      )
        continue;

      // The engine's shared sampling grid (endpoint-inclusive, end-clamped):
      // the same clock footskate/ground/self-intersection step, so the physics
      // validators can never drift onto different frame boundaries.
      const times: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
        support.start,
        support.end,
        sampleRate,
      );
      const centerAt = centerBone === undefined
        ? undefined
        : reachable.get(centerBone);
      for (
        let sampleIndex: number = 0;
        sampleIndex < times.length;
        sampleIndex++
      ) {
        const time: number = times[sampleIndex]!;
        const resolved = readPose(time);
        const centerPosition = centerAt === undefined
          ? centerOfMass(resolved)
          : resolved[centerAt]!.worldPosition;
        // A convex hull also handles a single contact or a collinear pair.
        const hull = hullOf(
          supportAt.map((bone) => resolved[bone]!.worldPosition),
        );
        const distance = AutoMovieEngineMath.preparePointHullDistance(hull)(
          centerPosition,
        );
        if (distance > margin && !suppressed) {
          const roundedMargin: number =
            AutoMovieEngineMath.roundToThousandths(margin);
          const roundedTime: number =
            AutoMovieEngineMath.roundToThousandths(time);
          const overshoot: number = distance - margin;
          const expected: string = `center-of-mass projection must stay within support hull margin ${roundedMargin}m at t=${roundedTime}s (a pose may be deliberately off-balance; mark physicsIntent if it is intended)`;
          const violationPath: string = `${sp}.samples[${sampleIndex}].centerOfMass.supportDistance`;
          collector.warn(
            "physics",
            violationPath,
            expected,
            distance,
            overshoot,
          );
        }
      }
    }

    const validation: IAutoMovieValidation = collector.toValidation();
    return validation;
  }

  /**
   * Sample FK and compare configured foot points and valid capsule endpoints to
   * scalar/height-source ground minus tolerance. A nonpositive rate yields a
   * range finding before the pose sweep.
   */
  export function validateGroundContact(
    props: IAutoMovieValidateGroundContact.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const footBones: readonly AutoMovieHumanoidBone[] =
      props.footBones ?? DEFAULT_FOOT_BONES;
    const tolerance: number = props.tolerance ?? 0;
    const sampleRate: number = props.sampleRate ?? 24;
    const path: string = props.path ?? "$input";
    const groundAt: (x: number, z: number) => number = AutoMovieEngineSpace.groundFunction(
      props.groundY ?? 0,
    );
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);

    // Capsule endpoints are gated up front, exactly like the self-intersection
    // and body-collision validators: a detached or missing endpoint is an error,
    // never a silent skip, so the sweep only ever reads FK-resolved positions.
    const capsules: readonly IAutoMovieCapsuleProxy[] = props.capsules ?? [];
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const reachableBones = topology.reachableBones;
    const readPose = prepareValidationPose(props, topology);
    const capsuleValid: boolean[] = capsules.map(
      (capsule: IAutoMovieCapsuleProxy, capsuleIndex: number): boolean =>
        AutoMovieEngineShapeValidation.validateCapsule(
          capsule,
          `${path}.capsules[${capsuleIndex}]`,
          skeletonBones,
          reachableBones,
          collector,
        ),
    );

    const rateValid: boolean = admitMotionSampleRate(
      collector,
      path,
      sampleRate,
    );
    if (!rateValid) return collector.toValidation();

    const feet = footBones.map((bone) => ({
      bone,
      place: reachableBones.lastIndexOf(bone),
    }));
    const endpoints = capsules.map((capsule) => [
      reachableBones.lastIndexOf(capsule.from),
      reachableBones.lastIndexOf(capsule.to),
    ]);
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
      0,
      props.motion.duration,
      sampleRate,
    ).forEach((time: number, index: number): void => {
      const resolved = readPose(time);
      for (const { bone, place } of feet) {
        const foot: IAutoMovieResolvedBone | undefined = resolved[place];
        if (foot === undefined) continue;
        const y: number = foot.worldPosition.y;
        const ground: number = groundAt(
          foot.worldPosition.x,
          foot.worldPosition.z,
        );
        const minY: number = ground - tolerance;
        if (y < minY && !suppressed)
          collector.warn(
            "physics",
            `${path}.samples[${index}].${bone}.worldPosition.y`,
            `${bone} world y must stay >= ${minY} at t=${AutoMovieEngineMath.roundToThousandths(time)}s (ground ${ground}, tolerance ${tolerance}; a foot usually should not pass through the ground; mark physicsIntent if it is deliberate)`,
            y,
            minY - y,
          );
      }

      capsules.forEach(
        (capsule: IAutoMovieCapsuleProxy, capsuleIndex: number): void => {
          if (!capsuleValid[capsuleIndex]) return;
          // Penetration is linear along a straight capsule over a flat plane or a
          // linear ramp, so its deepest point is at an endpoint: sampling both
          // ends against the (possibly sloped) ground finds the worst dip exactly
          // for a single surface and closely for a heightfield.
          const worst: IGroundPenetration = endpoints[capsuleIndex]!.reduce(
            (
              deepest: IGroundPenetration | null,
              endpoint: number,
            ): IGroundPenetration => {
              const position: IAutoMovieVector3 =
                resolved[endpoint]!.worldPosition;
              const surfaceY: number = position.y - capsule.radius;
              const minY: number = groundAt(position.x, position.z) - tolerance;
              const candidate: IGroundPenetration = {
                surfaceY,
                minY,
                depth: minY - surfaceY,
              };
              return deepest === null || candidate.depth > deepest.depth
                ? candidate
                : deepest;
            },
            null,
          )!;
          if (worst.depth > 0 && !suppressed)
            collector.warn(
              "physics",
              `${path}.samples[${index}].capsules[${capsuleIndex}].lowestY`,
              `capsule (${capsule.from} to ${capsule.to}) lowest surface y must stay >= ${AutoMovieEngineMath.roundToThousandths(worst.minY)} at t=${AutoMovieEngineMath.roundToThousandths(time)}s (radius ${capsule.radius}, tolerance ${tolerance}; a body part usually should not pass through the ground; mark physicsIntent if it is deliberate)`,
              worst.surfaceY,
              worst.depth,
            );
        },
      );
    });

    return collector.toValidation();
  }

  /**
   * Sample admitted contact windows, resolve FK and warn when adjacent foot XZ
   * displacement divided by elapsed seconds exceeds the declared speed. Rates
   * must be positive and contact speed limits nonnegative.
   */
  export function validateFootSkate(
    props: IAutoMovieValidateFootSkate.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const suppressed: boolean = props.physicsIntent !== undefined;
    const sampleRate: number = props.sampleRate ?? DEFAULT_SAMPLE_RATE;
    const path: string = props.path ?? "$input";
    const skeletonBones: Set<AutoMovieHumanoidBone> = new Set(
      props.skeleton.bones.map(
        (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
      ),
    );
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.skeleton);
    const reachable = new Map(
      topology.reachableBones.map((bone, place) => [bone, place] as const),
    );
    const readPose = prepareValidationPose(props, topology);

    const sampleRateValid: boolean = admitMotionSampleRate(
      collector,
      path,
      sampleRate,
    );

    props.contacts.forEach(
      (contact: IAutoMovieFootContactWindow, contactIndex: number): void => {
        const cp: string = `${path}.contacts[${contactIndex}]`;
        const maxHorizontalSpeed: number =
          contact.maxHorizontalSpeed ?? DEFAULT_MAX_HORIZONTAL_SPEED;
        const speedInvalid: boolean = maxHorizontalSpeed < 0;
        const temporalInvalid: boolean = contact.end <= contact.start;
        const declared = skeletonBones.has(contact.bone);
        const place = reachable.get(contact.bone);

        if (!declared)
          collector.push(
            "type",
            `${cp}.bone`,
            `contact bone "${contact.bone}" must exist in the target skeleton`,
            contact.bone,
          );
        // A declared-but-detached bone (its parent chain never reaches a root) is
        // never returned by FK, so reading its resolved position would crash rather
        // than report the malformed rig. Gate on FK-reachability, not just
        // declaration, and skip sampling when it is unreachable.
        const boneUnreachable = declared && place === undefined;
        if (boneUnreachable)
          collector.push(
            "type",
            `${cp}.bone`,
            `contact bone "${contact.bone}" is declared but not reachable from a root bone via forward kinematics`,
            contact.bone,
          );
        if (temporalInvalid)
          collector.push(
            "temporal",
            cp,
            `contact window must have end > start, but was [${contact.start}, ${contact.end}]`,
            { start: contact.start, end: contact.end },
          );
        if (speedInvalid)
          collector.push(
            "range",
            `${cp}.maxHorizontalSpeed`,
            `maxHorizontalSpeed must be >= 0, but was ${maxHorizontalSpeed}`,
            maxHorizontalSpeed,
          );
        if (
          !declared ||
          place === undefined ||
          temporalInvalid ||
          speedInvalid ||
          !sampleRateValid
        )
          return;

        const samples: ITimedPosition[] = sampleWindow(
          contact,
          sampleRate,
          place,
          readPose,
        );
        for (let index: number = 1; index < samples.length; index++) {
          const previous: ITimedPosition = samples[index - 1]!;
          const current: ITimedPosition = samples[index]!;
          const speed: number = horizontalSpeed(previous, current);
          if (speed > maxHorizontalSpeed && !suppressed)
            collector.warn(
              "physics",
              `${cp}.samples[${index}].${contact.bone}.horizontalSpeed`,
              `${contact.bone} planted horizontal speed must stay <= ${maxHorizontalSpeed}m/s between t=${AutoMovieEngineMath.roundToThousandths(previous.time)}s and t=${AutoMovieEngineMath.roundToThousandths(current.time)}s (a planted foot usually should not skate; mark physicsIntent if the slide is deliberate)`,
              speed,
              speed - maxHorizontalSpeed,
            );
        }
      },
    );

    return collector.toValidation();
  }
}
