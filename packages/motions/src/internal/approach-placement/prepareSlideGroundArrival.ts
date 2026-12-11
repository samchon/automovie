import { AutoMovieEngineFilmTolerance, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFlightIncoming } from "../airborne-motion/prepareHumanFlightIncoming";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { floor as humanSupportFrameFloor } from "../carrier-support/human-support-frame/floor";
import { prepareHumanMaterialContactFloor } from "../material-contact/posture/prepareHumanMaterialContactFloor";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

type Bearing = Pick<IAutoMovieMotionHumanContactWindow, "part" | "support" | "region" | "material">;

/** Admit the displayed body at touchdown and retain its incoming tangent. */
export function prepareSlideGroundArrival(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanBase.ISlide["part"],
  from: number,
  through: number,
): IGroundSlideArrival {
  HumanMotionBound.within("approach", from, 0, through, "s", "maximum");
  const { body, entry } = context;
  const height = humanSupportFrameFloor(body, entry);
  const floor = prepareHumanMaterialContactFloor(body, [...body.colliders.bones]);
  const incoming = prepareHumanFlightIncoming(context, through);
  const material = floor(incoming.posture, height);
  if (material === undefined || Math.abs(material.clearance) > AutoMovieEngineFilmTolerance.SITE)
    refuse("approach", through, "the airborne exterior must meet the ground at the slide start");
  const { part: bearing, region } = bearingAt(material.bone);
  const postureAt = prepareHumanBeneath(context);
  const resolution = Math.ceil((through - from) * 120);
  for (let i = 1; i < resolution; i++) {
    const time = from + ((through - from) * i) / resolution;
    const clearance = floor(postureAt(time), height)?.clearance;
    if (clearance !== undefined && clearance < -AutoMovieEngineFilmTolerance.SITE)
      refuse("approach", time, "an exterior body part crosses the plane before the named landing");
  }
  const velocity = incoming.motion?.((posture) => posture.root);
  if (velocity === undefined) refuse("approach", through, "the landing must follow a prepared moving display");
  return {
    contact: {
      part: bearing,
      support: { kind: "ground", height },
      material,
      ...(region === undefined ? {} : { region }),
    },
    posture: incoming.posture,
    velocity: { ...velocity, y: 0 },
  };

  function bearingAt(bone: AutoMovieHumanoidBone): Pick<Bearing, "part" | "region"> {
    const torso = bone === "spine" || bone === "chest" || bone === "upperChest";
    if (part === "seat" && bone === "hips") return { part: "seat", region: "seat" };
    if (part === "back" && (torso || bone === "hips")) return { part: "back" };
    if (part === "front" && torso) return { part: "chest" };
    if (part === "leftHip" || part === "rightHip" || part === "leftSide" || part === "rightSide") {
      const left = part === "leftHip" || part === "leftSide";
      const side = left ? "left" : "right";
      const outside = AutoMovieEngineQuaternion.rotateVectorY(
        humanPostureHeading(incoming.posture), { x: left ? 1 : -1, y: 0, z: 0 },
      );
      if (outside < 0) {
        if (bone === "hips") return { part: "seat", region: left ? "hipLeft" : "hipRight" };
        if (bone === `${side}UpperLeg`) return { part: bone };
        if (part === "leftSide" || part === "rightSide") {
          if (torso) return { part: "chest" };
          if (bone === `${side}UpperArm` || bone === `${side}LowerArm`) return { part: bone };
          if (bone === `${side}Shoulder`) return { part: `${side}UpperArm` };
        }
      }
    }
    return refuse("part", part, `the first exterior contact of the prepared landing is ${bone}`);
  }

  function refuse(axis: string, value: unknown, reason: string): never {
    throw createHumanMotionAbort({
      kind: "reach", axis, value, reason,
      fix: "match the incoming posture to the named support at the slide start",
    });
  }
}

/** The measured contact, pose and velocity of a slide arrival. */
interface IGroundSlideArrival {
  contact: Bearing;
  posture: IAutoMovieMotionHumanPosture;
  velocity: IAutoMovieVector3;
}
