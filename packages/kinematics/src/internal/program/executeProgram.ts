import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionBinding,
  IAutoMovieMotionCall,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOperand,
  IAutoMovieMotionOutput,
  IAutoMovieMotionParameter,
  IAutoMovieMotionPlan,
  IAutoMovieMotionPreparedClock,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionTrack,
} from "@automovie/interface";

import type { IMotionProgram } from "./IMotionProgram";
import type { IProgramServices } from "./IProgramServices";
import { prepareProgramClock } from "./prepareProgramClock";
import { prepareProgramFrame } from "./prepareProgramFrame";
import { prepareProgramTrack } from "./prepareProgramTrack";

/**
 * A frame owns its inputs and slot results. Only active inputs and effects
 * are reached. Invoking the observer never shares this frame with a rebind.
 */
export function executeProgram(
  root: IMotionProgram,
  bindings: readonly Context.IData<IAutoMovieMotionBinding>[],
  services: IProgramServices,
  onEvent?: (event: IAutoMovieMotionEmitOutput) => void,
): ReturnType<IAutoMovieMotionPlan["bind"]> {
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionProgramError>[] = [];
  const supplied: Map<string, Context.IData<IAutoMovieMotionBinding>> = new Map();
  for (const [i, binding] of structuredClone(bindings).entries()) {
    if (
      supplied.has(binding.name) ||
      !root.parameters.some((p) => p.name === binding.name)
    )
      errors.push({
        domain: "constraint", kind: "type", severity: "error", path: "", origin: root.id,
        value: binding.name, expected: "one binding per parameter", reason: "Duplicate or unknown binding.",
        fix: "Bind a declared parameter once.", segments: ["bindings", i], sources: [], iterations: [],
      });
    supplied.set(binding.name, binding);
  }
  if (errors.length) return { success: false, value: null, errors };
  function run(
    program: IMotionProgram,
    parent: IAutoMovieMotionOccurrence,
    prefix: readonly (string | number)[],
    get: (
      name: string,
    ) => Context.IData<IAutoMovieMotionBinding> | IAutoMovieMotionOutput | undefined,
    port?: string,
  ): IAutoMovieMotionOutput[] {
    const values: Map<string, Context.IData<IAutoMovieMotionBinding> | IAutoMovieMotionOutput> = new Map();
    const results: Map<string, readonly IAutoMovieMotionOutput[]> = new Map();
    const selected: readonly string[] = port === undefined
      ? program.outputs
      : [port];
    function input(
      name: string,
    ): Context.IData<IAutoMovieMotionBinding> | IAutoMovieMotionOutput | undefined {
      if (values.has(name)) return values.get(name);
      const param: IAutoMovieMotionParameter | undefined = program.parameters.find(
        (p) => p.name === name,
      );
      if (!param) return undefined;
      let value: Context.IData<IAutoMovieMotionBinding> | IAutoMovieMotionOutput | undefined = get(
        name,
      );
      if (
        !value &&
        (param.type === "scalar" ||
        param.type === "seconds") &&
        param.default !== undefined
      )
        value = param.type === "scalar" ? { type: "scalar", name, value: param.default }
          : { type: "seconds", name, value: param.default };
      if (!value || param.type !== value.type) return undefined;
      if ((param.type === "scalar" || param.type === "seconds") &&
          (value.type === "scalar" || value.type === "seconds")) {
        const min = param.minimum ?? -Infinity;
        const max = param.maximum ?? Infinity;
        if (value.value >= min && value.value <= max) {
          values.set(name, value);
          return value;
        }
        // Only reached arguments are checked. A refused value cannot be
        // treated as an omitted override by a composition's own clock.
        const index = prefix.length
          ? -1
          : bindings.findIndex((binding) => binding.name === name);
        if (!errors.length) errors.push({
          domain: "constraint", kind: "range", severity: "error", path: "", origin: program.id,
          value: value.value, axis: name, expected: "a value in the declared range",
          feasible: { kind: "range", minimum: param.minimum ?? null, maximum: param.maximum ?? null,
            unit: param.type === "seconds" ? "s" : "" },
          termination: "infeasible",
          reason: "The bound argument is outside its declared range.", fix: "Correct the value of " + name + ".",
          segments: index < 0 ? [...prefix, "parameters", program.parameters.indexOf(param)] : ["bindings", index, "value"],
          sources: [], iterations: parent.iterations,
        });
        return undefined;
      }
      values.set(name, value);
      return value;
    }
    function seconds(name: string): number {
      const value: ReturnType<typeof input> = input(name);
      return value?.type === "seconds" ? value.value : NaN;
    }
    function slot(name: string): IAutoMovieMotionOutput | undefined {
      const list: readonly IAutoMovieMotionOutput[] | undefined = results.get(name) ??
        evaluate(program.commands.findIndex((c) => c.id === name));
      return list?.length === 1 ? list[0] : undefined;
    }
    function number(arg: IAutoMovieMotionOperand): number {
      if (arg.type === "value") return arg.value;
      const source: IAutoMovieMotionOutput | undefined = slot(arg.slot);
      return source?.type === "scalar" ? source.value : NaN;
    }
    function evaluate(i: number): readonly IAutoMovieMotionOutput[] {
      const command: IMotionProgram["commands"][number] | undefined = program.commands[i];
      if (!command || errors.length) return [];
      const old: readonly IAutoMovieMotionOutput[] | undefined = results.get(
        command.id,
      );
      if (old) return old;
      const occurrence: IAutoMovieMotionOccurrence = {
        root: parent.root,
        path: [...parent.path, command.id],
        iterations: parent.iterations,
      };
      const site: (string | number)[] = [...prefix, "commands", i];
      const outputs: IAutoMovieMotionOutput[] = [];
      function append(rows: readonly IAutoMovieMotionOutput[]): void {
        if (outputs.length + rows.length >= 0x1_0000_0000) {
          fail(
            rows.length,
            "an output expansion representable as an array",
            "range",
          );
          return;
        }
        for (const row of rows) outputs.push(row);
      }
      function fail(
        value: unknown,
        expected: string,
        kind: IAutoMovieMotionProgramError["kind"] = "type",
      ): void {
        if (errors.length) return;
        errors.push({
          domain: "constraint",
          severity: "error",
          kind,
          path: "",
          value,
          expected,
          occurrence,
          origin: command?.source ?? occurrence.path.join("."),
          reason: "The operation cannot bind its inputs.",
          fix: "Supply " + expected + ".",
          sources: [],
          segments: site,
          iterations: occurrence.iterations,
        });
      }
      function invoke(
        call: Context.IData<IAutoMovieMotionCall>,
        index: number,
        suffix: (string | number)[],
        iteration?: number,
        carry?: string,
        prior?: IAutoMovieMotionOutput,
      ): IAutoMovieMotionOutput[] {
        const nested: IMotionProgram = program.children[i]![index]!;
        const address: IAutoMovieMotionOccurrence = iteration === undefined
          ? occurrence
          : { ...occurrence, iterations: [...occurrence.iterations, iteration] };
        return run(
          nested,
          address,
          [...site, ...suffix, "definition"],
          (name) => {
            if (carry === name && prior) return prior;
            const arg: typeof call.bindings[number] | undefined = call.bindings.find(
              (a) => a.target === name,
            );
            if (!arg) return undefined;
            if (arg.type === "input") return input(arg.source);
            const source: IAutoMovieMotionOutput | undefined = slot(arg.slot);
            if (arg.type === "slot") return source;
            const cut: number | undefined = source?.type === "clock"
              ? source.value.projected[arg.index]
              : undefined;
            return cut === undefined
              ? undefined
              : { type: "seconds", value: cut, name };
          },
          call.port,
        );
      }
      switch (command.type) {
        case "compute":
        case "read":
        case "check": {
          let value: number;
          if (command.type === "read") {
            const binding: ReturnType<typeof input> = input(command.input);
            value = binding?.type === "scalar" ? binding.value : NaN;
          } else if (command.type === "check") {
            value = number(command.input);
            if (!(value >= command.minimum && value <= command.maximum))
              fail(value, `a value in [${command.minimum}, ${command.maximum}]`, "range");
          } else {
            const left: number = number(command.left);
            const right: number = number(command.right);
            value = command.operator === "add" ? left + right : left * right;
          }
          if (!Number.isFinite(value))
            fail(command.id, "finite scalar operands", "range");
          if (!errors.length)
            outputs.push({ type: "scalar", occurrence, value });
          break;
        }
        case "emit": {
          const time: number = seconds(command.instant);
          if (!Number.isFinite(time)) fail(command.instant, "a film instant");
          else {
            const event: IAutoMovieMotionEmitOutput = {
              type: "emit",
              occurrence,
              time,
              name: command.name,
            };
            outputs.push(event);
            onEvent?.(structuredClone(event));
          }
          break;
        }
        case "clock": {
          const placement: ReturnType<typeof input> = input(command.placement);
          const value: IAutoMovieMotionPreparedClock | null = placement?.type === "placement"
            ? prepareProgramClock(command.cuts.map(seconds), placement.value)
            : null;
          if (!value)
            fail(command.cuts, "increasing local and projected cuts", "temporal");
          else outputs.push({ type: "clock", occurrence, value });
          break;
        }
        case "curve":
        case "hold": {
          const value: IAutoMovieMotionTrack | null = prepareProgramTrack(
            command,
            seconds(command.start),
            seconds(command.end),
          );
          if (!value) fail(command.id, "an ordered film interval", "temporal");
          else {
            services.track?.(value, command);
            outputs.push({ type: "track", occurrence, value });
          }
          break;
        }
        case "call":
          append(invoke(command, 0, []));
          break;
        case "choice": {
          const { selector } = command;
          let label: string | undefined;
          if (typeof selector === "string") {
            const value: ReturnType<typeof input> = input(selector);
            if (value?.type === "selector") label = value.value;
          } else {
            const result: IAutoMovieMotionOutput | undefined = slot(
              selector.slot,
            );
            if (selector.type === "positive" && result?.type === "scalar")
              label = result.value > 0 ? "positive" : "nonpositive";
            else if (
              selector.type === "contact" &&
              result?.type === "flightImpact"
            )
              label =
                !result.value.success ? "refused" : result.value.value === null ? "miss" : "hit";
            else if (selector.type === "outcome" && result && "value" in result &&
                typeof result.value === "object" && "success" in result.value)
              label = result.value.success ? "accepted" : "refused";
          }
          const j: number = command.cases.findIndex((c) => c.label === label);
          if (j < 0) fail(label ?? null, "a declared choice label");
          else append(invoke(command.cases[j]!.call, j, ["cases", j, "call"]));
          break;
        }
        case "repeat": {
          const count: number = number(command.count);
          if (!(Number.isSafeInteger(count) &&
            count > 0))
            fail(count, "a positive integer count", "range");
          if (
            !command.carry &&
            count >= 0x1_0000_0000 &&
            program.children[i]![0]!.outputs.length
          )
            fail(count, "a representable repeat output", "range");
          let prior: IAutoMovieMotionOutput | undefined;
          for (let j: number = 0; j < count && !errors.length; j++) {
            const rows: IAutoMovieMotionOutput[] = invoke(
              command.body,
              0,
              ["body"],
              j,
              command.carry,
              prior,
            );
            if (command.carry === undefined) append(rows);
            else {
              prior = rows[0];
              if (rows.length !== 1 || prior?.type !== "scalar")
                fail(command.carry, "a scalar repeat port");
            }
          }
          if (prior && !errors.length) outputs.push(prior);
          break;
        }
        case "receive": {
          const value: ReturnType<typeof input> = input(command.input);
          if (value && value.type === command.kind && "occurrence" in value)
            outputs.push(value);
          else fail(command.input, "a matching native result");
          break;
        }
        case "capture":
        case "composeFrame": {
          const frame: ReturnType<typeof prepareProgramFrame> = prepareProgramFrame(
            command,
            occurrence,
            seconds,
            slot,
          );
          if (!frame)
            fail(command.id, "compatible transform channels and overlapping times");
          else outputs.push(frame);
          break;
        }
        case "agenda":
        case "compose":
        case "solve": {
          const result: IAutoMovieMotionOutput | null = services.evaluate(
            command,
            occurrence,
            input,
            slot,
          );
          if (result) outputs.push(result);
          else fail(command.id, "the declared law and its placement context", "physics");
        }
      }
      results.set(command.id, outputs);
      return outputs;
    }
    for (const [i, command] of program.commands.entries()) {
      if (errors.length) break;
      if (selected.includes(command.id) || command.type === "emit" || command.type === "check" ||
          command.type === "call" || command.type === "repeat" || command.type === "choice") evaluate(i);
    }
    return selected.flatMap((name) => results.get(name) ?? []);
  }
  const value: IAutoMovieMotionOutput[] = run(
    root,
    { root: root.id, path: [], iterations: [] },
    [],
    (name) => supplied.get(name),
  );
  return errors.length
    ? { success: false, errors, value: value.length ? value : null }
    : { success: true, value };
}
