import type { IAutoMoviePhysicalHandoff, IAutoMoviePhysicalMaterial, IAutoMoviePhysicalSegment, IAutoMoviePhysicalShape, IAutoMoviePhysicalSimulationInput, IAutoMovieRigidTransform } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "../physical-simulation/hasPhysicalHandoff";
import { createNativePhysicalGeometryQueries } from "../physical-geometry/createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryContact } from "../physical-geometry/preparePhysicalGeometryContact";
import { preparePhysicalGeometryMinimumY } from "../physical-geometry/preparePhysicalGeometryMinimumY";
import { preparePhysicalGeometryShape } from "../physical-geometry/preparePhysicalGeometryShape";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { isPhysicalProfilePairExcluded } from "../physical-profile/isPhysicalProfilePairExcluded";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { prepareProjectPhysicalJointRotation } from "../physical-joint-targets/prepareProjectPhysicalJointRotation";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";
import type { IAssertPhysicalReturnPathReturnReceiver } from "./IAssertPhysicalReturnPathReturnReceiver";
import type { IAssertPhysicalReturnPathReturnShape } from "./IAssertPhysicalReturnPathReturnShape";
import type { IAssertPhysicalReturnPathShapePair } from "./IAssertPhysicalReturnPathShapePair";

/**
 * Reject an obstructed C1 return before advancing native bodies. This checks
 * the complete next kinematic articulation against current dynamic receivers,
 * the floor, admitted self pairs and fixed pivots. It is a discrete path
 * admission, not a continuous collision or dynamically feasible control
 * certificate.
 */
