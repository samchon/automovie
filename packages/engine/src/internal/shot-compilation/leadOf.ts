import {
  IAutoMovieActionCall,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieActionSynthesizer,
  type IAutoMovieEnginePerformShotActionPlan,
  type IAutoMovieEnginePerformShotGateContext,
  type IAutoMoviePerformShotLaunchJob,
} from "@automovie/interface";

import { AutoMovieEnginePerformance } from "../../film/AutoMovieEnginePerformance";
import { animatedBaseAt } from "../shot-framing/animatedBaseAt";
import { performShotActors } from "./performShotActors";

/**
 * Where a launch's target is over time, or undefined for a static aim.
 */
export function leadOf(
  context: IAutoMovieEnginePerformShotGateContext,
  plan: IAutoMovieEnginePerformShotActionPlan,
  job: IAutoMoviePerformShotLaunchJob,
  synthesize: IAutoMovieActionSynthesizer,
  rotations: ReadonlyMap<string, IAutoMovieQuaternion>,
): ((seconds: number) => IAutoMovieVector3) | undefined {
  const targetAt: IAutoMovieEnginePerformShotGateContext["targetAt"] =
    context.targetAt;
  if (job.action.at.kind === "bone" && targetAt !== undefined)
    return (seconds: number): IAutoMovieVector3 =>
      targetAt(job.action.at, seconds) ?? job.target;
  const node: string | null = job.targetNode;
  if (node === null) return undefined;
  const own: IAutoMovieActionCall[] = plan.stageActions.filter(
    (action: IAutoMovieActionCall): boolean =>
      performShotActors(action).includes(node),
  );
  if (
    !own.some(
      (action: IAutoMovieActionCall): boolean => action.verb === "locomote",
    )
  )
    return undefined;
  return animatedBaseAt(
    context.nodePositions.get(node)!,
    rotations.get(node)!,
    AutoMovieEnginePerformance.compilePerformance(own, synthesize).performances[node]!,
  );
}
