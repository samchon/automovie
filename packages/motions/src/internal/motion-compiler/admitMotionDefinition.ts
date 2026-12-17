import type {
  IAutoMovieMotionCommand,
  IAutoMovieMotionCurve,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionHold,
  IAutoMovieMotionOperand,
  IAutoMovieMotionParameter,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { IMotionSignature } from "./IMotionSignature";
import { admitMotionTrack } from "./admitMotionTrack";
import { findHumanCompositionIssues } from "./composition/findHumanCompositionIssues";
import { motionProgramError } from "./motionProgramError";

/** Check every local edge and call signature independently of branch activation. */
export function admitMotionDefinition(
  definition: IAutoMovieMotionDefinition,
  path: string,
  errors: IAutoMovieMotionProgramError[],
  signatureOf: (command: IAutoMovieMotionCommand) => IMotionSignature,
  localSource?: object,
): readonly IMotionSignature[] {
  const parameters: Map<string, IAutoMovieMotionParameter["type"]> = new Map();
  const ambiguous: Set<string> = new Set();
  for (const [i, parameter] of definition.parameters.entries()) {
    if (parameters.has(parameter.name)) {
      ambiguous.add(parameter.name);
      errors.push(
        motionProgramError(
          `${path}.parameters[${i}].name`,
          definition.name,
          parameter.name,
          "Another local parameter has this name.",
          "Give each parameter a distinct name.",
        ),
      );
    } else parameters.set(parameter.name, parameter.type);
  }
  const signatures: IMotionSignature[] = [];
  for (const [index, command] of definition.commands.entries()) {
    const prefix: string = `${path}.commands[${index}]`;
    function report(
      field: string,
      value: unknown,
      reason: string,
      fix: string,
    ): void {
      errors.push(
        motionProgramError(
          `${prefix}.${field}`,
          command.source,
          value,
          reason,
          fix,
        ),
      );
    }
    function input(
      name: string,
      type: IAutoMovieMotionParameter["type"],
      field: string,
    ): void {
      if (!ambiguous.has(name) && parameters.get(name) !== type)
        report(field, name, `The local scope has no ${type} parameter with this name.`,
          `Declare a ${type} parameter in ${definition.name} or correct the reference.`);
    }
    function literal(operand: IAutoMovieMotionOperand, field: string): void {
      if (operand.type === "value" && !Number.isFinite(operand.value))
        report(`${field}.value`, operand.value, "The authored scalar is not finite.", "Supply a finite number.");
    }
    const signature: IMotionSignature = signatureOf(command);
    if (signature.result === "invalid") {
      if (command.type === "receive") {
        report(
          "kind",
          command.kind,
          "Unknown movement kind.",
          "Receive a leggedMove or ackermannDrive outcome.",
        );
        signatures.push(signature);
        continue;
      }
      const solve: boolean = command.type === "solve";
      report(
        solve ? "law.type" : "type",
        command.type === "solve" ? command.law.type : command.type,
        "This operation is unknown.",
        "Use a declared operation.",
      );
      signatures.push(signature);
      continue;
    }
    for (const [name, type, field] of signature.inputs)
      input(name, type, field);
    for (const [slot, field] of signature.operands) {
      const expected: string = signature.operandKind ?? "scalar";
      if (
        Number.isInteger(slot) &&
        slot >= 0 &&
        slot < index &&
        signatures[slot]!.result === "invalid"
      )
        continue;
      if (!Number.isInteger(slot) || slot < 0 || slot >= index ||
        (expected === "outcome" ? !signatures[slot]!.outcome
          : expected === "movement" ? signatures[slot]!.result !== "leggedMove" && signatures[slot]!.result !== "ackermannDrive"
          : signatures[slot]!.result !== expected))
        report(field, slot, "The operand has no matching earlier result.",
          `Reference an earlier ${expected} result in this definition.`);
    }
    if (command.type === "clock") {
      if (command.cuts.length < 2)
        report("cuts", command.cuts.length, "The clock has no interval.", "Supply at least two cuts.");
      const names: Set<string> = new Set();
      for (const [i, name] of command.cuts.entries()) {
        if (names.has(name)) report(`cuts[${i}]`, name, "The clock repeats an instant.",
          "Supply distinct source instants in ascending order.");
        names.add(name);
      }
    }
    if (command.type === "capture") {
      for (const key of ["entity", "name", "fromFrame"] as const)
        if (command.channel[key].length === 0)
          report(`channel.${key}`, "", "The captured root needs a name.", "Name its entity, channel and frame.");
      if (command.channel.toFrame !== "world")
        report("channel.toFrame", command.channel.toFrame, "A root is in world metres.", "Use the world frame.");
    }
    if (command.type === "composeFrame") {
      const local: IAutoMovieMotionCommand | undefined = definition.commands[command.local];
      const parent: IAutoMovieMotionCommand | undefined = definition.commands[command.parent];
      const track: IAutoMovieMotionCurve["keys"] | IAutoMovieMotionHold["constant"] | undefined =
        local?.type === "curve"
          ? local.keys
          : local?.type === "hold"
            ? local.constant
            : undefined;
      if (
        !Number.isInteger(command.local) ||
        command.local < 0 ||
        command.local >= index ||
        track?.type !== "transform"
      )
        report("local", command.local, "No earlier local transform exists.", "Reference a transform hold or curve.");
      else if (
        parent?.type === "capture" &&
        command.parent < index &&
        parent.channel.fromFrame !== track.channel.toFrame
      )
        report("local", command.local, "The local transform ends in a different frame.",
          "Match its destination to the captured root's input frame.");
    }
    if (command.type === "choice") {
      if (typeof command.selector !== "string" && command.selector.type !== "positive" &&
        command.selector.type !== "contact" && command.selector.type !== "outcome")
        report("selector.type", command.selector.type, "Unknown result test.", "Select a declared result test.");
      const domain: Set<string> = new Set();
      const covered: Set<string> = new Set();
      const required: readonly string[] | undefined = typeof command.selector === "string"
        ? undefined
        : command.selector.type === "positive"
          ? ["positive", "nonpositive"]
          : command.selector.type === "contact"
            ? ["hit", "miss", "refused"]
            : ["accepted", "refused"];
      if (command.labels.length === 0)
        report("labels", [], "A choice has no alternatives.", "Declare at least one label.");
      for (const [i, label] of command.labels.entries()) {
        if (required !== undefined && !required.includes(label))
          report(`labels[${i}]`, label, "This result cannot select the label.", "Use the selector's declared labels.");
        if (domain.has(label))
          report(`labels[${i}]`, label, "The label repeats.", "Declare each label once.");
        domain.add(label);
      }
      for (const label of required ?? [])
        if (!domain.has(label))
          report("labels", label, "The result can select an undeclared label.", "Include the missing label.");
      for (const [i, arm] of command.cases.entries()) {
        if (!domain.has(arm.label) || covered.has(arm.label))
          report(`cases[${i}].label`, arm.label, "The label is unknown or already covered.",
            "Provide one case per declared label.");
        covered.add(arm.label);
      }
      for (const label of domain)
        if (!covered.has(label))
          report("cases", label, "A declared label has no case.", "Add its call.");
    }
    if (command.type === "curve" || command.type === "hold")
      admitMotionTrack(command, report);
    if (command.type === "compose")
      for (const issue of findHumanCompositionIssues(command.law))
        if (command.law === localSource)
          errors.push(motionProgramError(issue.axis, command.source, issue.value, issue.reason, issue.fix));
        else report(`law.${issue.axis}`, issue.value, issue.reason, issue.fix);
    if (command.type === "compute") {
      literal(command.left, "left");
      literal(command.right, "right");
    } else if (command.type === "check") {
      literal(command.input, "input");
      if (!Number.isFinite(command.minimum))
        report("minimum", command.minimum, "The lower bound is not finite.", "Supply a finite lower bound.");
      if (!Number.isFinite(command.maximum))
        report("maximum", command.maximum, "The upper bound is not finite.", "Supply a finite upper bound.");
      else if (
        Number.isFinite(command.minimum) &&
        command.maximum < command.minimum
      )
        report("maximum", command.maximum, "The bounds are reversed.", "Use an ordered interval.");
    } else if (command.type === "repeat" && command.count.type === "value" &&
      (!Number.isSafeInteger(command.count.value) || command.count.value < 1))
      report("count.value", command.count.value, "The repeat needs a positive count.", "Use a positive safe integer.");
    for (const [i, call] of (signature.children ?? []).entries()) {
      const stem: string = command.type === "call"
        ? "bindings"
        : command.type === "repeat"
          ? "body.bindings"
          : `cases[${i}].call.bindings`;
      if (call.port !== undefined) {
        const output: number | undefined = call.definition.outputs[call.port];
        const selected: (typeof call.definition.commands)[number] | undefined =
          output === undefined ? undefined : call.definition.commands[output];
        if (!Number.isInteger(call.port) || selected === undefined ||
          (signatureOf(selected).result !== "scalar" &&
            signatureOf(selected).result !== "invalid"))
          report(stem.replace(/bindings$/, "port"), call.port,
            "This output is not an available scalar port.", "Select an existing scalar output ordinal.");
      }
      const targets: Map<string, IAutoMovieMotionParameter["type"]> = new Map();
      const repeated: Set<string> = new Set();
      for (const parameter of call.definition.parameters) {
        if (targets.has(parameter.name)) repeated.add(parameter.name);
        targets.set(parameter.name, parameter.type);
      }
      if (command.type === "repeat" && command.carry !== undefined &&
        (call.port === undefined || targets.get(command.carry) !== "scalar"))
        report("carry", command.carry, "A carried loop needs a scalar input and a scalar port.",
          "Select a scalar port and name the parameter to receive it.");
      const bound: Set<string> = new Set();
      for (const [j, pair] of call.bindings.entries()) {
        const type: IAutoMovieMotionParameter["type"] | undefined = targets.get(
          pair.target,
        );
        if (type === undefined || bound.has(pair.target))
          report(`${stem}[${j}].target`, pair.target, "The target is unknown or already bound.",
            "Bind each local parameter once.");
        else if (!repeated.has(pair.target)) {
          if (pair.type === "cut") {
            const producer: IAutoMovieMotionCommand | undefined = definition.commands[pair.slot];
            if (
              !Number.isInteger(pair.slot) ||
              pair.slot < 0 ||
              pair.slot >= index ||
              producer?.type !== "clock"
            )
              report(`${stem}[${j}].slot`, pair.slot, "The argument needs an earlier clock.",
                "Reference an earlier clock in this definition.");
            else if (
              !Number.isInteger(pair.index) ||
              pair.index < 0 ||
              pair.index >= producer.cuts.length
            )
              report(`${stem}[${j}].index`, pair.index, "No such cut belongs to this clock.",
                "Select an existing cut by its ordinal.");
            if (type !== "seconds")
              report(`${stem}[${j}].target`, pair.target, "A projected cut supplies film seconds.",
                "Bind a seconds parameter.");
          } else if (pair.type === "slot") {
            if ((type !== "scalar" &&
              type !== "leggedMove" &&
              type !== "ackermannDrive") || !Number.isInteger(pair.slot) ||
              pair.slot < 0 || pair.slot >= index || signatures[pair.slot]!.result !== type)
              report(`${stem}[${j}].slot`, pair.slot, "The argument cannot supply this parameter.",
                "Bind an earlier scalar or movement result to a matching parameter.");
          } else input(pair.source, type, `${stem}[${j}].source`);
        }
        bound.add(pair.target);
      }
      for (const target of targets.keys())
        if (!bound.has(target) && !repeated.has(target))
          report(stem, target, "A callee parameter has no source.", "Bind this parameter explicitly.");
    }
    signatures.push(signature);
  }
  for (const [index, slot] of definition.outputs.entries())
    if (!Number.isInteger(slot) || slot < 0 || slot >= signatures.length ||
      signatures[slot]!.result === "leggedTiming")
      errors.push(motionProgramError(
        `${path}.outputs[${index}]`, definition.name, slot, "No publishable result exists at this slot.",
        "Request an existing command result. For gait timing request its footfall or movement projection.",
      ));
  return signatures;
}
