import type {
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicsCache } from "../../physics/AutoMovieEnginePhysicsCache";
import { physicalProfileWithoutHulls } from "../physical-geometry/physicalProfileWithoutHulls";

/**
 * An unchanged prefix is established from actual data, never from an edit-time
 * assertion.
 */
export function checkpointPhysicalSimulation(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous?: IAutoMoviePhysicalSimulation,
): number {
  if (
    previous === undefined ||
    previous.cache.protocol !== AutoMovieEnginePhysicsCache.protocol
  )
    return 0;
  function strip(value: IAutoMoviePhysicalSimulationInput.IInput): string {
    return JSON.stringify({
      ...value,
      // A longer or shorter film shares its earlier steps: the per-step
      // comparison below finds where the two part.
      duration: 0,
      impulses: [],
      bodies: value.bodies.map(
        (body: (typeof value.bodies)[number]): object => ({
          ...body,
          profile: physicalProfileWithoutHulls(body.profile),
          targets: [],
        }),
      ),
    });
  }
  if (strip(input) !== strip(previous.input)) return 0;
  const impulses = byStep(input.impulses);
  const precedingImpulses = byStep(previous.input.impulses);
  let first: number = Math.min(
    Math.round(input.duration * input.rate),
    firstChangedDisturbance(input, previous.input),
  );
  for (let step: number = 0; step <= first; step++) {
    if (
      JSON.stringify(
        input.bodies.map(
          (
            body: (typeof input.bodies)[number],
          ): IAutoMoviePhysicalSimulationInput.ITarget => body.targets[step]!,
        ),
      ) !==
        JSON.stringify(
          previous.input.bodies.map(
            (
              body: (typeof previous.input.bodies)[number],
            ): IAutoMoviePhysicalSimulationInput.ITarget => body.targets[step]!,
          ),
        ) ||
      JSON.stringify(impulses[step] ?? []) !==
        JSON.stringify(precedingImpulses[step] ?? [])
    ) {
      first = step;
      break;
    }
  }
  for (
    let kept: number = Math.min(first, previous.cache.checkpoints.length) - 1;
    kept > 0;
    kept--
  ) {
    if (
      previous.cache.checkpoints[kept] !== undefined &&
      previous.cache.controllerCheckpoints[kept] !== undefined &&
      previous.cache.balanceCheckpoints[kept] !== undefined
    )
      return kept;
  }
  return 0;
}

/** A body's first push may have already planned for any later authored push. */
function firstChangedDisturbance(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous: IAutoMoviePhysicalSimulationInput.IInput,
): number {
  const current: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    byDisturbedBody(input);
  const earlier: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    byDisturbedBody(previous);
  const substeps: number = input.substeps ?? 16;
  let first: number = Infinity;
  for (const id of new Set([...current.keys(), ...earlier.keys()])) {
    const next: readonly IAutoMoviePhysicalSimulationInput.IInputImpulse[] =
      current.get(id) ?? [];
    const old: readonly IAutoMoviePhysicalSimulationInput.IInputImpulse[] =
      earlier.get(id) ?? [];
    if (
      next.length === old.length &&
      next.every(({ step, impulse }, index: number): boolean => {
        const other: IAutoMoviePhysicalSimulationInput.IInputImpulse =
          old[index]!;
        return (
          step === other.step &&
          Object.is(impulse.x, other.impulse.x) &&
          Object.is(impulse.y, other.impulse.y) &&
          Object.is(impulse.z, other.impulse.z)
        );
      })
    )
      continue;
    for (const pushes of [next, old])
      for (const push of pushes) {
        // Match the tracker, which first reads a push on the second substep.
        const tick: number = (push.step - 1) * substeps + 2;
        if (Number.isInteger(tick) && tick > 0)
          first = Math.min(first, Math.ceil(tick / substeps));
      }
  }
  return first;
}

/** The disturbance tracker reads nonzero pushes in authored order. */
function byDisturbedBody(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> {
  const tracked: Set<string> = new Set(
    input.bodies
      .filter(
        (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          body.balance !== undefined && body.mode.kind !== "kinematic",
      )
      .map((body: IAutoMoviePhysicalSimulationInput.IBody): string => body.id),
  );
  const pushes: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    new Map();
  for (const push of input.impulses) {
    if (
      !tracked.has(push.body) ||
      !(AutoMovieEngineVector3.length(push.impulse) > 0)
    )
      continue;
    let body: IAutoMoviePhysicalSimulationInput.IInputImpulse[] | undefined =
      pushes.get(push.body);
    if (body === undefined) pushes.set(push.body, (body = []));
    body.push(push);
  }
  return pushes;
}

function byStep(
  impulses: IAutoMoviePhysicalSimulationInput.IInput["impulses"],
): IAutoMoviePhysicalSimulationInput.IInput["impulses"][number][][] {
  const steps: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number][][] =
    [];
  for (const impulse of impulses)
    if (Number.isSafeInteger(impulse.step) && impulse.step >= 0)
      (steps[impulse.step] ??= []).push(impulse);
  return steps;
}
