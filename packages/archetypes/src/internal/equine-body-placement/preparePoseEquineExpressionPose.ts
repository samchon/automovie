import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { copyApplyQuadrupedCarrierPose } from "../quadruped-placement/copyApplyQuadrupedCarrierPose";
import { betweenQuadrupedRigDelta } from "../quadruped-placement/betweenQuadrupedRigDelta";
import { moveQuadrupedRigDelta } from "../quadruped-placement/moveQuadrupedRigDelta";

import type { IEquineExpressionPosePrepared } from "./IEquineExpressionPosePrepared";
import type { IEquineExpressionPoseChannels } from "./IEquineExpressionPoseChannels";
import type { IEquineExpressionPosePart } from "./IEquineExpressionPosePart";
import type { IEquineExpressionPoseEar } from "./IEquineExpressionPoseEar";

/**
 * Prepare the re-pose of one sample.
 * Parameter prepared: The source's rest frames and carriers.
 * Returns: The reader of the base ride's sample, the sample's own bone
 * frames, as the shared FK reader reads them from its model, each at its
 * bone's place in AutoMovieArchetypeQuadrupedSkeleton.BONES, and the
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
  const swing: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const raise: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return <Id extends string, D extends string>(
    sample: AutoMovieArchetypeRide.IPose<Id, D>,
    current: readonly (IAutoMovieTransform | undefined)[],
    channels: IEquineExpressionPoseChannels,
  ): AutoMovieArchetypeRide.IPose<Id, D> => {
    const animal: AutoMovieArchetype<Id, D> = sample.archetype;
    const posed: (IAutoMovieTransform | undefined)[] = [...current];
    const trunk: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!;
    const body: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      trunk.rotation,
      inverseTrunk,
    );

    // The neck turns about its root and carries the poll; the head turns about the moved poll.
    if (
      (channels.head !== undefined && channels.head.share > 0) ||
      channels.roll !== 0
    ) {
      const neck: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck]!;
      const head: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!;
      const turned: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          IDENTITY,
          channels.head?.turn.neck ?? IDENTITY,
        )(channels.head?.share ?? 0);

      // A roll turns the turned neck about its own bar and carries the head with it.
      const roll: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(turned, neck.rotation),
            {
              x: 0,
              y: 1,
              z: 0,
            },
          ),
        )(channels.roll);
      const turnNeck: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(roll, turned);
      const turnHead: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(
          roll,
          AutoMovieEngineQuaternion.prepareSlerp(
            IDENTITY,
            channels.head?.turn.head ?? IDENTITY,
          )(channels.head?.share ?? 0),
        );
      posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck] = {
        ...neck,
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turnNeck, neck.rotation),
        ),
      };
      posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head] = {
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
      const tail: IAutoMovieTransform = current[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!;
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        swing(channels.tail.swing),
        raise(channels.tail.raise),
      );
      posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = {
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
      posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.head]!.rotation,
      inverseHead,
    );
    const parts: IAutoMovieModelPart[] = animal.parts.map(
      (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
        const place: IEquineExpressionPosePart = prepared.parts[index]!;
        const carrier: AutoMovieArchetypeQuadrupedBody.Bone = place.carrier;
        const source: IAutoMovieTransform =
          part.transform ??
          AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 });
        let frame: IAutoMovieTransform =
          posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]] !==
          current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]]
            ? moveQuadrupedRigDelta(source, carrier, deltas, part.id)
            : AutoMovieArchetypeFrame.copy(source);
        if (place.role === "leftEar" || place.role === "rightEar")
          frame = ear(
            part,
            frame,
            channels.ears[place.role === "leftEar" ? "left" : "right"],
            place.role === "leftEar" ? 1 : -1,
            head,
          );
        else if (place.role === "jaw" && channels.jaw !== 0)
          frame = about(
            frame,
            start(part, frame),
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineQuaternion.rotateVector(head, {
                x: 1,
                y: 0,
                z: 0,
              }),
            )(channels.jaw),
          );
        else if (place.role === "lip" && channels.lip !== 0)
          frame = about(
            frame,
            start(part, frame),
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineQuaternion.rotateVector(head, {
                x: 1,
                y: 0,
                z: 0,
              }),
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
        return posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]] !==
          current[AutoMovieArchetypeQuadrupedSkeleton.INDEX[carrier]]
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

/**
 * Turn an ear about its root toward its carriage, carried into the current
 * head's frame.
 */
function ear(
  part: IAutoMovieModelPart,
  frame: IAutoMovieTransform,
  channel: IEquineExpressionPoseEar | undefined,
  sign: number,
  head: IAutoMovieQuaternion,
): IAutoMovieTransform {
  if (channel === undefined || channel.share <= 0) return frame;
  const now: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    head,
    AutoMovieEngineVector3.normalize({
      x: sign * channel.direction.x,
      y: channel.direction.y,
      z: channel.direction.z,
    }),
  );
  return about(
    frame,
    start(part, frame),
    AutoMovieEngineQuaternion.prepareSlerp(
      IDENTITY,
      AutoMovieEngineMath.rotationBetween(now, wanted),
    )(channel.share),
  );
}

/**
 * The end of a part's local +Y from which it hangs: a bar's start, a plate's
 * root.
 */
function start(
  part: IAutoMovieModelPart,
  frame: IAutoMovieTransform,
): IAutoMovieVector3 {
  const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
  const length: number =
    geometry.type === "primitive" &&
    (geometry.shape.type === "box" ||
      geometry.shape.type === "cylinder" ||
      geometry.shape.type === "capsule")
      ? geometry.shape.height
      : 0;
  return AutoMovieEngineVector3.subtract(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: length / 2,
      z: 0,
    }),
  );
}

/**
 * A rigid turn of a frame about a pivot.
 */
function about(
  frame: IAutoMovieTransform,
  pivot: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.move(
    {
      rotation,
      translation: AutoMovieEngineVector3.subtract(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
    },
    frame,
  );
}

/**
 * The identity turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
