import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBones, IAutoMovieMotionHumanFrame } from "@automovie/interface";
import { prepareHumanFrameLocal } from "../../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";

import type { IProps as IThrowObjectReleaseProps } from "./IProps";
import { prepareTrunk as throwObjectReleasePrepareTrunk } from "./prepareTrunk";
import { TILT as THROW_OBJECT_FORM_TILT } from "../../throwObject/throw-object-form/TILT";
import { PLACES as THROW_OBJECT_FORM_PLACES } from "../../throwObject/throw-object-form/PLACES";
import { ELBOW as THROW_OBJECT_FORM_ELBOW } from "../../throwObject/throw-object-form/ELBOW";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";

/*
 * The throw's trunk and its release place, read by `throwObject`.
 *
 * The trunk is a twist shared by the chest and the spine with a forward
 * inclination added through the spine and the chest alone (`humanTrunkPoseIncline`
 * with no pelvis share), so a throw performed over a carrier never claims the
 * pelvis. At release the trunk is square to the line and inclined by the
 * style's `throwObjectForm.TILT`, so the release is read from the throwing
 * shoulder of that pose, not of the standing one: where a study gives the
 * elbow's flexion at release (`throwObjectForm.ELBOW`) the wrist stands the
 * shoulder-to-wrist distance that flexion leaves (the law of cosines on the
 * upper arm and the forearm) along the place's direction and the grip the held
 * hand's grip offset beyond it; otherwise the place is the style's
 * `throwObjectForm.PLACES` release from that shoulder. An underarm throw
 * takes its release height from the throwing hip, so the grip passes the
 * same landmark on differently proportioned bodies.
 */

/**
 * The grip's place at release.
 * Parameter props: The thrower, the hand and the style.
 * Returns: The reader of the place, world metres, from the standing posture
 * the places are read on and the hand's world rotation at release.
 */
export function preparePoint({
  body,
  side,
  style,
}: IThrowObjectReleaseProps): (
  standing: IAutoMovieMotionHumanPosture,
  held: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const upperArm: AutoMovieHumanoidBone = `${side}UpperArm`;
  const upperLeg: AutoMovieHumanoidBone = `${side}UpperLeg`;
  const armIndex: number = AutoMovieEngineBoneIndex[upperArm];
  const legIndex: number = AutoMovieEngineBoneIndex[upperLeg];
  const requested: readonly AutoMovieHumanoidBone[] =
    style === "underarm" ? [upperArm, upperLeg] : [upperArm];
  const resolve = prepareResolveHumanPosture(body, requested);
  const frames = preparePoseBones(body, requested);
  const trunk = throwObjectReleasePrepareTrunk();
  const tilt: number = THROW_OBJECT_FORM_TILT[style];
  const outward: number = side === "left" ? 1 : -1;
  const place: IAutoMovieVector3 = THROW_OBJECT_FORM_PLACES[style].release;
  const flexion: number | undefined = THROW_OBJECT_FORM_ELBOW[style];
  function read(standing: IAutoMovieMotionHumanPosture): {
    bones: IAutoMovieResolvedBones;
    shoulder: IAutoMovieVector3;
    world: (local: IAutoMovieVector3) => IAutoMovieVector3;
  } {
    const frame: IAutoMovieMotionHumanFrame = {
      origin: standing.root,
      yaw: standing.yaw,
    };
    const bones: IAutoMovieResolvedBones = frames(
      resolve({
        ...standing,
        joints: trunk(standing.joints, 0, tilt),
      }).pose,
    );
    return {
      bones,
      shoulder: prepareHumanFrameLocal(frame)(bones[armIndex]!.worldPosition),
      world: prepareHumanFramePoint(frame),
    };
  }
  if (flexion === undefined) {
    const arm: number = m.upperArm + m.forearm;
    const from: IAutoMovieVector3 = {
      x: outward * place.x * arm,
      y: place.y * arm,
      z: place.z * arm,
    };
    return (standing: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const { bones, shoulder, world } = read(standing);
      const point: IAutoMovieVector3 = world(
        AutoMovieEngineVector3.add(shoulder, from),
      );
      return style === "underarm"
        ? { ...point, y: bones[legIndex]!.worldPosition.y }
        : point;
    };
  }
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: outward * place.x,
    y: place.y,
    z: place.z,
  });
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    along,
    Math.sqrt(
      m.upperArm ** 2 +
        m.forearm ** 2 +
        2 * m.upperArm * m.forearm * Math.cos((flexion * Math.PI) / 180),
    ),
  );
  const grip = humanHandPreparePlace(body, side, "grip", "relaxed");
  return (
    standing: IAutoMovieMotionHumanPosture,
    held: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
    const { shoulder, world } = read(standing);
    const wrist: IAutoMovieVector3 = world(
      AutoMovieEngineVector3.add(shoulder, reach),
    );
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(wrist, 2),
      grip(wrist, held).point,
    );
  };
}
