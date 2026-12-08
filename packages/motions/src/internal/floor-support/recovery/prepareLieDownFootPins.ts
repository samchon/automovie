import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";
import type { Bones } from "./prepare-lie-down-foot-pins/Bones";
import type { IPinned } from "./prepare-lie-down-foot-pins/IPinned";
import type { Pin } from "./prepare-lie-down-foot-pins/Pin";
import type { Write } from "./prepare-lie-down-foot-pins/Write";
import { preparePin } from "./prepare-lie-down-foot-pins/preparePin";

/**
 * Keep both soles fixed while a standing body lowers before it lies down. Each
 * foot pivots on its own bearing socket from the route's first key. The root's
 * existing averaged trajectory and the displayed foot orientations supply the knee
 * poles and foot rotations for the two-bone solver.
 * Parameter body: The body's sole sockets.
 * Parameter standing: The posed standing feet, in world metres.
 * Parameter landing: The relative bones of the first lowered posture.
 * Returns: The writer for the initial descent.
 */
export function prepareLieDownFootPins(
  body: IAutoMovieMotionHumanBody,
  standing: Bones,
  landing: Bones,
): Write {
  const leftSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "left");
  const rightSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, "right");
  const left: Pin = preparePin(
    body,
    "left",
    body.bones[AutoMovieEngineBoneIndex.leftToes]?.constraint ?? null,
    leftSockets,
    leftSockets(standing),
    leftSockets(landing),
  );
  const right: Pin = preparePin(
    body,
    "right",
    body.bones[AutoMovieEngineBoneIndex.rightToes]?.constraint ?? null,
    rightSockets,
    rightSockets(standing),
    rightSockets(landing),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: Bones,
  ): IAutoMovieMotionHumanPosture => {
    const leftFoot: IPinned = left(
      posture.root,
      bones,
      bones[AutoMovieEngineBoneIndex.leftFoot]!,
      bones[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    );
    const rightFoot: IPinned = right(
      posture.root,
      bones,
      bones[AutoMovieEngineBoneIndex.rightFoot]!,
      bones[AutoMovieEngineBoneIndex.rightLowerLeg]!,
    );
    return {
      ...posture,
      joints: {
        ...posture.joints,
        ...(leftFoot.toes === undefined ? {} : { leftToes: leftFoot.toes }),
        ...(rightFoot.toes === undefined ? {} : { rightToes: rightFoot.toes }),
      },
      limbs: {
        ...posture.limbs,
        leftLeg: leftFoot.goal,
        rightLeg: rightFoot.goal,
      },
    };
  };
}
