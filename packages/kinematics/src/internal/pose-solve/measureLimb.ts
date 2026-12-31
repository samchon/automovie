import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseProblem } from "./IPoseProblem";
import { hangFrame } from "./hangFrame";
import { pivotFrame } from "./pivotFrame";

/**
 * Find how far a limb reaches from its first joint.
 *
 * With the attitude of its end the last joint of the limb has a place too, so the limb counts up to that joint.
 *
 * @param scene Any pose of the search. The lengths do not depend on it.
 * @returns `null` where an unknown moves the place along, or where nothing bounds the limb.
 */
export function measureLimb(
  problem: Pick<IPoseProblem, "props" | "bodies">,
  scene: IMeasuringScene,
  { placed, from }: IPoseProblem.IHungLimb,
  findings: StagedFinding[],
): IPoseProblem.ILimb | null {
  const { rotateVector, inverse } = AutoMovieGeometryQuaternion;
  // What cannot be placed is told with the rows of the pose.
  const [a, b] = [
    placeFrame(scene.placing, placed.a),
    placeFrame(scene.placing, placed.b),
  ];
  if (
    !a.success ||
    !b.success ||
    a.value.sources.some((one) => problem.bodies.some((
    { body },
  ) => body === one.body))
  )
    return null;
  const standing: Pick<IPoseProblem, "props" | "bodies"> = {
    ...problem,
    bodies: problem.bodies.map((one) => ({ ...one, root: false })),
  };
  const pivot: IAutoMovieResolvedFrame | null = placed.turned &&
    pivotFrame(standing, scene, placed.b);
  const hung = takeStaged(
    hangFrame(standing, scene, pivot ?? placed.b, placed.a),
    findings,
  );
  if (hung === null || hung.from === null || hung.most === Infinity)
    return null;
  const joint = pivot && placeFrame(scene.placing, pivot);
  const arm: IAutoMovieVector3 = joint?.success === true
    ? rotateVector(
        inverse(b.value.at.rotation),
        AutoMovieGeometryVector3.subtract(
          joint.value.at.position,
          b.value.at.position,
        ),
      )
    : { x: 0, y: 0, z: 0 };
  return { placed, from, arm, least: hung.least, most: hung.most };
}
