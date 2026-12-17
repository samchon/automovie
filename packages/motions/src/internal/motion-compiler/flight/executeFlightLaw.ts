import type { IAutoMovieCoreKernelError } from "@automovie/core";
import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightContinuationLaw,
  IAutoMovieMotionFlightImpactLaw,
  IAutoMovieMotionFlightLaunch,
  IAutoMovieMotionFlightLaunchLaw,
  IAutoMovieMotionFlightPlane,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOutput,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionRun } from "../IMotionRun";
import type { IMotionScope } from "../IMotionScope";
import { motionInputPath } from "../motionInputPath";
import { motionProgramError } from "../motionProgramError";
import type { IMotionObservations } from "../resources/IMotionObservations";
import { countMotionWork } from "../trace/countMotionWork";
import type { IFlightGeneration } from "./IFlightGeneration";
import type { IFlightHistory } from "./IFlightHistory";
import type { IFlightImpact } from "./IFlightImpact";
import type { IFlightLaunch } from "./IFlightLaunch";
import type { IFlightMemo } from "./IFlightMemo";
import { compileFlightContinuation } from "./compileFlightContinuation";
import { compileFlightImpact } from "./compileFlightImpact";
import { compileFlightLaunch } from "./compileFlightLaunch";
import { projectFlightImpact } from "./projectFlightImpact";
import { projectFlightLaunch } from "./projectFlightLaunch";

