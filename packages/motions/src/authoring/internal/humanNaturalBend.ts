import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";

/*
 * The elbow's bend hint for a free reach to a wrist: the elbow circle's
 * middle moved along the natural pole (Kim, Li, Milutinović and Rosen 2012,
 * Eq. 13-15; `AutoMovieEngineHingedArmSwivel.natural`), from the shoulder and
 * the head as the body is entered; null where that pole is undefined, as with
 * the wrist on the line from the head through the shoulder, where the act
 * declares its own pole (fitting.md, "Swivel").
 */
export function humanNaturalBend(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(
      context.body,
      context.entry.pose,
      undefined,
      new Set<AutoMovieHumanoidBone>(["head", shoulder]),
    );
  const root: IAutoMovieVector3 = bones.get(shoulder)!.worldPosition;
  const pole: IAutoMovieVector3 | null = AutoMovieEngineHingedArmSwivel.natural(
    root,
    wrist,
    bones.get("head")!.worldPosition,
  );
  return pole === null
    ? null
    : AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.lerp(root, wrist, 0.5),
        pole,
      );
}
