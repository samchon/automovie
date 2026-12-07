import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { ZERO } from "../reference-frames/ZERO";
import type { IScatter } from "./IScatter";
import { defaulted } from "./defaulted";

/**
 * The arrival scatter of a launch aimed at a target: the endpoint's spread
 * for the throw's distance and the target's width (`Variation.accuracy`),
 * drawn as one bounded offset keyed "custody.release" (`Variation.offset`) and
 * kept within the aim's tolerance (`contact.touch` when it states none). The
 * distance is measured from where the hand holds the prop as the action
 * enters, so the draw and its report are fixed with the part. A stated
 * velocity and a rebound are exact.
 */
export function prepareScatter<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>,
): (t: number) => IScatter {
  if (aim.type !== "target" && aim.type !== "angle")
    return (): IScatter => ({ shift: ZERO, defaults: [], variations: [] });
  const touch: IAutoMovieMotionHumanDefault.INumbered | undefined =
    aim.tolerance === undefined
      ? defaulted(context, "contact.touch")
      : undefined;
  const tolerance: number = aim.tolerance ?? touch!.value;
  const aimed: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
  const lead: number = aim.type === "target" ? aim.duration : 0;
  const held: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "held", prop },
    });
  return (t: number): IScatter => {
    const target: IAutoMovieVector3 = aimed(t + lead).position;
    const from: IAutoMovieVector3 = held(0).position;
    const accurate: IAutoMovieMotionHumanVariation.IAccurate =
      AutoMovieMotionHumanVariation.accuracy(context, {
        distance: Math.hypot(
          target.x - from.x,
          target.y - from.y,
          target.z - from.z,
        ),
        target: 2 * tolerance,
      });
    const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
      AutoMovieMotionHumanVariation.offset(context, {
        key: "custody.release",
        deviation: accurate.scatter,
        bound: tolerance,
        dimensions: 3,
      });
    return {
      shift: { x: drawn.offset[0]!, y: drawn.offset[1]!, z: drawn.offset[2]! },
      defaults: touch === undefined ? [] : [touch.use],
      variations: [...accurate.uses, drawn.use],
    };
  };
}