export function prepareAssertPhysicalReturnPath(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
): (tick: number, phase: "before" | "after") => void {
  const nativeRate: number = input.rate * input.substeps!;
  const tolerance: number = input.contactTolerance!;
  const geometry = bound.geometry ?? createNativePhysicalGeometryQueries();
  const jointReads = input.bodies.map((body) =>
    body.profile.joints.map((joint) => ({
      joint,
      parentAnchor: preparePhysicalSupportPoint(
        joint.parentFrame.position,
      ),
      childAnchor: preparePhysicalSupportPoint(
        joint.childFrame.position,
      ),
      project: prepareProjectPhysicalJointRotation(joint),
    })),
  );
  const shapes: readonly IAssertPhysicalReturnPathReturnShape[] = input.bodies.flatMap(
    (body: IAutoMoviePhysicalSimulationInput.IBody, at): IAssertPhysicalReturnPathReturnShape[] =>
      body.profile.segments.flatMap(
        (segment: IAutoMoviePhysicalSegment, index): IAssertPhysicalReturnPathReturnShape[] =>
          segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): IAssertPhysicalReturnPathReturnShape => {
              const collider = { body: body.id, bone: segment.bone, shape };
              return {
                body: at,
                segment: index,
                geometry: preparePhysicalGeometryShape(geometry, collider),
                minimumY: preparePhysicalGeometryMinimumY(geometry, collider),
                compression:
                  body.profile.materials.find(
                    (material: IAutoMoviePhysicalMaterial): boolean =>
                      material.id === shape.material,
                  )?.maximumCompression ?? 0,
              };
            },
          ),
      ),
  );
  // Keep each returning body's shapes and each shape's receivers in the
  // same profile order as the original checks.
  const byBody: IAssertPhysicalReturnPathShapePair[][] = input.bodies.map(() => []);
  for (const source of shapes)
    byBody[source.body]!.push({
      source,
      receivers: shapes.filter(
        (receiver: IAssertPhysicalReturnPathReturnShape): boolean =>
          source !== receiver &&
          (receiver.body !== source.body ||
            !isPhysicalProfilePairExcluded(
              input.bodies[source.body]!.profile,
              source.geometry.collider.bone,
              receiver.geometry.collider.bone,
            )),
      ).map((receiver): IAssertPhysicalReturnPathReturnReceiver => ({
        receiver,
        contact: preparePhysicalGeometryContact(
          geometry,
          source.geometry,
          receiver.geometry,
        ),
      })),
    });
  return (tick, phase) => {
    if (
      !bound.handoffs.some(
        (
          state: readonly (IAutoMoviePhysicalHandoff | undefined)[] | undefined,
        ): boolean => hasPhysicalHandoff(state),
      )
    )
      return;
    const t: number = tick / nativeRate;
    const poses: readonly (readonly IAutoMovieRigidTransform[])[] =
      bound.segments.map((segments: readonly AutoMovieEngineXpbdBody[]) =>
        segments.map(
          (rigid: AutoMovieEngineXpbdBody): IAutoMovieRigidTransform => {
            const predicted: boolean = phase === "before" && rigid.isKinematic();
            return {
              position: predicted
                ? rigid.nextTranslation()
                : rigid.translation(),
              rotation: predicted ? rigid.nextRotation() : rigid.rotation(),
            };
          },
        ),
      );
    function ratioOf(transition: IAutoMoviePhysicalHandoff): number {
      return Math.min(
        1,
        Math.max(
          0,
          (tick - transition.tick) / (transition.duration * nativeRate),
        ),
      );
    }
    for (const [at, body] of input.bodies.entries()) {
      const transitions: readonly (IAutoMoviePhysicalHandoff | undefined)[] =
        bound.handoffs[at] ?? [];
      if (!hasPhysicalHandoff(transitions)) continue;
      for (const [index, { joint, parentAnchor, childAnchor, project }] of jointReads[at]!.entries()) {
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
          const ratio: number = ratioOf(transition);
          const fade: number = 2 * ratio ** 3 - 3 * ratio ** 2 + 1;
          const parent: IAutoMovieRigidTransform = poses[at]![link.parent]!;
          const child: IAutoMovieRigidTransform = poses[at]![link.child]!;
          const distance: number = lengthVector3(
            subtractVector3(
              parentAnchor(parent),
              childAnchor(child),
            ),
          );
          // The return poses are composed in float64; 64 ulps of their scale
          // bound the rounding of the few quaternion products that place an
          // anchor.
          const rounding: number =
            64 *
            Number.EPSILON *
            Math.max(
              1,
              lengthVector3(parent.position),
              lengthVector3(child.position),
            );

          // h00 decreases on [0,1]; the remaining maximum of h10 is 4/27 until
          // s=1/3, then h10(s). Their triangle bound never increases and
          // preserves the measured native entry displacement and velocity
          // without a snap.
          const inherited: number = transitions[link.child]
            ? lengthVector3(transition.position) * fade +
              lengthVector3(transition.velocity) *
                transition.duration *
                (ratio < 1 / 3 ? 4 / 27 : ratio * (1 - ratio) ** 2)
            : body.handoffLimits!.maximumLinearError;
          if (
            distance >
            Math.min(body.handoffLimits!.maximumLinearError, inherited) +
              rounding
          )
            throw new Error(
              `Physical return violates joint anchor envelope: ${body.id}/${joint.id} at ${t}: ${distance} m`,
            );
          const relative: IAutoMovieRigidTransform["rotation"] =
            multiplyQuaternion(
              inverseQuaternion(
                multiplyQuaternion(
                  parent.rotation,
                  joint.parentFrame.rotation,
                ),
              ),
              multiplyQuaternion(
                child.rotation,
                joint.childFrame.rotation,
              ),
            );
          const error: number = lengthVector3(
            rotationVectorLog(
              multiplyQuaternion(
                project(relative),
                inverseQuaternion(relative),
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
              `Physical return violates joint limit envelope: ${body.id}/${joint.id} at ${t}: ${error} rad`,
            );
        }
      }
      if (phase === "after") continue;
      for (const { source, receivers } of byBody[at]!) {
        const transition: IAutoMoviePhysicalHandoff | undefined =
          transitions[source.segment];
        if (transition === undefined) continue;
        const ratio: number = ratioOf(transition);
        const allowance: number =
          tolerance +
          body.handoffLimits!.maximumLinearError *
            (2 * ratio ** 3 - 3 * ratio ** 2 + 1);
        const pose: IAutoMovieRigidTransform = poses[at]![source.segment]!;
        const clearance: number = source.minimumY(pose) - input.floor;
        if (clearance < -source.compression - allowance)
          throw new Error(
            `Physical return intersects floor: ${body.id}/${source.geometry.collider.bone} at ${t}: ${clearance} m`,
          );
        for (const { receiver, contact: measure } of receivers) {
          const contact = measure(
            pose,
            poses[receiver.body]![receiver.segment]!,
            t,
          );
          if (
            contact &&
            contact.separation <
              -(source.compression + receiver.compression) - allowance
          )
            throw new Error(
              `Physical return intersects receiver: ${body.id}/${source.geometry.collider.bone} with ${receiver.geometry.collider.body}/${receiver.geometry.collider.bone} at ${t}: ${contact.separation} m`,
            );
        }
      }
    }
  };
}