/** Bind the selected stage, preserving the provenance of every incoming contact. */
export function executeFlightLaw(
  law: IAutoMovieMotionFlightLaunchLaw | IAutoMovieMotionFlightImpactLaw | IAutoMovieMotionFlightContinuationLaw,
  slot: number,
  env: ReadonlyMap<string, IAutoMovieMotionBinding>,
  launches: Map<number, IFlightLaunch>,
  impacts: Map<number, IFlightImpact | null>,
  occurrence: IAutoMovieMotionOccurrence,
  publish: boolean,
  source: string,
  run: IMotionRun,
  scope: IMotionScope,
  key: string,
  observations: IMotionObservations | undefined,
  failures: Map<number, readonly IAutoMovieMotionProgramError[]>,
): IAutoMovieResult<IAutoMovieMotionOutput | null, IAutoMovieMotionProgramError, null> {
  type ILaunch = IFlightGeneration<IAutoMovieMotionFlightLaunch, null, IFlightLaunch>;
  type IContact = IFlightGeneration<IAutoMovieMotionFlightPlane, IFlightLaunch, IFlightImpact | null>;
  type IRebound = IFlightGeneration<IAutoMovieMotionFlightBounce, IFlightImpact, IAutoMovieMotionFlightContinuation>;
  type IPrepared<T> = IAutoMovieResult<T, IAutoMovieMotionProgramError, null>;
  const previous: IFlightHistory | undefined = run.previous.flight;
  const next: IFlightHistory = run.next.flight ??= {};
  const memo: IFlightMemo = run.flight ??= {};

  function detach(
    address: IAutoMovieMotionOccurrence,
  ): IAutoMovieMotionOccurrence {
    return {
      root: address.root,
      path: [...address.path],
      iterations: [...address.iterations],
    };
  }

  function prepare<Input, Dependency, Value>(
    input: Input,
    generation: number,
    dependency: Dependency,
    prior: IFlightGeneration<Input, Dependency, Value> | undefined,
    current: Map<Input, IFlightGeneration<Input, Dependency, Value>>,
    compute: (
      dependency: Dependency,
      input: Input,
    ) => IAutoMovieResult<Value, IAutoMovieCoreKernelError, null>,
  ): IAutoMovieResult<IFlightGeneration<Input, Dependency, Value>, IAutoMovieMotionProgramError, null> {
    const cached: IFlightGeneration<Input, Dependency, Value> | undefined = current.get(
      input,
    );
    let record: IFlightGeneration<Input, Dependency, Value> | undefined = cached !== undefined && Object.is(cached.generation, generation)
      ? cached
      : prior;
    if (record !== undefined && record.input === input && record.dependency === dependency &&
        Object.is(record.generation, generation)) {
      run.trace?.({
        type: "shared",
        slot,
        canonical: record.producer?.path.at(-1) ?? slot,
        versions: [generation],
        producer: record.producer === undefined
          ? undefined
          : detach(record.producer),
        producerGeneration: record.producerGeneration,
        generation: run.generation,
        execution: {
          ...detach(occurrence),
          attempt: 0,
          consumer: slot,
          stage: "binding",
        },
      });
    } else {
      if (run.trace !== undefined)
        countMotionWork(run.trace, run.generation, occurrence, "prepare");
      const result: ReturnType<typeof compute> = compute(dependency, input);
      if (!result.success) return refused(result.errors);
      record = {
        input, generation, dependency, value: result.value,
        ...(run.trace === undefined ? {} : {
          producer: detach(occurrence),
          producerGeneration: run.generation,
        }),
      };
    }
    current.set(input, record);
    return { success: true, value: record };
  }

  function inputPath(): string {
    // The law names the binding. Numeric operands and derived quantities
    // belong to the diagnostic axis, outside the authored command tree.
    const field: string = law.type === "flightLaunch"
      ? "launch"
      : law.type === "flightImpact"
        ? "plane"
        : "bounce";
    return `${motionInputPath(scope, slot)}.law.${field}`;
  }

  function missing(
    name: string,
    type: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionProgramError> {
    return {
      success: false,
      value: null,
      errors: [
        motionProgramError(
          inputPath(),
          source,
          name,
          "The selected command has no matching input.",
          `Supply a ${type} binding.`,
          occurrence,
        ),
      ],
    };
  }

  function invalidRevision(
    generation: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionProgramError> {
    return {
      success: false,
      value: null,
      errors: [{
        ...motionProgramError(inputPath(), source, generation,
          "The selected binding has no finite generation.", "Supply a finite binding revision.", occurrence),
        axis: "generation",
      }],
    };
  }

  function refused(
    errors: readonly IAutoMovieCoreKernelError[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionProgramError> {
    const path: string = inputPath();
    return {
      success: false,
      value: null,
      errors: errors.map((
        error: IAutoMovieCoreKernelError,
      ): IAutoMovieMotionProgramError => ({
        ...motionProgramError(path, source, error.value, error.reason, error.fix, occurrence),
        source: error,
        kind: error.kind,
        axis: error.axis,
        feasible: error.feasible,
      })),
    };
  }

  function decline(errors: readonly IAutoMovieMotionProgramError[]): IAutoMovieResult.ISuccess<
    IAutoMovieMotionOutput | null, IAutoMovieMotionProgramError
  > {
    // A dependent output carries the first failed operation's findings.
    // The block can select a recovery branch without a second kernel call.
    failures.set(slot, errors);
    return {
      success: true,
      value: publish
        ? {
            type: law.type,
            occurrence,
            value: { success: false, value: null, errors },
          }
        : null,
    };
  }

  if (law.type === "flightLaunch") {
    const binding: IAutoMovieMotionBinding | undefined = env.get(law.launch);
    if (binding?.type !== "flightLaunch") return missing(law.launch, law.type);
    const generation: number = binding.generation;
    if (!Number.isFinite(generation)) return invalidRevision(generation);
    const input: IAutoMovieMotionFlightLaunch = binding.value;
    observations?.input(law.launch, input, generation);
    const result: IPrepared<ILaunch> = prepare(
      input,
      generation,
      null,
      previous?.launches?.get(key),
      memo.launches ??= new Map(),
      (
        _: null,
        launch: IAutoMovieMotionFlightLaunch,
      ): ReturnType<typeof compileFlightLaunch> =>
        compileFlightLaunch(launch),
    );
    if (!result.success) return decline(result.errors);
    const record: ILaunch = result.value;
    (next.launches ??= new Map()).set(key, record);
    launches.set(slot, record.value);
    observations?.result(slot, record.producerGeneration, {
      start: record.value.placement.offset,
      end: record.value.closing,
    });
    return {
      success: true,
      value: publish
        ? {
            type: law.type,
            occurrence,
            value: { success: true, value: projectFlightLaunch(record.value) },
          }
        : null,
    };
  }

  if (law.type === "flightImpact") {
    const upstream: readonly IAutoMovieMotionProgramError[] | undefined = failures.get(
      law.flight,
    );
    if (upstream !== undefined) return decline(upstream);
    const launch: IFlightLaunch = launches.get(law.flight)!;
    const binding: IAutoMovieMotionBinding | undefined = env.get(law.plane);
    if (binding?.type !== "flightPlane")
      return missing(law.plane, "flightPlane");
    const generation: number = binding.generation;
    if (!Number.isFinite(generation)) return invalidRevision(generation);
    const input: IAutoMovieMotionFlightPlane = binding.value;
    observations?.input(law.plane, input, generation);
    memo.impacts ??= new Map();
    let contacts: Map<IAutoMovieMotionFlightPlane, IContact> | undefined = memo.impacts.get(
      launch,
    );
    if (contacts === undefined) memo.impacts.set(launch, contacts = new Map());
    const result: IPrepared<IContact> = prepare(
      input,
      generation,
      launch,
      previous?.impacts?.get(key),
      contacts,
      compileFlightImpact,
    );
    if (!result.success) return decline(result.errors);
    const record: IContact = result.value;
    (next.impacts ??= new Map()).set(key, record);
    impacts.set(slot, record.value);
    observations?.result(
      slot,
      record.producerGeneration,
      undefined,
      record.value?.time,
    );
    return {
      success: true,
      value: publish
        ? {
            type: law.type,
            occurrence,
            value: { success: true, value: projectFlightImpact(record.value) },
          }
        : null,
    };
  }

  const upstream: readonly IAutoMovieMotionProgramError[] | undefined = failures.get(
    law.impact,
  );
  if (upstream !== undefined) return decline(upstream);
  const impact: IFlightImpact | null | undefined = impacts.get(law.impact);
  if (impact === undefined)
    throw new Error("The selected bounce lost its impact slot.");
  if (impact === null)
    return { success: true, value: publish ? {
      type: law.type, occurrence, value: { success: true, value: null },
    } : null };
  const binding: IAutoMovieMotionBinding | undefined = env.get(law.bounce);
  if (binding?.type !== "flightBounce")
    return missing(law.bounce, "flightBounce");
  const generation: number = binding.generation;
  if (!Number.isFinite(generation)) return invalidRevision(generation);
  const input: IAutoMovieMotionFlightBounce = binding.value;
  observations?.input(law.bounce, input, generation);
  memo.continuations ??= new Map();
  let responses: Map<IAutoMovieMotionFlightBounce, IRebound> | undefined = memo.continuations.get(
    impact,
  );
  if (responses === undefined)
    memo.continuations.set(impact, responses = new Map());
  const result: IPrepared<IRebound> = prepare(
    input,
    generation,
    impact,
    previous?.continuations?.get(key),
    responses,
    compileFlightContinuation,
  );
  if (!result.success) return decline(result.errors);
  const record: IRebound = result.value;
  (next.continuations ??= new Map()).set(key, record);
  observations?.result(slot, record.producerGeneration, {
    ...record.value.interval,
  });
  if (!publish) return { success: true, value: null };
  const { after, spin, interval, at }: IAutoMovieMotionFlightContinuation = record.value;
  return {
    success: true,
    value: {
      type: law.type,
      occurrence,
      value: {
        success: true,
        value: {
          at,
          interval: { ...interval },
          after: {
            position: { ...after.position },
            velocity: { ...after.velocity },
          },
          spin: { ...spin },
        },
      },
    },
  };
}
