import { AutoMovieEngineMotionSampling, AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { DEPTH } from "./DEPTH";
import { OUTSIDE } from "./OUTSIDE";
import { EXTENSION } from "./EXTENSION";
import type { IPalmOffer } from "./IPalmOffer";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import { UP as AQUATIC_TEAM_BASE_UP } from "./UP";
import { prepareTransfer } from "./prepareTransfer";
import { ELBOW_OUT } from "./ELBOW_OUT";
import { ELBOW_DOWN } from "./ELBOW_DOWN";
import { ELBOW_BACK } from "./ELBOW_BACK";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { RISE } from "./RISE";

/**
 * Prepare the base swimmer's independent palm offer.
 * Parameter context: The base performer and selected supporting side.
 * Parameter water: The common world water surface, metres.
 * Parameter peak: The timed figure apex, in action seconds.
 * Parameter apex: The base's own figure key at the apex.
 * Returns: A pose writer for the supporting part of the figure.
 */
export function prepare(
  context: AquaticPostureContext,
  water: number,
  peak: number,
  apex: IAutoMovieMotionHumanPosture,
): (
  shaped: IAutoMovieMotionHumanPosture,
  t: number,
  weight: number,
  immersion: number,
) => IAutoMovieMotionHumanPosture {
  const { body, entry, params }: AquaticPostureContext = context;
  const sides: readonly AutoMovieHumanSide[] =
    params.side === undefined ? ["left", "right"] : [params.side];
  const markers: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(
      body,
      sides.flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
        `${side}Hand`,
        `${side}LowerArm`,
      ]),
    );
  const world = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.posture.yaw,
  });
  const fingers: IAutoMovieVector3 = humanFrameForward(entry.posture.yaw);
  const size: number = body.measure.stature;
  const depth: number = water - size * DEPTH;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The palm is offered ahead of the base's own shoulder at the figure's
  // apex, at the apex depth, a little outside it, and as far ahead as an
  // arm extended to `EXTENSION` of its length reaches there.
  const shoulders: ReturnType<ReturnType<typeof aquaticPostureMarkers>> =
    aquaticPostureMarkers(
      body,
      sides.map(
        (side: AutoMovieHumanSide): AutoMovieHumanoidBone =>
          `${side}UpperArm`,
      ),
    )(apex);
  const arm: number = body.measure.upperArm + body.measure.forearm;
  function offer(side: AutoMovieHumanSide): IAutoMovieVector3 {
    const shoulder: IAutoMovieVector3 =
      shoulders[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!.worldPosition;
    const out: number = OUTSIDE * body.measure.shoulderHalfWidth;
    const up: number = depth - shoulder.y;
    const ahead: number = Math.sqrt(
      Math.max(0, (EXTENSION * arm) ** 2 - up ** 2 - out ** 2),
    );
    return AutoMovieEngineVector3.add(
      shoulder,
      world({ x: (side === "left" ? 1 : -1) * out, y: 0, z: ahead }),
    );
  }
  // Preserve the palm's set position. If the shoulder stays too high, the
  // arm reaches almost straight down and its wrist cannot offer a level palm.
  // Give the forearm room to turn by bringing the shoulder within one upper
  // arm length of the palm's apex depth.
  const shoulderDrop: number = Math.max(
    0,
    ...sides.map(
      (side: AutoMovieHumanSide): number =>
        shoulders[
          AutoMovieEngineBoneIndex[
            side === "left" ? "leftUpperArm" : "rightUpperArm"
          ]
        ]!.worldPosition.y -
        (depth + body.measure.upperArm),
    ),
  );
  const palms: readonly IPalmOffer[] = sides.map(
    (side: AutoMovieHumanSide): IPalmOffer => {
      const contact: IAutoMovieVector3 = humanHandPrepareOffset(
        body,
        side,
        "palm",
      )().point;
      const rotation: IAutoMovieQuaternion = prepareRotation(side)({
        fingers,
        palm: AQUATIC_TEAM_BASE_UP,
      });
      return {
        limb: side === "left" ? "leftArm" : "rightArm",
        hand:
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand,
        lower:
          side === "left"
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm,
        at: offer(side),
        transfer: prepareTransfer(contact, rotation),
        // The elbow bends out, down and back of the offered palm.
        elbow: world({
          x: (side === "left" ? 1 : -1) * ELBOW_OUT * body.measure.stature,
          y: -ELBOW_DOWN * body.measure.stature,
          z: -ELBOW_BACK * body.measure.stature,
        }),
      };
    },
  );
  return (
    shaped: IAutoMovieMotionHumanPosture,
    t: number,
    weight: number,
    immersion: number,
  ): IAutoMovieMotionHumanPosture => {
    const lowered: IAutoMovieMotionHumanPosture = aquaticPostureTranslate(
      shaped,
      {
        ...shaped.root,
        y: shaped.root.y - shoulderDrop * immersion,
      },
    );
    const bones: ReturnType<typeof markers> = markers(lowered);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...shaped.limbs };

    // The base's palm rises slightly but stays submerged at the figure apex.
    const near: number = share(Math.max(0, 1 - Math.abs(t - peak) / 0.36));
    const y: number = water - size * (DEPTH + RISE * (1 - near));
    for (const { limb, hand, lower, at, transfer, elbow: offset } of palms) {
      // The elbow bends out, down and back of the offered palm, not toward
      // wherever the figure key holds the sculling arm.
      const palm: IAutoMovieVector3 = { x: at.x, y, z: at.z };
      const elbow: IAutoMovieVector3 = bones[lower]!.worldPosition;
      const goal: IAutoMovieHumanLimbGoal = {
        ...transfer(bones[hand]!, elbow, palm, weight),
        bend: AutoMovieEngineVector3.prepareLerp(
          elbow,
          AutoMovieEngineVector3.add(palm, offset),
        )(weight),
      };
      limbs[limb] = goal;
    }
    return { ...lowered, limbs };
  };
}
