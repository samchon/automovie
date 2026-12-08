import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanAimHeights } from "../human-performance-aim/readHumanAimHeights";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { readHumanGuardStance } from "./readHumanGuardStance";

/**
 * Read the virtual opponent's contact frame of a strike at no target.
 *
 * The point lies on the stance's line ahead of the root, at the shadow
 * target's line height as every `none` aim reads it (`readHumanAimHeights`:
 * the thigh's middle, the chest joint, the chin). Its distance ahead of the
 * root is the target's `range` when given. Otherwise it is the striking limb's
 * own range: the farthest point of that line both sides' limbs reach with
 * nine tenths of their length from their roots on the entry posture, the
 * shoulders (upper arm and forearm) or the hips (thigh and shank), so a lead
 * or a rear strike extends toward it without passing its reach. A height no
 * root reaches leaves the point above or below the nearer root. The frame's
 * +Y faces back along the line at the striker, as a struck surface's outward
 * normal would.
 */
export function readVirtualHumanGuardContact(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IOpponent = {},
): IAutoMovieMotionFrameTarget {
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const leg: boolean = props.limb === "leg";
  const line: IAutoMovieVector3 = readHumanGuardStance(context).line;
  const height: number = readHumanAimHeights(context.body)[
    props.at?.line ?? "middle"
  ];
  const origin: IAutoMovieVector3 = {
    ...context.entry.posture.root,
    y: height,
  };
  const range: number =
    props.at?.range ??
    ((): number => {
      const length: number =
        0.9 *
        (leg ? measure.thigh + measure.shank : measure.upperArm + measure.forearm);
      return Math.min(
        ...(["left", "right"] as const).map((side): number => {
          const root: IAutoMovieVector3 = prepareCheckHumanReach(
            context.body,
            leg ? `${side}Leg` : `${side}Arm`,
          )(context.entry.posture, origin).root;
          const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            root,
            origin,
          );
          const along: number = AutoMovieEngineVector3.dot(apart, line);
          const off: number =
            AutoMovieEngineVector3.dot(apart, apart) - along * along;
          return along + Math.sqrt(Math.max(0, length * length - off));
        }),
      );
    })();
  return {
    type: "world",
    transform: {
      position: AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineVector3.scale(line, range),
      ),
      // The frame's +Y, a surface's outward normal, faces back down the line
      // at the striker, so a strike drives into it along the line.
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.cross({ x: 0, y: 1, z: 0 }, AutoMovieEngineVector3.scale(line, -1)),
      )(90),
    },
  };
}
