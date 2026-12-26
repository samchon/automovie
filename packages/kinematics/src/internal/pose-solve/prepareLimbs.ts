import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import { hangFrame } from "./hangFrame";
import { pivotFrame } from "./pivotFrame";
import { placeOfAsk } from "./placeOfAsk";

/**
 * Find how far each limb reaches whose end shall have a place while the root of its body moves.
 *
 * With the attitude of its end the last joint of the limb has a place too, so the limb counts up to that joint.
 * A place that an unknown moves along is left out, and so is one that is not asked in all three directions.
 *
 * @param scene The pose from which the search begins. The lengths do not depend on it.
 */
export function prepareLimbs(
  problem: Pick<IPoseProblem, "props" | "bodies">,
  scene: IMeasuringScene,
  asks: Iterable<StatementAsk>,
  findings: StagedFinding[],
): ReadonlyMap<StatementAsk, IPoseProblem.ILimb> {
  const { rotateVector, inverse } = AutoMovieGeometryQuaternion;
  const standing: Pick<IPoseProblem, "props" | "bodies"> = {
    ...problem, bodies: problem.bodies.map((one) => ({ ...one, root: false })),
  };
  const moves = (body: number): boolean => problem.bodies.some((one) => one.body === body);
  const limbs: Map<StatementAsk, IPoseProblem.ILimb> = new Map();
  for (const ask of asks) {
    const placed: IAskedPlace | null = placeOfAsk(ask);
    if (placed === null || placed.parts.length < 3 || placed.b.type !== "fixed") continue;
    const { body } = placed.b;
    if (!problem.bodies.some((one) => one.body === body && one.root)) continue;
    // What cannot be placed is told with the rows of the pose.
    const [a, b] = [placeFrame(scene.placing, placed.a), placeFrame(scene.placing, placed.b)];
    if (!a.success || !b.success || a.value.sources.some((one) => moves(one.body))) continue;
    const pivot: IAutoMovieResolvedFrame | null = placed.turned && pivotFrame(standing, scene, placed.b);
    const hung = takeStaged(hangFrame(standing, scene, pivot ?? placed.b, placed.a), findings);
    if (hung === null || hung.from === null || hung.most === Infinity) continue;
    const joint = pivot && placeFrame(scene.placing, pivot);
    const arm: IAutoMovieVector3 = joint?.success === true
      ? rotateVector(inverse(b.value.at.rotation), AutoMovieGeometryVector3.subtract(joint.value.at.position, b.value.at.position))
      : { x: 0, y: 0, z: 0 };
    limbs.set(ask, { placed, from: hung.from, arm, most: hung.most });
  }
  return limbs;
}
