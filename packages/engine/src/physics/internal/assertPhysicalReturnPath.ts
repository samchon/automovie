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
export function prepareAssertPhysicalReturnPath(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
): (tick: number, phase: "before" | "after") => void {
  const nativeRate: number = input.rate * input.substeps!;
  const tolerance: number = input.contactTolerance!;
  const shapes: readonly IReturnShape[] = input.bodies.flatMap(
    (body: IAutoMoviePhysicalSimulationInput.IBody, at): IReturnShape[] =>
      body.profile.segments.flatMap(
        (segment: IAutoMoviePhysicalSegment, index): IReturnShape[] =>
          segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): IReturnShape => ({
              body: at,
              segment: index,
              collider: { body: body.id, bone: segment.bone, shape },
              compression:
                body.profile.materials.find(
                  (material: IAutoMoviePhysicalMaterial): boolean =>
                    material.id === shape.material,
                )?.maximumCompression ?? 0,
            }),
          ),
      ),
  );
  // Every receiver a shape of a returning body may meet, by its place in the
  // shapes.
  const receivers: readonly (readonly number[])[] = shapes.map((source) =>
    [...shapes.keys()].filter((place): boolean => {
      const receiver: IReturnShape = shapes[place]!;
      return !(
        source === receiver ||
        (receiver.body === source.body &&
          AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
            input.bodies[source.body]!.profile,
            source.collider.bone,
            receiver.collider.bone,
          ))
      );
    }),
  );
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
          (rigid: AutoMovieEngineXpbdBody): IAutoMovieRigidTransform => ({
            position:
              phase === "before" && rigid.isKinematic()
                ? rigid.nextTranslation()
                : rigid.translation(),
            rotation:
              phase === "before" && rigid.isKinematic()
                ? rigid.nextRotation()
                : rigid.rotation(),
          }),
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
          const ratio: number = ratioOf(transition);
          const fade: number = 2 * ratio ** 3 - 3 * ratio ** 2 + 1;
          const parent: IAutoMovieRigidTransform = poses[at]![link.parent]!;
          const child: IAutoMovieRigidTransform = poses[at]![link.child]!;
          const distance: number = AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEnginePhysics.physicalSupportPoint(
                parent,
                joint.parentFrame.position,
              ),
              AutoMovieEnginePhysics.physicalSupportPoint(
                child,
                joint.childFrame.position,
              ),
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
              AutoMovieEngineVector3.length(parent.position),
              AutoMovieEngineVector3.length(child.position),
            );

          // h00 decreases on [0,1]; the remaining maximum of h10 is 4/27 until
          // s=1/3, then h10(s). Their triangle bound never increases and
          // preserves the measured native entry displacement and velocity
          // without a snap.
          const inherited: number = transitions[link.child]
            ? AutoMovieEngineVector3.length(transition.position) * fade +
              AutoMovieEngineVector3.length(transition.velocity) *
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
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(
                  parent.rotation,
                  joint.parentFrame.rotation,
                ),
              ),
              AutoMovieEngineQuaternion.multiply(
                child.rotation,
                joint.childFrame.rotation,
              ),
            );
          const error: number = AutoMovieEngineVector3.length(
            AutoMovieEnginePhysicalRotationVector.log(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEnginePhysics.projectPhysicalJointRotation(
                  joint,
                  relative,
                ),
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
              `Physical return violates joint limit envelope: ${body.id}/${joint.id} at ${t}: ${error} rad`,
            );
        }
      }
      if (phase === "after") continue;
      for (const [place, source] of shapes.entries()) {
        if (source.body !== at) continue;
        const transition: IAutoMoviePhysicalHandoff | undefined =
          transitions[source.segment];
        if (transition === undefined) continue;
        const ratio: number = ratioOf(transition);
        const allowance: number =
          tolerance +
          body.handoffLimits!.maximumLinearError *
            (2 * ratio ** 3 - 3 * ratio ** 2 + 1);
        const placed: IAutoMoviePreparePhysicalGeometry.ICollider = {
          ...source.collider,
          pose: poses[at]![source.segment]!,
        };
        const clearance: number =
          bound.geometry!.minimumY(placed) - input.floor;
        if (clearance < -source.compression - allowance)
          throw new Error(
            `Physical return intersects floor: ${body.id}/${source.collider.bone} at ${t}: ${clearance} m`,
          );
        for (const other of receivers[place]!) {
          const receiver: IReturnShape = shapes[other]!;
          const contact: ReturnType<
            IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
          > = bound.geometry!.contact(
            placed,
            {
              ...receiver.collider,
              pose: poses[receiver.body]![receiver.segment]!,
            },
            t,
          );
          if (
            contact &&
            contact.separation <
              -(source.compression + receiver.compression) - allowance
          )
            throw new Error(
              `Physical return intersects receiver: ${body.id}/${source.collider.bone} with ${receiver.collider.body}/${receiver.collider.bone} at ${t}: ${contact.separation} m`,
            );
        }
      }
    }
  };
}

/*
 * A shape of a film's bodies and its fixed values.
 */
interface IReturnShape {
  /*
   * Its body's index in the film.
   */
  body: number;

  /*
   * Its segment's index in the body.
   */
  segment: number;

  /*
   * Its record for the geometry's queries, without a pose.
   */
  collider: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">;

  /*
   * Its material's maximum compression, metres.
   */
  compression: number;
}
