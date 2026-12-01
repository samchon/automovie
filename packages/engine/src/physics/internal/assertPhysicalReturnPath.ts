import type {
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysicalRotationVector } from "../AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";

/*
 * Reject an obstructed C1 return before advancing native bodies. This checks
 * the complete next kinematic articulation against current dynamic receivers,
 * the floor, admitted self pairs and fixed pivots. It is a discrete path
 * admission, not a continuous collision or dynamically feasible control
 * certificate.
 */
export function assertPhysicalReturnPath(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
  tick: number,
  phase: "before" | "after",
): void {
  if (
    !bound.handoffs.some(
      (
        state: readonly (IAutoMoviePhysicalHandoff | undefined)[] | undefined,
      ): boolean => hasPhysicalHandoff(state),
    )
  )
    return;
  const nativeRate: number = input.rate * input.substeps!;
  const seconds: number = tick / nativeRate;
  const poses: Record<
    string,
    Record<string, IAutoMovieRigidTransform>
  > = Object.fromEntries(
    bound.segments.map(
      (
        segments: readonly AutoMovieEngineXpbdBody[],
        body: number,
      ): [string, Record<string, IAutoMovieRigidTransform>] => [
        bound.ids[body]!,
        Object.fromEntries(
          segments.map(
            (
              rigid: AutoMovieEngineXpbdBody,
              segment: number,
            ): [string, IAutoMovieRigidTransform] => [
              bound.bones[body]![segment]!,
              {
                position:
                  phase === "before" && rigid.isKinematic()
                    ? rigid.nextTranslation()
                    : rigid.translation(),
                rotation:
                  phase === "before" && rigid.isKinematic()
                    ? rigid.nextRotation()
                    : rigid.rotation(),
              },
            ],
          ),
        ),
      ],
    ),
  );
  const shapes: IAutoMoviePreparePhysicalGeometry.ICollider[] =
    input.bodies.flatMap(
      (
        body: IAutoMoviePhysicalSimulationInput.IBody,
      ): IAutoMoviePreparePhysicalGeometry.ICollider[] =>
        body.profile.segments.flatMap(
          (
            segment: IAutoMoviePhysicalSegment,
          ): IAutoMoviePreparePhysicalGeometry.ICollider[] =>
            segment.shapes.map(
              (
                shape: IAutoMoviePhysicalShape,
              ): IAutoMoviePreparePhysicalGeometry.ICollider => ({
                body: body.id,
                bone: segment.bone,
                shape,
                pose: poses[body.id]![segment.bone]!,
              }),
            ),
        ),
    );
  for (const [at, body] of input.bodies.entries()) {
    const transitions: readonly (IAutoMoviePhysicalHandoff | undefined)[] =
      bound.handoffs[at] ?? [];
    if (!hasPhysicalHandoff(transitions)) continue;
    for (const [index, joint] of body.profile.joints.entries()) {
      const link: IAutoMovieEnginePhysicalBinding.ILink =
        bound.links[at]![index]!;
      if (transitions[link.child] || transitions[link.parent]) {
        if (
          phase === "before" &&
          (bound.joints[at]![index]!.parent.isDynamic() ||
            bound.joints[at]![index]!.child.isDynamic())
        )
          continue;
        const transition: IAutoMoviePhysicalHandoff | undefined =
          transitions[link.child] ?? transitions[link.parent];
        if (!transition) continue;
        const fraction: number = Math.min(
          1,
          Math.max(
            0,
            (tick - transition.tick) / (transition.duration * nativeRate),
          ),
        );
        const fade: number = 2 * fraction ** 3 - 3 * fraction ** 2 + 1;
        const parent: IAutoMovieRigidTransform = poses[body.id]![joint.parent]!;
        const child: IAutoMovieRigidTransform = poses[body.id]![joint.child]!;
        const distance: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            AutoMovieEnginePhysics.physicalSupportPoint(parent, joint.parentFrame.position),
            AutoMovieEnginePhysics.physicalSupportPoint(child, joint.childFrame.position),
          ),
        );
        // The return poses are composed in float64; 64 ulps of their scale bound
        // the rounding of the few quaternion products that place an anchor.
        const rounding: number =
          64 *
          Number.EPSILON *
          Math.max(
            1,
            AutoMovieEngineVector3.length(parent.position),
            AutoMovieEngineVector3.length(child.position),
          );

        // h00 decreases on [0,1]; the remaining maximum of h10 is 4/27 until
        // s=1/3, then h10(s). Their triangle bound never increases and preserves
        // the measured native entry displacement and velocity without a snap.
        const inherited: number = transitions[link.child]
          ? AutoMovieEngineVector3.length(transition.position) * fade +
            AutoMovieEngineVector3.length(transition.velocity) *
              transition.duration *
              (fraction < 1 / 3 ? 4 / 27 : fraction * (1 - fraction) ** 2)
          : body.handoffLimits!.maximumLinearError;
        if (
          distance >
          Math.min(body.handoffLimits!.maximumLinearError, inherited) + rounding
        )
          throw new Error(
            `Physical return violates joint anchor envelope: ${body.id}/${joint.id} at ${seconds}: ${distance} m`,
          );
        const relative: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineQuaternion.multiply(parent.rotation, joint.parentFrame.rotation),
            ),
            AutoMovieEngineQuaternion.multiply(child.rotation, joint.childFrame.rotation),
          );
        const error: number = AutoMovieEngineVector3.length(
          AutoMovieEnginePhysicalRotationVector.log(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEnginePhysics.projectPhysicalJointRotation(joint, relative),
              AutoMovieEngineQuaternion.inverse(relative),
            ),
          ),
        );
        if (
          error >
          body.handoffLimits!.maximumJointViolation *
            (transitions[link.child] ? fade : 1) +
            // 64 ulps of the composed rotations' float64 rounding.
            64 * Number.EPSILON
        )
          throw new Error(
            `Physical return violates joint limit envelope: ${body.id}/${joint.id} at ${seconds}: ${error} rad`,
          );
      }
    }
    if (phase === "after") continue;
    for (const source of shapes)
      if (
        source.body === body.id &&
        transitions[bound.bones[at]!.indexOf(source.bone)]
      ) {
        const transition: IAutoMoviePhysicalHandoff =
          transitions[bound.bones[at]!.indexOf(source.bone)]!;
        const fraction: number = Math.min(
          1,
          Math.max(
            0,
            (tick - transition.tick) / (transition.duration * nativeRate),
          ),
        );
        const allowance: number =
          input.contactTolerance! +
          body.handoffLimits!.maximumLinearError *
            (2 * fraction ** 3 - 3 * fraction ** 2 + 1);
        const material: IAutoMoviePhysicalMaterial =
          body.profile.materials.find(
            (candidate: IAutoMoviePhysicalMaterial): boolean =>
              candidate.id === source.shape.material,
          )!;
        const clearance: number =
          bound.geometry!.minimumY(source) - input.floor;
        if (clearance < -(material.maximumCompression ?? 0) - allowance)
          throw new Error(
            `Physical return intersects floor: ${body.id}/${source.bone} at ${seconds}: ${clearance} m`,
          );
        for (const receiver of shapes) {
          if (
            source === receiver ||
            (receiver.body === source.body &&
              AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
                body.profile,
                source.bone,
                receiver.bone,
              ))
          )
            continue;
          const other: IAutoMoviePhysicalSimulationInput.IBody =
            input.bodies.find(
              (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
                candidate.id === receiver.body,
            )!;
          const compression: number =
            (body.profile.materials.find(
              (material: IAutoMoviePhysicalMaterial): boolean =>
                material.id === source.shape.material,
            )?.maximumCompression ?? 0) +
            (other.profile.materials.find(
              (material: IAutoMoviePhysicalMaterial): boolean =>
                material.id === receiver.shape.material,
            )?.maximumCompression ?? 0);
          const contact: ReturnType<
            IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
          > = bound.geometry!.contact(source, receiver, seconds);
          if (contact && contact.separation < -compression - allowance)
            throw new Error(
              `Physical return intersects receiver: ${body.id}/${source.bone} with ${other.id}/${receiver.bone} at ${seconds}: ${contact.separation} m`,
            );
        }
      }
  }
}
