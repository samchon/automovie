import type {
  IAutoMovieMotionAckermannDriveOutput,
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionCase,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOperand,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPickUpLiftOutput,
  IAutoMovieMotionPreparedClock,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionSecondsInput,
  IAutoMovieMotionTransformTrack,
} from "@automovie/interface";

import { finishAnimalDraft } from "../animal-leading/finishAnimalDraft";
import { admitPickUpLift } from "../pickup/admitPickUpLift";
import type { IMotionAddress } from "./IMotionAddress";
import type { IMotionArgumentSource } from "./IMotionArgumentSource";
import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionOrder } from "./IMotionOrder";
import type { IMotionRun } from "./IMotionRun";
import type { IMotionScope } from "./IMotionScope";
import type { IMotionSelection } from "./IMotionSelection";
import type { IMotionSignature } from "./IMotionSignature";
import type { IMotionTask } from "./IMotionTask";
import type { IMotionTaskResult } from "./IMotionTaskResult";
import { bindMotionEntity } from "./bindMotionEntity";
import { bindMotionFrame } from "./bindMotionFrame";
import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";
import { bindPickUp } from "./composition/bindPickUp";
import { preparePickUpRequest } from "./composition/preparePickUpRequest";
import type { IFlightImpact } from "./flight/IFlightImpact";
import type { IFlightLaunch } from "./flight/IFlightLaunch";
import { executeFlightLaw } from "./flight/executeFlightLaw";
import { motionBlockIssues } from "./motionBlockIssues";
import { motionInputPath } from "./motionInputPath";
import { motionOccurrence } from "./motionOccurrence";
import { motionProgramError } from "./motionProgramError";
import { motionTaskOrder } from "./motionTaskOrder";
import { refuseMovement } from "./movement/refuseMovement";
import { prepareMotionClock } from "./prepareMotionClock";
import { prepareMotionTrack } from "./prepareMotionTrack";
import type { IMotionObservation } from "./resources/IMotionObservation";
import type { IMotionObservations } from "./resources/IMotionObservations";
import { motionResources } from "./resources/motionResources";
import { prepareMotionObservations } from "./resources/prepareMotionObservations";
import { countMotionWork } from "./trace/countMotionWork";
import type { IAckermannGeneration } from "./transport/IAckermannGeneration";
import type { ILeggedSupportGeneration } from "./transport/ILeggedSupportGeneration";
import type { ILeggedTimingGeneration } from "./transport/ILeggedTimingGeneration";
import { bindAckermannDrive } from "./transport/bindAckermannDrive";
import { bindLeggedSupport } from "./transport/bindLeggedSupport";
import { prepareLeggedTransportBinding } from "./transport/prepareLeggedTransportBinding";

