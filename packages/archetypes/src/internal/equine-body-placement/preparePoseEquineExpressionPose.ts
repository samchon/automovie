import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { EQUINE_LATERAL } from "./EQUINE_LATERAL";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QUADRUPED_SKELETON_BONES } from "../quadruped-anatomy/QUADRUPED_SKELETON_BONES";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import { copyApplyQuadrupedCarrierPose } from "../quadruped-placement/copyApplyQuadrupedCarrierPose";
import { betweenQuadrupedRigDelta } from "../quadruped-placement/betweenQuadrupedRigDelta";
import { moveQuadrupedRigDelta } from "../quadruped-placement/moveQuadrupedRigDelta";

import type { IEquineExpressionPosePrepared } from "./IEquineExpressionPosePrepared";
import type { IEquineExpressionPoseChannels } from "./IEquineExpressionPoseChannels";
import type { IEquineExpressionPosePart } from "./IEquineExpressionPosePart";
import { aboutEquineExpressionPose } from "./aboutEquineExpressionPose";
import { earEquineExpressionPose } from "./earEquineExpressionPose";
import { startEquineExpressionPose } from "./startEquineExpressionPose";
import { UP } from "../world-axes/UP";
import { ZERO } from "../world-axes/ZERO";

/**
 * Prepare the re-pose of one sample.
 * @param prepared The source's rest frames and carriers.
 * @returns The reader of the base ride's sample, the sample's own bone
 * frames, as the shared FK reader reads them from its model, each at its
 * bone's place in QUADRUPED_SKELETON_BONES, and the
 * channels' values: the re-posed sample, at the base sample's placement. The
 * shared FK reader and carrier deltas refuse a malformed model.
 */
export function preparePoseEquineExpressionPose(
  prepared: IEquineExpressionPosePrepared,
): <Id extends string, D extends string>(
  sample: AutoMovieArchetypeRide.IPose<Id, D>,
  current: readonly (IAutoMovieTransform | undefined)[],
  channels: IEquineExpressionPoseChannels,
) => AutoMovieArchetypeRide.IPose<Id, D> {
  const inverseTrunk: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    prepared.trunk,
  );
  const inverseHead: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    prepared.head,
  );
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const swing: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const raise: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(EQUINE_LATERAL);
  return <Id extends string, D extends string>(
    sample: AutoMovieArchetypeRide.IPose<Id, D>,
    current: readonly (IAutoMovieTransform | undefined)[],
    channels: IEquineExpressionPoseChannels,
  ): AutoMovieArchetypeRide.IPose<Id, D> => {
    const animal: AutoMovieArchetype<Id, D> = sample.archetype;
    const posed: (IAutoMovieTransform | undefined)[] = [...current];
    const trunk: IAutoMovieTransform = current[QUADRUPED_SKELETON_INDEX.trunk]!;
    const body: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      trunk.rotation,
      inverseTrunk,
    );

    // The neck turns about its root and carries the poll; the head turns about the moved poll.
    if (
      (channels.head !== undefined && channels.head.share > 0) ||
      channels.roll !== 0
    ) {
      const neck: IAutoMovieTransform = current[QUADRUPED_SKELETON_INDEX.neck]!;
      const head: IAutoMovieTransform = current[QUADRUPED_SKELETON_INDEX.head]!;
      const turned: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          identity,
          channels.head?.turn.neck ?? identity,
        )(channels.head?.share ?? 0);

      // A roll turns the turned neck about its own bar and carries the head with it.
      const roll: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(turned, neck.rotation),
            UP,
          ),
        )(channels.roll);
      const turnNeck: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(roll, turned);
      const turnHead: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(
          roll,
          AutoMovieEngineQuaternion.prepareSlerp(
            identity,
            channels.head?.turn.head ?? identity,
          )(channels.head?.share ?? 0),
        );
      posed[QUADRUPED_SKELETON_INDEX.neck] = {
        ...neck,
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turnNeck, neck.rotation),
        ),
      };
      posed[QUADRUPED_SKELETON_INDEX.head] = {
        ...head,
        translation: AutoMovieEngineVector3.add(
          neck.translation,
          AutoMovieEngineQuaternion.rotateVector(
            turnNeck,
            AutoMovieEngineVector3.subtract(
              head.translation,
              neck.translation,
            ),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turnHead, head.rotation),
        ),
      };
    }

    // The tail turns about its dock in the trunk's frame.
    if (channels.tail.raise !== 0 || channels.tail.swing !== 0) {
      const tail: IAutoMovieTransform = current[QUADRUPED_SKELETON_INDEX.tail]!;
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        swing(channels.tail.swing),
        raise(channels.tail.raise),
      );
      posed[QUADRUPED_SKELETON_INDEX.tail] = {
        ...tail,
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(body, local),
              AutoMovieEngineQuaternion.inverse(body),
            ),
            tail.rotation,
          ),
        ),
      };
    }

    const deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] =
      betweenQuadrupedRigDelta(current, posed);
    const head: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      posed[QUADRUPED_SKELETON_INDEX.head]!.rotation,
      inverseHead,
    );
    const parts: IAutoMovieModelPart[] = animal.parts.map(
      (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
        const place: IEquineExpressionPosePart = prepared.parts[index]!;
        const carrier: AutoMovieArchetypeQuadrupedBody.Bone = place.carrier;
        const source: IAutoMovieTransform =
          part.transform ??
          AutoMovieArchetypeFrame.upright(ZERO);
        let frame: IAutoMovieTransform =
          posed[QUADRUPED_SKELETON_INDEX[carrier]] !==
          current[QUADRUPED_SKELETON_INDEX[carrier]]
            ? moveQuadrupedRigDelta(source, carrier, deltas, part.id)
            : AutoMovieArchetypeFrame.copy(source);
        if (place.role === "leftEar" || place.role === "rightEar")
          frame = earEquineExpressionPose(
            part,
            frame,
            channels.ears[place.role === "leftEar" ? "left" : "right"],
            place.role === "leftEar" ? 1 : -1,
            head,
          );
        else if (place.role === "jaw" && channels.jaw !== 0)
          frame = aboutEquineExpressionPose(
            frame,
            startEquineExpressionPose(part, frame),
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineQuaternion.rotateVector(head, EQUINE_LATERAL),
            )(channels.jaw),
          );
        else if (place.role === "lip" && channels.lip !== 0)
          frame = aboutEquineExpressionPose(
            frame,
            startEquineExpressionPose(part, frame),
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineQuaternion.rotateVector(head, EQUINE_LATERAL),
            )(-channels.lip),
          );
        return {
          ...copyApplyQuadrupedCarrierPose(part),
          transform: frame,
        };
      },
    );
    const frames: IAutoMovieTransform[] = animal.affordances.map(
      (contact: IAutoMovieAffordance, index: number): IAutoMovieTransform => {
        const carrier: AutoMovieArchetypeQuadrupedBody.Bone =
          prepared.contacts[index]!;
        return posed[QUADRUPED_SKELETON_INDEX[carrier]] !==
          current[QUADRUPED_SKELETON_INDEX[carrier]]
          ? moveQuadrupedRigDelta(
              contact.frame,
              carrier,
              deltas,
              contact.id,
            )
          : AutoMovieArchetypeFrame.copy(contact.frame);
      },
    );
    return {
      archetype: animal.reposed(parts, frames),
      placement: AutoMovieArchetypeFrame.copy(sample.placement),
    };
  };
}
