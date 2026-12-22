import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { prepareFootwork } from "./prepareFootwork";

/** Slide one foot along the floor it stands on. */
export function prepareFootSlide(
  input: ISupportInput, props: Extract<IHumanAction.Part, { type: "footSlide" }>["props"],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, rig, bones, root } = input;
  const { side, along, part: point = "sole", start, end } = props;
  const site: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, point + (side === "left" ? "Left" : "Right"));
  if (!site) return motionFailure("motion.footSlide", "reference", row.action, "a measured bearing on the action clock",
    "Missing foot socket.", ["props", "side"]);
  if (along.y !== 0) return motionFailure("motion.footSlide", "parameter", along.y, "a slide along the floor",
    "The slide leaves the floor.", ["props", "along"]);
  return prepareFootwork(input, { start, end, steps: [{ side, leave: start, time: end, point, slide: true, kept: true,
    target: { type: "world", transform: { rotation: root.rotation,
      position: V.add(Rigid.preparePoint(root)(site.position), Q.rotateVector(root.rotation, along)) } } }] });
}