/** Dispatch suspended calls and delayed arguments without using the JavaScript call stack. */
export function executeMotionBlock(
  run: IMotionRun,
  block: IMotionBlock,
  env: ReadonlyMap<string, IAutoMovieMotionBinding>,
  scope: IMotionScope,
): readonly IAutoMovieMotionOutput[] {
  const tasks: IMotionTask[] = [activate(block, env, scope, true)];
  let returned: IMotionTaskResult = { outputs: [] };
  while (tasks.length !== 0) {
    const step: IteratorResult<IMotionTask, IMotionTaskResult> = tasks[tasks.length - 1]!.next(
      returned,
    );
    if (step.done) {
      returned = step.value;
      tasks.pop();
    } else tasks.push(step.value);
  }
  return returned.outputs;

  function activate(
    block: IMotionBlock,
    env: ReadonlyMap<string, IAutoMovieMotionBinding>,
    scope: IMotionScope,
    requested: boolean,
    port?: number,
    supplied?: ReadonlyMap<string, IMotionArgumentSource>,
  ): IMotionTask {
    const { definition }: IMotionBlock = block;
    const selected: number | undefined = port === undefined
      ? undefined
      : definition.outputs[port];
    const policy: IMotionOrder = run.onEvent === undefined
      ? block
      : (block.observed ?? block);
    const order: IMotionSelection = selected !== undefined && requested
      ? motionTaskOrder(block, selected, true, policy)
      : requested
        ? policy.demand
        : policy.effects;
    const observations: IMotionObservations | undefined = run.trace === undefined
      ? undefined
      : prepareMotionObservations(
          run.generation,
          (): number => ++run.identities,
        );
    let clocks: Map<number, IAutoMovieMotionPreparedClock> | undefined;
    let projected: Map<string, IAutoMovieMotionSecondsInput> | undefined;
    let pending: Map<number, () => IMotionTask> | undefined;
    const values: number[] = [];
    let producers: Map<number, number> | undefined;
    // A fixed order contains each slot once. Only a second walk (a delayed
    // argument or a suspended port) or elimination tracing needs membership.
    const visited: Set<number> | undefined =
      run.trace !== undefined || block.graph !== undefined || (selected !== undefined && !requested)
        ? new Set()
        : undefined;
    let timings: Map<number, ILeggedTimingGeneration> | undefined;
    let lifts: Map<number, {
      readonly input: IAutoMovieMotionPickUpBinding;
      readonly params: ReturnType<typeof preparePickUpRequest>;
      readonly fields: Set<string> | undefined;
      readonly context: IAutoMovieMotionPickUpBinding["context"];
      readonly result: IAutoMovieMotionPickUpLiftOutput["value"];
    }> | undefined;
    let movements: Map<number, ILeggedSupportGeneration> | undefined;
    let launches: Map<number, IFlightLaunch> | undefined;
    let impacts: Map<number, IFlightImpact | null> | undefined;
    let flightFailures: Map<number, readonly IAutoMovieMotionProgramError[]> | undefined;
    let refusals: Set<number> | undefined;
    const outputs: Map<number, readonly IAutoMovieMotionOutput[]> = new Map();
    return walk(order, false, selected !== undefined && !requested);

    function* demand(slot: number): IMotionTask {
      if (visited !== undefined && !visited.has(slot))
        yield walk(motionTaskOrder(block, slot, false, policy), true);
      const resume: (() => IMotionTask) | undefined = pending?.get(slot);
      if (resume !== undefined && run.errors.length === 0) {
        pending!.delete(slot);
        if (!reuseScalar(slot)) {
          values[slot] = (yield resume()).scalar!;
          if (run.errors.length === 0) rememberScalar(slot);
        }
        if (run.errors.length === 0) observations?.result(slot);
      }
      return { outputs: [] };
    }

    function execution(slot: number): IMotionAddress {
      return {
        ...motionOccurrence(scope, slot),
        attempt: 0,
        consumer: slot,
        stage: "binding",
      };
    }
    function scalar(operand: IAutoMovieMotionOperand): number {
      return operand.type === "value" ? operand.value : values[operand.slot]!;
    }
    function reuseScalar(slot: number): boolean {
      const group: number | undefined = block.groups?.[slot];
      if (group === undefined || values[group] === undefined) return false;
      values[slot] = values[group]!;
      if (run.trace !== undefined) {
        run.trace({
          type: "shared",
          slot,
          canonical: group,
          producer: motionOccurrence(scope, producers?.get(group) ?? group),
          producerGeneration: run.generation,
          generation: run.generation,
          execution: execution(slot),
          versions: [],
        });
      }
      return true;
    }
    function rememberScalar(slot: number): void {
      const group: number | undefined = block.groups?.[slot];
      if (group === undefined || group === slot) return;
      // The first reached occurrence owns this value even when an earlier
      // declaration has the canonical index. Its sibling need not activate.
      values[group] = values[slot]!;
      if (run.trace !== undefined) (producers ??= new Map()).set(group, slot);
    }
    function recordRefusal(slot: number): void {
      observations?.refuse(slot);
      (refusals ??= new Set()).add(slot);
      run.accepted = false;
    }
    function enter(
      call: IAutoMovieMotionCall,
      child: IMotionScope,
      publish: boolean,
      carry?: string,
      previous?: number,
    ): IMotionTask {
      const bindings: Map<string, IAutoMovieMotionBinding> = new Map();
      let delayed: Map<string, IMotionArgumentSource> | undefined;
      for (const pair of call.bindings) {
        if (pair.target === carry && previous !== undefined) {
          bindings.set(pair.target, {
            type: "scalar",
            name: pair.target,
            value: previous,
          });
        } else if (pair.type !== "input") {
          const slot: number = pair.slot;
          (delayed ??= new Map()).set(pair.target, {
            scope, slot, demand: (): IMotionTask => demand(slot),
            ...(observations !== undefined && {
              observation: (): IMotionObservation | undefined => observations.read(slot),
            }),
            ...(pair.type === "cut" && { cut: pair.index }),
            value: pair.type === "cut"
              ? (): number => clocks!.get(slot)!.projected[pair.index]!
              : block.signatures[slot]!.result === "leggedMove"
                ? (): ILeggedSupportGeneration => movements!.get(slot)!
                : block.signatures[slot]!.result === "ackermannDrive"
                  ? (): IAutoMovieMotionAckermannDriveOutput => {
                    const ride: IAutoMovieMotionOutput | undefined = outputs.get(slot)?.[0];
                    if (ride?.type !== "ackermannDrive")
                      throw new Error("The caller lost its vehicle plan.");
                    return ride;
                  }
                  : (): number => values[slot]!,
          });
        } else {
          const source: IMotionArgumentSource | undefined = supplied?.get(
            pair.source,
          );
          if (source !== undefined)
            (delayed ??= new Map()).set(pair.target, source);
          else {
            const value: IAutoMovieMotionBinding | undefined = env.get(
              pair.source,
            );
            if (value !== undefined) bindings.set(pair.target, value);
          }
        }
      }
      return activate(
        run.blocks.get(call.definition)!,
        bindings,
        child,
        publish,
        call.port,
        delayed,
      );
    }
    function* carry(
      slot: number,
      body: IAutoMovieMotionCall,
      parameter: string,
      count: number,
    ): IMotionTask {
      let previous: number | undefined;
      for (let iteration: number = 0; iteration < count; ++iteration) {
        const child: IMotionTaskResult = yield enter(
          body,
          { parent: scope, root: scope.root, slot, iteration },
          true,
          parameter,
          previous,
        );
        if (run.errors.length !== 0) return { outputs: [] };
        previous = child.scalar!;
      }
      return { outputs: [], scalar: previous! };
    }
    // Resolve a projected clock only when this particular operand is reached.
    // An earlier live getter may change the placement or stop the operation.
    function* project(name: string): IMotionTask {
      const source: IMotionArgumentSource = supplied!.get(name)!;
      yield source.demand();
      if (run.errors.length === 0) {
        observations?.forward(name, source.observation?.(), source.cut);
        const value: ReturnType<IMotionArgumentSource["value"]> = source.value();
        if (typeof value !== "number")
          throw new Error("The projected cut lost its instant.");
        (projected ??= new Map()).set(name, { type: "seconds", name, value });
      }
      return { outputs: [] };
    }
    function seconds(name: string): IAutoMovieMotionSecondsInput | undefined {
      const cut: IAutoMovieMotionSecondsInput | undefined = projected?.get(
        name,
      );
      if (cut !== undefined) return cut;
      const input: IAutoMovieMotionBinding | undefined = env.get(name);
      if (input?.type !== "seconds") return undefined;
      observations?.input(name, input);
      return input;
    }
    function refuse(
      slot: number,
      value: unknown,
      reason: string,
      fix: string,
      field: string = "",
    ): void {
      run.errors.push(
        motionProgramError(
          motionInputPath(scope, slot) + field,
          definition.commands[slot]!.source,
          value,
          reason,
          fix,
          motionOccurrence(scope, slot),
        ),
      );
    }
    function* walk(
      selection: IMotionSelection,
      delayed: boolean,
      suspend: boolean = false,
      resumeSlot?: number,
    ): IMotionTask {
      const steps: readonly number[] = selection.order;
      if (scope.parent !== undefined || delayed)
        motionBlockIssues(block, scope, steps, env, run.errors, run.onEvent !== undefined, requested && selected === undefined, supplied);
      if (run.errors.length !== 0) return { outputs: [] };
      // The branch or repeat count is now known. Project only its proven
      // scalar and movement prerequisites before entering the first child effect.
      if (supplied !== undefined && selection.reads !== undefined &&
          (scope.branch !== undefined || scope.iteration !== undefined)) {
        let argumentsInOrder: IMotionArgumentSource[] | undefined;
        for (const name of selection.reads) {
          const source: IMotionArgumentSource | undefined = supplied.get(name);
          if (source !== undefined) (argumentsInOrder ??= []).push(source);
        }
        if (argumentsInOrder !== undefined) {
          if (argumentsInOrder.length > 1)
            argumentsInOrder.sort((
              a: IMotionArgumentSource,
              b: IMotionArgumentSource,
            ): number => {
              if (a.scope === b.scope) return a.slot - b.slot;
              // All sources are on the same ancestry. The caller's earlier
              // slots precede any local declaration of a deeper invocation.
              for (
                let parent: IMotionScope | undefined = b.scope.parent;
                parent !== undefined;
                parent = parent.parent
              )
                if (parent === a.scope) return -1;
              return 1;
            });
          for (const source of argumentsInOrder) {
            yield source.demand();
            if (run.errors.length !== 0) return { outputs: [] };
          }
        }
      }
      for (const slot of steps) {
        if (visited?.has(slot)) continue;
        visited?.add(slot);
        const command: (typeof definition.commands)[number] = definition.commands[slot]!;
        const signature: IMotionSignature = block.signatures[slot]!;
        let fields: Set<string> | undefined;
        const publish: boolean = requested &&
          selected === undefined &&
          block.requested.has(slot);
        if (command.type === "emit" && !publish && run.onEvent === undefined) {
          run.trace?.({
            type: "eliminated",
            stage: "binding",
            slot,
            reason: "undemanded",
            source: motionOccurrence(scope, slot),
            generation: run.generation,
          });
          continue;
        }
        if (pending !== undefined)
          for (const [operand] of signature.operands)
            if (pending.has(operand)) {
              yield demand(operand);
              if (run.errors.length !== 0) break;
            }
        if (run.errors.length !== 0) break;
        switch (command.type) {
          case "clock": {
            const cuts: number[] = [];
            for (const name of command.cuts) {
              if (supplied?.has(name) && !projected?.has(name))
                yield project(name);
              if (run.errors.length !== 0) break;
              cuts.push(seconds(name)!.value);
            }
            if (run.errors.length !== 0) break;
            const placement: IAutoMovieMotionBinding = env.get(
              command.placement,
            )!;
            if (placement.type !== "placement")
              throw new Error("An admitted clock lost its placement.");
            observations?.input(command.placement, placement);
            if (run.trace !== undefined)
              countMotionWork(run.trace, run.generation, motionOccurrence(scope, slot), "prepare");
            const clock: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
              cuts,
              placement.value,
            );
            if (!clock.success) {
              for (const error of clock.errors)
                refuse(slot, error.value, error.reason, error.fix, `.${error.axis ?? "placement"}`);
              break;
            }
            (clocks ??= new Map()).set(slot, clock.value);
            if (publish)
              outputs.set(slot, [{ type: "clock", occurrence: motionOccurrence(scope, slot), value: clock.value }]);
            observations?.result(slot, undefined, {
              start: clock.value.projected[0]!,
              end: clock.value.projected.at(-1)!,
            });
            break;
          }
          case "capture": {
            const source: IAutoMovieMotionOutput | undefined = outputs.get(
              command.movement,
            )?.[0];
            if (
              source?.type !== "leggedMove" &&
              source?.type !== "ackermannDrive"
            )
              throw new Error("The admitted movement lost its frame source.");
            let value: IAutoMovieMotionFrameOutput["value"];
            if (!source.value.success) {
              recordRefusal(slot);
              value = source.value;
            } else {
              const times: Map<string, number> = new Map();
              for (const field of ["instant", "start", "end"] as const) {
                const name: string = command[field];
                if (times.has(name)) continue;
                if (supplied?.has(name) && !projected?.has(name)) {
                  if (run.errors.length !== 0) break;
                  yield project(name);
                  if (run.errors.length !== 0) break;
                }
                const input: IAutoMovieMotionSecondsInput | undefined = seconds(
                  name,
                );
                if (input === undefined) {
                  refuse(
                    slot,
                    name,
                    "The capture has no matching clock.",
                    "Bind the named film second.",
                    `.${field}`,
                  );
                  continue;
                }
                const time: number = input.value;
                if (!Number.isFinite(time))
                  refuse(slot, time, "The capture needs finite film seconds.", "Use a finite instant.", `.${field}`);
                times.set(name, time);
              }
              if (run.errors.length !== 0) break;
              const start: number = times.get(command.start)!;
              const end: number = times.get(command.end)!;
              if (start > end) {
                refuse(
                  slot,
                  end,
                  "The hold closes before it opens.",
                  "Use an ordered interval.",
                  ".end",
                );
                break;
              }
              const frame: IAutoMovieMotionTransformTrack | undefined = bindMotionFrame(
                run,
                scope,
                slot,
                {
                  type: "capture",
                  command,
                  start,
                  end,
                  instant: times.get(command.instant)!,
                  projection: movements?.get(command.movement)?.projection,
                  plan: source.type === "leggedMove"
                    ? source.value.value.plan
                    : source.value.value,
                },
              );
              if (frame === undefined) {
                refuse(
                  slot,
                  command.movement,
                  "The root is not a finite rigid transform.",
                  "Use finite world coordinates and a unit rotation.",
                  ".movement",
                );
                break;
              }
              observations?.result(
                slot,
                undefined,
                { start, end },
                undefined,
                frame.channel,
              );
              value =
                { success: true, value: frame, warnings: source.value.warnings };
            }
            outputs.set(slot, [
              {
                type: "frame",
                occurrence: motionOccurrence(scope, slot),
                value,
              },
            ]);
            break;
          }
          case "composeFrame": {
            const parent: IAutoMovieMotionOutput | undefined = outputs.get(
              command.parent,
            )?.[0];
            if (parent?.type !== "frame")
              throw new Error("The admitted capture lost its result.");
            let value: IAutoMovieMotionFrameOutput["value"];
            if (!parent.value.success) {
              recordRefusal(slot);
              value = parent.value;
            } else {
              yield demand(command.local);
              if (run.errors.length !== 0) break;
              const local: IAutoMovieMotionOutput | undefined = outputs.get(
                command.local,
              )?.[0];
              if (local?.type !== "track" || local.value.type !== "transform")
                throw new Error("The admitted child lost its local transform.");
              const frame: IAutoMovieMotionTransformTrack | undefined = bindMotionFrame(
                run,
                scope,
                slot,
                {
                  type: "composeFrame",
                  command,
                  parent: parent.value.value,
                  local: local.value,
                },
              );
              if (frame === undefined) {
                refuse(
                  slot,
                  command.local,
                  "The requested frame intervals do not intersect.",
                  "Use overlapping film windows.",
                  ".local",
                );
                break;
              }
              observations?.result(
                slot,
                undefined,
                { start: frame.start, end: frame.end },
                undefined,
                frame.channel,
              );
              value =
                { success: true, value: frame, warnings: parent.value.warnings };
            }
            if (publish)
              outputs.set(slot, [{ type: "frame", occurrence: motionOccurrence(scope, slot), value }]);
            break;
          }
          case "curve":
          case "hold": {
            if (supplied?.has(command.start) && !projected?.has(command.start))
              yield project(command.start);
            if (run.errors.length !== 0) break;
            const start: number = seconds(command.start)!.value;
            if (supplied?.has(command.end) && !projected?.has(command.end))
              yield project(command.end);
            if (run.errors.length !== 0) break;
            const end: number = command.start === command.end
              ? start
              : seconds(command.end)!.value;
            if (
              !Number.isFinite(end - start) ||
              end < start ||
              (command.type === "curve" &&
              end === start)
            )
              refuse(slot, [start, end], "The channel interval has no usable duration.",
                "Supply ordered finite seconds and a positive duration for a curve.",
                Number.isFinite(start) ? ".end" : ".start");
            else if (publish || block.frameInputs?.has(slot)) {
              const transform: boolean = (command.type === "curve" ? command.keys : command.constant).type ===
                "transform";
              if (!transform && run.trace !== undefined)
                countMotionWork(run.trace, run.generation, motionOccurrence(scope, slot), "prepare");
              const value: ReturnType<typeof prepareMotionTrack> = transform
                ? bindMotionFrame(run, scope, slot, { type: "track", command, start, end })!
                : prepareMotionTrack(command, start, end);
              observations?.result(
                slot,
                undefined,
                { start, end },
                undefined,
                value.type === "transform" ? value.channel : undefined,
              );
              outputs.set(slot, [
                {
                  type: "track",
                  occurrence: motionOccurrence(scope, slot),
                  value,
                },
              ]);
            }
            break;
          }
          case "receive": {
            const source: IMotionArgumentSource = supplied!.get(command.input)!;
            yield source.demand();
            if (run.errors.length !== 0) break;
            observations?.forward(command.input, source.observation?.());
            const movement: ReturnType<IMotionArgumentSource["value"]> = source.value();
            if (typeof movement === "number")
              throw new Error("The caller lost its movement.");
            if ("binding" in movement) {
              (movements ??= new Map()).set(slot, movement);
              if (!movement.result.success) recordRefusal(slot);
              if (publish || block.frameInputs?.has(slot))
                outputs.set(slot, [{ type: "leggedMove", occurrence: motionOccurrence(scope, slot), value: movement.result }]);
            } else {
              if (!movement.value.success) recordRefusal(slot);
              if (publish || block.frameInputs?.has(slot))
                outputs.set(slot, [{ type: "ackermannDrive", occurrence: motionOccurrence(scope, slot), value: movement.value }]);
            }
            break;
          }
          case "read": {
            const source: IMotionArgumentSource | undefined = supplied?.get(
              command.input,
            );
            if (source !== undefined) {
              yield source.demand();
              if (run.errors.length === 0) {
                observations?.forward(command.input, source.observation?.());
                const value: ReturnType<IMotionArgumentSource["value"]> = source.value();
                if (typeof value !== "number")
                  throw new Error("The scalar parameter lost its number.");
                values[slot] = value;
              }
            } else {
              const input: IAutoMovieMotionBinding = env.get(command.input)!;
              if (input.type === "scalar") {
                observations?.input(command.input, input);
                values[slot] = input.value;
              }
            }
            break;
          }
          case "compute": {
            if (reuseScalar(slot)) break;
            const a: number = scalar(command.left);
            const b: number = scalar(command.right);
            values[slot] = command.operator === "add" ? a + b : a * b;
            if (Number.isFinite(values[slot])) rememberScalar(slot);
            break;
          }
          case "check": {
            const value: number = scalar(command.input);
            if (!(value >= command.minimum && value <= command.maximum))
              refuse(slot, value, "The reached value is outside its admitted range.",
                `Use a value in [${command.minimum}, ${command.maximum}].`);
            else values[slot] = value;
            break;
          }
          case "opaque": {
            const input: IAutoMovieMotionBinding = env.get(command.input)!;
            if (input.type === "opaque") {
              observations?.input(command.input, input);
              run.trace?.({
                type: "conservative",
                reason: "opaque",
                slot,
                execution: execution(slot),
                generation: run.generation,
              });
              values[slot] = input.read(motionOccurrence(scope, slot));
            }
            break;
          }
          case "emit": {
            if (
              supplied?.has(command.instant) &&
              !projected?.has(command.instant)
            )
              yield project(command.instant);
            if (run.errors.length !== 0) break;
            const input: IAutoMovieMotionSecondsInput | undefined = seconds(
              command.instant,
            );
            if (input !== undefined) {
              const time: number = input.value;
              if (!Number.isFinite(time)) {
                refuse(
                  slot,
                  time,
                  "The event time is not finite.",
                  "Supply a finite instant in film seconds.",
                  ".instant",
                );
                break;
              }
              const event: IAutoMovieMotionEmitOutput = {
                type: "emit",
                name: command.name,
                occurrence: motionOccurrence(scope, slot),
                time,
              };
              const deliver: IMotionRun["onEvent"] = run.onEvent;
              deliver?.(event);
              if (publish) outputs.set(slot, [event]);
            }
            break;
          }
          case "call": {
            const consume: boolean = publish ||
              (selected === slot &&
              !suspend) ||
              delayed ||
              selection.forwarded?.has(slot) === true;
            if (command.port !== undefined) {
              if (reuseScalar(slot)) break;
              const body: IMotionBlock = run.blocks.get(command.definition)!;
              if (
                !consume &&
                body.effects.order.length === 0 &&
                !(run.onEvent !== undefined &&
                body.observed !== undefined)
              ) {
                (pending ??= new Map()).set(slot, (): IMotionTask =>
                  enter(
                    command,
                    { parent: scope, root: scope.root, slot },
                    true,
                  ),
                );
                break;
              }
            }
            const child: IMotionTaskResult = yield enter(
              command,
              { parent: scope, root: scope.root, slot },
              consume,
            );
            if (child.resume !== undefined)
              (pending ??= new Map()).set(slot, child.resume);
            else if (command.port !== undefined) {
              values[slot] = child.scalar!;
              if (run.errors.length === 0) rememberScalar(slot);
            } else if (publish) outputs.set(slot, child.outputs);
            break;
          }
          case "choice": {
            let label: string;
            if (typeof command.selector === "string") {
              const selector: IAutoMovieMotionBinding = env.get(
                command.selector,
              )!;
              if (selector.type !== "selector") break;
              observations?.input(command.selector, selector);
              label = selector.value;
            } else {
              const source: number = command.selector.slot;
              switch (command.selector.type) {
                case "positive":
                  label = values[source]! > 0 ? "positive" : "nonpositive";
                  break;
                case "outcome":
                  label = refusals?.has(source) ? "refused" : "accepted";
                  break;
                case "contact":
                  label =
                    refusals?.has(source) ? "refused" : impacts!.get(source) === null ? "miss" : "hit";
                  break;
              }
            }
            const branch: number = command.cases.findIndex(
              (arm: IAutoMovieMotionCase): boolean => arm.label === label,
            );
            if (branch === -1)
              refuse(slot, label, "The runtime label selects no arm.", "Supply one of the declared labels.", ".selector");
            else {
              if (run.trace !== undefined)
                for (let i: number = 0; i < command.cases.length; ++i)
                  if (i !== branch) run.trace({
                    type: "eliminated", stage: "binding", slot, reason: "guard", witness: slot,
                    execution: execution(slot), generation: run.generation,
                    source: { root: scope.root, path: [...motionOccurrence(scope, slot).path, i] },
                  });
              const child: IMotionTaskResult = yield enter(
                command.cases[branch]!.call,
                { parent: scope, root: scope.root, slot, branch },
                publish || (selected === slot && !suspend) || delayed || selection.forwarded?.has(slot) === true,
              );
              if (child.resume !== undefined)
                (pending ??= new Map()).set(slot, child.resume);
              else if (signature.result === "scalar")
                values[slot] = child.scalar!;
              else if (publish) outputs.set(slot, child.scalar === undefined ? child.outputs
                : [{ type: "scalar", occurrence: motionOccurrence(scope, slot), value: child.scalar }]);
            }
            break;
          }
          case "repeat": {
            const count: number = scalar(command.count);
            if (!Number.isSafeInteger(count) || count < 1) {
              refuse(
                slot,
                count,
                "The repeat needs a positive count.",
                "Use a positive safe integer.",
                ".count",
              );
              break;
            }
            if (count > 1 && block.singlePass?.has(slot)) {
              refuse(
                slot,
                command.carry,
                "A live return cannot supply the next iteration's fixed scalar argument.",
                "Carry a fixed scalar port or read the observation inside each iteration.",
                ".carry",
              );
              break;
            }
            const body: IMotionBlock = run.blocks.get(command.body.definition)!;
            const active: boolean = body.effects.order.length !== 0 ||
              (run.onEvent !== undefined && body.observed !== undefined);
            if (command.carry !== undefined) {
              const parameter: string = command.carry;
              if (
                publish ||
                (selected === slot &&
                !suspend) ||
                delayed ||
                active ||
                selection.forwarded?.has(slot) === true
              )
                values[slot] =
                  (yield carry(slot, command.body, parameter, count)).scalar!;
              else
                (pending ??= new Map()).set(slot, (): IMotionTask =>
                  carry(slot, command.body, parameter, count));
              break;
            }
            if (!publish && !active) break;
            const parts: IAutoMovieMotionOutput[] = [];
            for (let i: number = 0; i < count; ++i) {
              const child: IMotionTaskResult = yield enter(
                command.body,
                { parent: scope, root: scope.root, slot, iteration: i },
                publish,
              );
              for (const output of child.outputs) parts.push(output);
              if (child.scalar !== undefined && publish) {
                const occurrence: IAutoMovieMotionOccurrence = motionOccurrence(
                  scope,
                  slot,
                );
                parts.push({
                  type: "scalar",
                  occurrence: {
                    ...occurrence,
                    iterations: [...occurrence.iterations, i],
                  },
                  value: child.scalar,
                });
              }
              if (run.errors.length !== 0) break;
            }
            if (publish) outputs.set(slot, parts);
            break;
          }
          case "compose": {
            const input: IAutoMovieMotionBinding = env.get(command.input)!;
            if (input.type !== "human") break;
            observations?.input(command.input, input);
            if (run.trace !== undefined)
              countMotionWork(run.trace, run.generation, motionOccurrence(scope, slot), "prepare");
            const result: ReturnType<IHumanCompositionPlan<string, string>["prepare"]> =
              block.humans.get(slot)!.prepare(input.context, input.binding);
            if (!result.success) recordRefusal(slot);
            if (publish)
              outputs.set(slot, [{ type: "human", occurrence: motionOccurrence(scope, slot), value: result }]);
            break;
          }
          case "solve": {
            const law: typeof command.law = command.law;
            const address: IAutoMovieMotionOccurrence = motionOccurrence(
              scope,
              slot,
            );
            if (law.type === "pickUpLift") {
              const input: IAutoMovieMotionBinding = env.get(law.action)!;
              if (input.type !== "pickUp") break;
              observations?.input(law.action, input);
              if (run.trace !== undefined)
                countMotionWork(run.trace, run.generation, address, "prepare");
              if (observations !== undefined) fields = new Set(["holds"]);
              const context: IAutoMovieMotionPickUpBinding["context"] = input.context;
              const params = preparePickUpRequest(context, fields);
              const result: ReturnType<typeof admitPickUpLift> = admitPickUpLift(
                context,
                params,
                fields === undefined ? undefined : () => fields!.add("offset"),
              );
              if (result.success && result.value.defaults.length > 0)
                fields?.add("defaults");
              (lifts ??= new Map()).set(slot, {
                input,
                params,
                context,
                result,
                fields,
              });
              if (!result.success) recordRefusal(slot);
              if (publish)
                outputs.set(slot, [{ type: "pickUpLift", occurrence: address, value: result }]);
              break;
            }
            if (law.type === "pickUp") {
              const lift = lifts!.get(law.lift)!;
              fields = lift.fields;
              fields?.clear();
              if (run.trace !== undefined && lift.result.success)
                countMotionWork(run.trace, run.generation, address, "prepare");
              const result: ReturnType<typeof bindPickUp> = bindPickUp(
                lift.context,
                lift.params,
                lift.input,
                lift.result,
                fields,
              );
              if (!result.success) recordRefusal(slot);
              if (publish)
                outputs.set(slot, [{ type: "human", occurrence: address, value: result }]);
              break;
            }
            const key: string = `${address.root}:${address.path.join(".")}:${address.iterations.join(".")}`;
            if (law.type === "ackermannDrive") {
              const vehicle: IAutoMovieMotionBinding = env.get(law.vehicle)!;
              const course: IAutoMovieMotionBinding = env.get(law.course)!;
              if (
                vehicle.type !== "ackermannVehicle" ||
                course.type !== "vehicleCourse"
              )
                break;
              const rig: number = vehicle.generation;
              const road: number = course.generation;
              if (!Number.isFinite(rig))
                refuse(slot, rig, "The vehicle generation is not finite.", "Supply a finite revision.", ".law.vehicle.generation");
              if (!Number.isFinite(road))
                refuse(slot, road, "The course generation is not finite.", "Supply a finite revision.", ".law.course.generation");
              if (run.errors.length !== 0) break;
              observations?.input(law.vehicle, vehicle, rig);
              observations?.input(law.course, course, road);
              const previous: IAckermannGeneration | undefined = run.previous.vehicles?.get(
                key,
              );
              const ride: IAckermannGeneration = bindAckermannDrive(
                {
                  type: "ackermannVehicle",
                  name: vehicle.name,
                  generation: rig,
                  value: vehicle.value,
                },
                {
                  type: "vehicleCourse",
                  name: course.name,
                  generation: road,
                  value: course.value,
                },
                previous,
              );
              if (ride === previous)
                run.trace?.({
                  type: "shared", slot, canonical: slot, versions: [rig, road],
                  generation: run.generation, execution: execution(slot),
                });
              else if (run.trace !== undefined)
                countMotionWork(run.trace, run.generation, address, "prepare");
              if (ride.result.success)
                (run.next.vehicles ??= new Map()).set(key, ride);
              else recordRefusal(slot);
              if (publish || block.frameInputs?.has(slot))
                outputs.set(slot, [{ type: "ackermannDrive", occurrence: address, value: ride.result }]);
            } else if (law.type === "leggedTiming") {
              const input: IAutoMovieMotionBinding = env.get(law.timing)!;
              if (input.type !== "leggedTiming") break;
              const generation: number = input.generation;
              if (!Number.isFinite(generation)) {
                refuse(
                  slot,
                  generation,
                  "The timing generation is not finite.",
                  "Supply a finite revision.",
                  ".law.timing.generation",
                );
                break;
              }
              observations?.input(law.timing, input, generation);
              const previous: ILeggedTimingGeneration | undefined = run.previous.timing?.get(
                key,
              );
              const timing: ILeggedTimingGeneration = prepareLeggedTransportBinding(
                {
                  type: input.type,
                  name: input.name,
                  value: input.value,
                  generation,
                },
                previous,
              );
              if (timing === previous)
                run.trace?.({
                  type: "shared", slot, canonical: slot, versions: [generation],
                  generation: run.generation, execution: execution(slot),
                });
              else if (run.trace !== undefined)
                countMotionWork(run.trace, run.generation, address, "prepare");
              (run.next.timing ??= new Map()).set(key, timing);
              (timings ??= new Map()).set(slot, timing);
            } else if (law.type === "animalDraft") {
              const movement: ILeggedSupportGeneration = movements!.get(
                law.movement,
              )!;
              const cart: IAutoMovieMotionBinding = env.get(law.cart)!;
              if (cart.type !== "draftCart") break;
              const generation: number = cart.generation;
              if (!Number.isFinite(generation)) {
                refuse(
                  slot,
                  generation,
                  "The cart generation is not finite.",
                  "Supply a finite revision.",
                  ".law.cart.generation",
                );
                break;
              }
              observations?.input(law.cart, cart, generation);
              if (run.trace !== undefined)
                countMotionWork(run.trace, run.generation, address, "prepare");
              const value: ReturnType<typeof finishAnimalDraft<string, string, string, string>> =
                finishAnimalDraft(
                  movement.binding.value,
                  movement.result,
                  { cart: cart.value },
                  (
                    plan: IAutoMovieMotionEntityPlan,
                  ): IAutoMovieMotionEntityReader | undefined =>
                    bindMotionEntity(run, plan, movement.projection)?.reader(),
                );
              if (!value.success) recordRefusal(slot);
              if (publish)
                outputs.set(slot, [{ type: "animalDraft", occurrence: address, value }]);
            } else if (
              law.type === "leggedFootfalls" ||
              law.type === "leggedMove"
            ) {
              const timing: ILeggedTimingGeneration = timings!.get(law.timing)!;
              if (law.type === "leggedFootfalls") {
                const result: ReturnType<typeof timing.reader.footfalls> = timing.reader.footfalls();
                if (!result.success) recordRefusal(slot);
                if (publish)
                  outputs.set(slot, [{ type: "leggedFootfalls", occurrence: address, value: result }]);
              } else {
                const support: IAutoMovieMotionBinding = env.get(law.support)!;
                if (support.type !== "leggedSupport") break;
                const generation: number = support.generation;
                if (!Number.isFinite(generation)) {
                  refuse(
                    slot,
                    generation,
                    "The support generation is not finite.",
                    "Supply a finite revision.",
                    ".law.support.generation",
                  );
                  break;
                }
                observations?.input(law.support, support, generation);
                const previous: ILeggedSupportGeneration | undefined = run.previous.support?.get(
                  key,
                );
                const movement: ILeggedSupportGeneration = bindLeggedSupport(
                  timing,
                  {
                    type: support.type,
                    name: support.name,
                    value: support.value,
                    generation,
                  },
                  previous,
                );
                if (movement === previous)
                  run.trace?.({
                    type: "shared", slot, canonical: slot, versions: [timing.binding.generation, generation],
                    generation: run.generation, execution: execution(slot),
                  });
                else if (run.trace !== undefined)
                  countMotionWork(run.trace, run.generation, address, "prepare");
                if (!movement.result.success) recordRefusal(slot);
                (run.next.support ??= new Map()).set(key, movement);
                (movements ??= new Map()).set(slot, movement);
                if (publish || block.frameInputs?.has(slot))
                  outputs.set(slot, [{ type: "leggedMove", occurrence: address, value: movement.result }]);
              }
            } else if (law.type === "movement") {
              const input: IAutoMovieMotionBinding = env.get(law.movement)!;
              if (input.type !== "movement") break;
              const generation: number = input.generation;
              if (!Number.isFinite(generation)) {
                refuse(
                  slot,
                  generation,
                  "The movement generation is not finite.",
                  "Supply a finite revision.",
                  ".law.movement.generation",
                );
                break;
              }
              observations?.input(law.movement, input, generation);
              recordRefusal(slot);
              if (publish)
                outputs.set(slot, [{
                  type: "movement",
                  occurrence: address,
                  value: refuseMovement({
                    kind: "coverage",
                    path: law.movement,
                    value: input.value.type,
                    expected: "a movement the compiler serves",
                    reason: `the compiler has no service for a "${input.value.type}" movement yet`,
                    fix: "declare the movement with a law the compiler serves",
                  }, null),
                }]);
            } else {
              const flight: ReturnType<typeof executeFlightLaw> = executeFlightLaw(
                law,
                slot,
                env,
                launches ??= new Map(),
                impacts ??= new Map(),
                address,
                publish,
                command.source,
                run,
                scope,
                key,
                observations,
                flightFailures ??= new Map(),
              );
              if (flightFailures.has(slot)) recordRefusal(slot);
              if (law.type === "flightImpact" && impacts?.get(slot) === null)
                observations?.miss(slot);
              if (!flight.success) run.errors.push(...flight.errors);
              else if (flight.value !== null) outputs.set(slot, [flight.value]);
            }
            break;
          }
        }
        if (run.errors.length === 0 &&
            (command.type === "read" ||
              command.type === "opaque" ||
              command.type === "compute") &&
            !Number.isFinite(values[slot]))
          refuse(slot, values[slot], "The requested scalar is not finite.",
            "Supply finite inputs and keep the result within the number range.", command.type === "compute" ? "" : ".input");
        if (observations !== undefined) {
          if (run.errors.length === 0 && !pending?.has(slot))
            observations.result(slot);
          signature.resources ??= motionResources(command, signature.result);
          run.trace?.({
            type: "retained",
            reason: signature.effect ? "effect" : "demand",
            execution: execution(slot),
            slot,
            generation: run.generation,
            resources: observations.bind(signature.resources, slot, fields),
          });
        }
        if (publish && signature.result === "scalar" && run.errors.length === 0)
          outputs.set(slot, [{ type: "scalar", occurrence: motionOccurrence(scope, slot), value: values[slot]! }]);
        if (run.errors.length !== 0) break;
      }
      if (resumeSlot !== undefined) {
        if (pending?.has(resumeSlot)) yield demand(resumeSlot);
        return { outputs: [], scalar: values[resumeSlot]! };
      }
      if (delayed) return { outputs: [] };
      if (suspend && selected !== undefined && run.errors.length === 0)
        return { outputs: [], resume: (): IMotionTask => walk(motionTaskOrder(block, selected, false, policy), true, false, selected) };
      if (
        run.trace !== undefined &&
        visited !== undefined &&
        visited.size !== definition.commands.length
      )
        for (let i: number = 0; i < definition.commands.length; ++i)
          if (!visited.has(i)) run.trace({
            type: "eliminated", stage: "binding", slot: i, reason: "undemanded",
            source: motionOccurrence(scope, i),
          });
      if (selected !== undefined)
        return { outputs: [], scalar: values[selected]! };
      const result: IAutoMovieMotionOutput[] = [];
      if (requested)
        for (const slot of definition.outputs)
          for (const value of outputs.get(slot) ?? []) {
            // A caller owns its published metadata. Keep shared readers private
            // across bindings, even when publishing their intermediate values.
            if (value.type === "frame" && value.value.success) {
              const frame: IAutoMovieMotionTransformTrack = value.value.value;
              result.push({
                ...value,
                value: {
                  ...value.value,
                  value: { ...frame, channel: { ...frame.channel } },
                },
              });
            } else if (
              value.type === "track" &&
              value.value.type === "transform"
            )
              result.push({ ...value, value: { ...value.value, channel: { ...value.value.channel } } });
            else result.push(value);
          }
      return { outputs: result };
    }
  }
}
