import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicsCache,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";
import { AutoMovieEnginePhysicalGeometry } from "../AutoMovieEnginePhysicalGeometry";
import { yieldPhysicalSimulation } from "./yieldPhysicalSimulation";
import type { IAutoMovieEnginePhysicalBinding } from "../IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Compute authored frames and geometric relationships without a dynamics world.
 * Any coupled groups and their report sink come from the same intake.
 */
export async function computePhysicalKinematicFrames(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  cache: IAutoMoviePhysicsCache,
  signal?: AbortSignal,
  progress?: (completed: number, total: number) => void,
  coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun,
): Promise<void> {
  const count: number = Math.round(input.duration * input.rate);
  const profiles: Record<string, IAutoMoviePhysicalProfile> =
    Object.fromEntries(
      input.bodies.map(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
        ): [string, IAutoMoviePhysicalProfile] => [body.id, body.profile],
      ),
    );
  for (const body of input.bodies)
    for (const segment of body.profile.segments)
      cache.ownership.push({
        body: body.id,
        bone: segment.bone,
        seconds: 0,
        kind: "authored",
      });
  const geometry:
    | Awaited<Promise<IAutoMoviePreparePhysicalGeometry.IQueries>>
    | undefined = input.bodies.some(
    (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
      !!body.selfAvoidance ||
      body.targets.some(
        (target: IAutoMoviePhysicalSimulationInput.ITarget): boolean =>
          !!target.bindings?.length ||
          !!target.pointBounds?.length ||
          target.coupledGroup !== undefined,
      ),
  )
    ? await AutoMovieEnginePhysicalGeometry.prepare()
    : undefined;
  let previous: IAutoMoviePhysicalFrame | undefined = cache.frames.at(-1);
  for (let step: number = 0; step <= count; step++) {
    signal?.throwIfAborted();
    const frame: IAutoMoviePhysicalFrame = AutoMovieEnginePhysics.createPhysicalKinematicFrame(
      input,
      step,
    );
    const next: IAutoMoviePhysicalFrame = geometry
      ? AutoMovieEnginePhysics.bindPhysicalKinematicFrame(
          input,
          step,
          frame,
          previous,
          geometry,
          cache.contacts,
          profiles,
          coupling,
        )
      : frame;
    cache.frames.push(next);
    previous = next;
    if (step % input.yieldEvery === 0 || step === count)
      await yieldPhysicalSimulation(
        step,
        count,
        input.yieldEvery,
        signal,
        progress,
      );
  }
}
