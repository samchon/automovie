import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicsCache,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { yieldPhysicalSimulation } from "./yieldPhysicalSimulation";
import { createNativePhysicalGeometryQueries } from "../physical-geometry/createNativePhysicalGeometryQueries";
import { prepareBindPhysicalKinematicFrame } from "../physical-kinematic-frame/prepareBindPhysicalKinematicFrame";
import { prepareCreatePhysicalKinematicFrame } from "../physical-kinematic-frame/prepareCreatePhysicalKinematicFrame";

/**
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
        time: 0,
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
    ? await createNativePhysicalGeometryQueries()
    : undefined;
  const create = prepareCreatePhysicalKinematicFrame(
    input,
  );
  const bind = geometry === undefined
    ? undefined
    : prepareBindPhysicalKinematicFrame(
        input,
        geometry,
        profiles,
        coupling,
      );
  let previous: IAutoMoviePhysicalFrame | undefined = cache.frames.at(-1);
  for (let step: number = 0; step <= count; step++) {
    signal?.throwIfAborted();
    const frame: IAutoMoviePhysicalFrame = create(step);
    const bound: AutoMovieEnginePhysics.IBindPhysicalKinematicFrameResult | undefined =
      bind?.(step, frame, previous);
    if (bound !== undefined) {
      for (const receipt of bound.contacts) cache.contacts.push(receipt);
      if (bound.fits !== undefined && coupling !== undefined)
        coupling.fits[step] = bound.fits;
    }
    const next: IAutoMoviePhysicalFrame = bound?.frame ?? frame;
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
