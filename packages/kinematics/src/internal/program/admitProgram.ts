import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerOwner,
  IAutoMovieMotionCall,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOperand,
  IAutoMovieMotionParameter,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IMotionProgram } from "./IMotionProgram";
import { programNode } from "./programNode";

/** Resolve every declaration before executing effects. Choices remain lazy at binding. */
export function admitProgram(
  context: Context,
  root: Context.IData<IAutoMovieMotionDefinition>,
  scope: readonly IAutoMovieCompilerOwner[],
): IAutoMovieResult<IMotionProgram, Registry.IRelative<string>, null> {
  const errors: Registry.IRelative<string>[] = [];
  const active: Set<string> = new Set();
  function visit(
    definition: Context.IData<IAutoMovieMotionDefinition>,
    owners: readonly IAutoMovieCompilerOwner[],
    path: readonly (string | number)[],
  ): IMotionProgram | null {
    const { id, parameters, commands, outputs } = definition;
    const identity: string = context.digest(definition);
    function error(at: readonly (string | number)[], value: string | number, expected: string,
      kind: string = "reference"): void {
      errors.push(
        motionFinding(
          "motion.program",
          kind,
          [...path, ...at],
          value,
          expected,
          "The program cannot resolve this declaration in its scope.",
          "Provide " + expected + ".",
        ),
      );
    }
    if (active.has(identity)) {
      error([], id, "a nonrecursive call graph", "cycle");
      return null;
    }
    active.add(identity);
    const inputs: Map<string, IAutoMovieMotionParameter> = new Map();
    const slots: Set<string> = new Set();
    const flightSlots = new Map<string, "flightLaunch" | "flightImpact">();
    const children: IMotionProgram[][] = [];
    for (const [i, param] of parameters.entries()) {
      if (!param.name || inputs.has(param.name)) error(["parameters", i, "name"], param.name,
        "a unique parameter", "duplicate");
      inputs.set(param.name, param);
      if (param.type === "seconds" || param.type === "scalar") {
        const min: number = param.minimum ?? -Infinity;
        const max: number = param.maximum ?? Infinity;
        if (
          !(min <= max &&
          (param.default === undefined ||
          (param.default >= min &&
          param.default <= max)))
        )
          error(["parameters", i], param.name, "ordered limits containing the default", "range");
      }
    }
    for (const [i, command] of commands.entries()) {
      const here: (string | number)[] = ["commands", i];
      const callees: IMotionProgram[] = [];
      children.push(callees);
      function slot(name: string, ...suffix: (string | number)[]): void {
        if (!slots.has(name))
          error([...here, ...suffix], name, "an earlier command");
      }
      function parameter(
        name: string,
        type: string,
        label: string,
        clock?: string,
      ): void {
        const param: IAutoMovieMotionParameter | undefined = inputs.get(name);
        if (
          !param ||
          param.type !== type ||
          (clock &&
          (param.type !== "seconds" ||
          param.clock !== clock))
        )
          error([...here, label], name, (clock ? clock + " " : "") + type + " parameter");
      }
      function operand(input: IAutoMovieMotionOperand, label: string): void {
        if (input.type === "slot") slot(input.slot, label, "slot");
      }
      function call(
        child: Context.IData<IAutoMovieMotionCall>,
        suffix: (string | number)[],
      ): void {
        const ref: typeof child.definition = child.definition;
        const parent: IAutoMovieCompilerOwner[] = [
          ...owners,
          { type: "program", id },
          { type: command.type, id: command.id },
        ];
        const target: Context.IData<IAutoMovieMotionDefinition> | null = ref.type === "program"
          ? ref
          : programNode(
              context,
              ref.id,
              ref.scope ?? parent,
              ref.scope === undefined,
            );
        const site: (string | number)[] = [...here, ...suffix];
        if (!target) {
          error([...site, "definition"], ref.id, "a visible program");
          return;
        }
        const seen: Set<string> = new Set();
        for (const [j, arg] of child.bindings.entries()) {
          const dest: IAutoMovieMotionParameter | undefined = target.parameters.find(
            (p) => p.name === arg.target,
          );
          if (!dest || seen.has(arg.target))
            error([...site, "bindings", j], arg.target, "one declared target");
          seen.add(arg.target);
          if (arg.type === "input") {
            const source: IAutoMovieMotionParameter | undefined = inputs.get(
              arg.source,
            );
            if (!source || source.type !== dest?.type ||
              (source.type === "seconds" &&
                dest.type === "seconds" &&
                source.clock !== dest.clock))
              error([...site, "bindings", j], arg.source, "a matching caller parameter");
          } else slot(arg.slot, ...suffix, "bindings", j);
        }
        for (const p of target.parameters)
          if (!seen.has(p.name) && !("default" in p && p.default !== undefined))
            error([...site, "bindings"], p.name, "an argument for the required input");
        if (child.port !== undefined && !target.outputs.includes(child.port))
          error([...site, "port"], child.port, "a published scalar port");
        const nested: IMotionProgram | null = visit(
          target,
          ref.type === "program" ? parent : (ref.scope ?? []),
          [...path, ...site, "definition"],
        );
        if (nested) callees.push(nested);
      }
      switch (command.type) {
        case "agenda":
          break;
        case "read":
          parameter(command.input, "scalar", "input");
          break;
        case "emit":
          parameter(command.instant, "seconds", "instant", "film");
          break;
        case "hold":
        case "curve":
          parameter(command.start, "seconds", "start", "film");
          parameter(command.end, "seconds", "end", "film");
          break;
        case "clock":
          parameter(command.placement, "placement", "placement");
          if (
            command.cuts.length < 2 ||
            new Set(command.cuts).size !== command.cuts.length
          )
            error([...here, "cuts"], command.cuts.length, "at least two distinct cuts");
          for (const cut of command.cuts)
            parameter(cut, "seconds", "cuts", "local");
          break;
        case "compose":
          parameter(command.input, "human", "input");
          break;
        case "receive":
          parameter(command.input, command.kind, "input");
          if (command.kind === "flightImpact")
            flightSlots.set(command.id, command.kind);
          break;
        case "solve": {
          const { law } = command;
          function binding(name: string, kind: string, key: string): void {
            if (inputs.get(name)?.type !== kind)
              error([...here, "law", key], name, "a " + kind + " parameter");
          }
          if (law.type === "flightLaunch") {
            binding(law.launch, "flightLaunch", "launch");
            flightSlots.set(command.id, law.type);
          } else if (law.type === "flightImpact") {
            if (flightSlots.get(law.flight) !== "flightLaunch")
              error([...here, "law", "flight"], law.flight, "an earlier flight launch");
            binding(law.plane, "flightPlane", "plane");
            flightSlots.set(command.id, law.type);
          } else if (law.type === "flightContinuation") {
            if (flightSlots.get(law.impact) !== "flightImpact")
              error([...here, "law", "impact"], law.impact, "an earlier impact or received impact");
            binding(law.bounce, "flightBounce", "bounce");
          }
          break;
        }
        case "capture":
          slot(command.movement, "movement");
          break;
        case "composeFrame":
          slot(command.parent, "parent");
          slot(command.local, "local");
          break;
        case "compute":
          operand(command.left, "left");
          operand(command.right, "right");
          break;
        case "check":
          operand(command.input, "input");
          if (command.minimum > command.maximum)
            error(here, command.minimum, "an ordered check interval", "range");
          break;
        case "call":
          call(command, []);
          break;
        case "repeat":
          operand(command.count, "count");
          call(command.body, ["body"]);
          if (command.carry !== undefined && (!command.body.port ||
              !callees[0]?.parameters.some((p) => p.name === command.carry && p.type === "scalar")))
            error([...here, "carry"], command.carry, "a scalar carry parameter and selected port");
          break;
        case "choice": {
          const { selector, labels, cases } = command;
          if (typeof selector === "string")
            parameter(selector, "selector", "selector");
          else slot(selector.slot, "selector", "slot");
          const required: readonly string[] = typeof selector === "string"
            ? labels
            : selector.type === "positive"
              ? ["positive", "nonpositive"]
              : selector.type === "outcome"
                ? ["accepted", "refused"]
                : ["hit", "miss", "refused"];
          if (!labels.length || labels.length !== required.length || new Set(labels).size !== labels.length ||
              cases.length !== labels.length || required.some((label) =>
                !labels.includes(label) || !cases.some((item) => item.label === label)))
            error([...here, "cases"], cases.length, "one call for each selector label");
          cases.forEach((item, j) => call(item.call, ["cases", j, "call"]));
          break;
        }
      }
      if (!command.id || slots.has(command.id))
        error([...here, "id"], command.id, "a unique command id", "duplicate");
      slots.add(command.id);
    }
    const published: Set<string> = new Set();
    outputs.forEach((output, i) => {
      if (!slots.has(output) || published.has(output))
        error(["outputs", i], output, "a unique command output");
      published.add(output);
    });
    active.delete(identity);
    return { id, parameters, commands, outputs, children };
  }
  const value: IMotionProgram | null = visit(root, scope, []);
  return errors.length || !value
    ? { success: false, value: null, errors }
    : { success: true, value };
}
