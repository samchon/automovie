import { AutoMovieGeometryQuaternion, AutoMovieGeometryResultOperations, AutoMovieGeometryTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import {
  IAutoMovieGeometryResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieBone,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryError,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryReach,
  type IAutoMovieResult,
} from "@automovie/interface";

import { createGeometryActorReader } from "./createGeometryActorReader";
import type { ILimbReach } from "./geometry-reach/ILimbReach";
import { listRigLimbs } from "./geometry-reach/listRigLimbs";
import { prepareLimbReach } from "./geometry-reach/prepareLimbReach";

/** A remaining distance up to this many model metres counts as reached. */
const REACHED: number = 1e-6;

/**
 * Measure how near every limb of an actor's rig comes to a point.
 *
 * A limb is a run of joints without a branch, so the same question serves the
 * arm of a person, the neck of a horse and the boom of a crane. The base of a
 * limb stays where the actor's pose holds it at that shot-local second, and the
 * joints of the limb move inside the ranges the rig declares.
 *
 * Each limb is named by its last joint. For a limb ending in `leftHand` the
 * values are:
 *
 * - `leftHandGap`: the smallest distance found, in model metres.
 * - `leftHandLengthGap`: what the lengths alone leave, in model metres.
 * - `leftHandReachable`: whether the limb comes to the point inside its ranges.
 *
 * `reachable` holds when any limb does, and `nearestJoint` and `nearestGap`
 * name the limb that comes nearest. A limb without length is left out, and a
 * rig without any limb that has length refuses.
 */
export function measureGeometryReach(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryReach,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );

  const sampledTime: number = request.time ?? 0;

  const found = reader.find(request.actor, request.shot);
  if (!found.success) return found;
  const actor = found.value;

  const target = reader.prepareSelector(
    request.target,
    props.design.world,
    actor.compiled.shot.id,
  )(sampledTime);
  if (!target.success) return target;

  const sampled = reader.prepareSpatial(actor)(sampledTime);
  if (!sampled.success) return sampled;
  const spatial = sampled.value;

  function refuse(
    reason: string,
  ): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
    return AutoMovieGeometryResultOperations.refuseGeometry(
      "measurement",
      reason,
      {
        path: "$input.request.actor",
        value: request.actor,
        location: { subject: request.actor, point: spatial.position },
      },
    );
  }

  const nodeLocal: IAutoMovieVector3 | null = toModelPoint(
    target.value,
    spatial.nodeTransform,
  );
  const localTarget: IAutoMovieVector3 | null =
    nodeLocal === null || spatial.poseRoot === null
      ? nodeLocal
      : toModelPoint(
          nodeLocal,
          AutoMovieGeometryTransform.of(
            spatial.poseRoot.translation,
            spatial.poseRoot.rotation,
          ),
        );
  if (localTarget === null)
    return refuse(
      `Actor "${request.actor}" has a degenerate current scale. Correct its compiled scene transform before reach measurement.`,
    );

  const skeleton = actor.model.skeleton;
  if (skeleton === null)
    return refuse(
      `Actor "${request.actor}" has no skeleton. Bind a rigged model before reach measurement.`,
    );

  // @todo The query names no feature and no base joint. Once
  // `IAutoMovieGeometryQueryReach` has both, measure the chain between them, so
  // that a reach can include the trunk and end at a tool in the hand. Until
  // then every limb is answered and ends at its last joint.
  const limbs: IAutoMovieBone[][] = listRigLimbs(skeleton).filter((limb) =>
    limb
      .slice(1)
      .some((item) => AutoMovieGeometryVector3.length(item.rest.translation) > 0),
  );
  if (limbs.length === 0)
    return refuse(
      `Actor "${request.actor}" has no chain of joints with a length. Correct the rig before reach measurement.`,
    );

  const values: Record<string, number | string | boolean> = { sampledTime };
  let nearestJoint: string = "";
  let nearestGap: number = Number.POSITIVE_INFINITY;
  for (const limb of limbs) {
    const end: string = limb[limb.length - 1]!.bone;
    const reach: ILimbReach = prepareLimbReach(skeleton, limb)(spatial.pose)(
      localTarget,
      REACHED,
    );
    values[`${end}Gap`] = reach.gap;
    values[`${end}LengthGap`] = reach.lengthGap;
    values[`${end}Reachable`] = reach.gap <= REACHED;
    if (reach.gap < nearestGap) {
      nearestGap = reach.gap;
      nearestJoint = end;
    }
  }

  return {
    success: true,
    value: {
      kind: "measurement",
      values: {
        ...values,
        reachable: nearestGap <= REACHED,
        nearestJoint,
        nearestGap,
      },
    },
  };
}

function toModelPoint(
  point: IAutoMovieVector3,
  transform: IAutoMovieTransform,
): IAutoMovieVector3 | null {
  if (
    transform.scale.x === 0 ||
    transform.scale.y === 0 ||
    transform.scale.z === 0
  )
    return null;
  const unrotated: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(transform.rotation),
    AutoMovieGeometryVector3.subtract(point, transform.translation),
  );
  return {
    x: unrotated.x / transform.scale.x,
    y: unrotated.y / transform.scale.y,
    z: unrotated.z / transform.scale.z,
  };
}
