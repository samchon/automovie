import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_PAD } from "./HUMAN_GRIP_PAD";
import { prepareFootwearGraspMaterial } from "./prepareFootwearGraspMaterial";

/** Clear the heel counter with the actual palm before closing its fixed pinch. */
export function prepareFootwearGraspWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionHumanGrasp.ITarget,
): (wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanHand.IWrist {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const palm = body.colliders.segments.find(({ bone }) => bone === hand);
  if (palm === undefined) return (wrist) => wrist;
  const outward = AutoMovieEngineVector3.scale(target.approach, -1);
  const palmSocket: IAutoMovieRigidTransform = {
    position: palm.offset,
    rotation: palm.rotation,
  };
  const rigid = AutoMovieEngineFilmTolerance.RIGID;
  const palms = palm.shapes.map((shape) => {
    const span = AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape);
    return {
      inner: (pose: IAutoMovieRigidTransform): number => span(pose, outward)[0],
      solids: target.colliders.map(({ shape: solid, frame }) => ({
        distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
          shape,
          solid,
        ),
        frame,
        outer: (): number =>
          AutoMovieEnginePhysics.preparePhysicalShapeSpan(solid)(frame, outward)[1],
      })),
    };
  });
  return (wrist) => {
    const palmFrame = AutoMovieEngineRigidTransform.prepareCompose({
      position: wrist.point,
      rotation: wrist.rotation,
    })(palmSocket);
    let clear: number = 0;
    for (const { inner, solids } of palms) {
      let minimum: number | undefined;
      for (const { distance, frame, outer } of solids)
        if (distance(palmFrame, frame, -rigid) < -rigid) {
          minimum ??= inner(palmFrame);
          clear = Math.max(clear, outer() - minimum);
        }
    }
    if (clear === 0) return wrist;

    const shifted: IAutoMovieMotionHumanHand.IWrist = {
      point: AutoMovieEngineVector3.addScaled(wrist.point, outward, clear),
      rotation: wrist.rotation,
    };
    if (admits(shifted)) return shifted;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hand",
      value: 1000 * clear,
      reason: "the hand cannot pinch the heel counter without entering its material",
      fix: "use a body whose thumb and index can reach the heel counter from outside the wall",
    });
  };

  function admits(wrist: IAutoMovieMotionHumanHand.IWrist): boolean {
    const { joints, gaps } = prepareCloseHumanGrip(body, side, target.grip)(
      wrist,
      target.colliders,
    );
    if (
      Math.abs(gaps.Thumb ?? Infinity) > HUMAN_GRIP_PAD ||
      Math.abs(gaps.Index ?? Infinity) > HUMAN_GRIP_PAD
    )
      return false;
    return prepareFootwearGraspMaterial(body, side, target.colliders)(
      wrist,
      joints,
    );
  }
}
