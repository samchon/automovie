import type {
  IAutoMovieMotionCase,
  IAutoMovieMotionCommand,
  IAutoMovieMotionOperand,
} from "@automovie/interface";

import type { IMotionSignature } from "./IMotionSignature";
import { motionChildren } from "./motionChildren";

/** Derive the ordered operands and mandatory roots without inspecting a live value. */
export function motionSignature(
  command: IAutoMovieMotionCommand,
): IMotionSignature {
  function slots(
    ...values: readonly [IAutoMovieMotionOperand, string][]
  ): [number, string][] {
    const result: [number, string][] = [];
    for (const [value, path] of values)
      if (value.type === "slot") result.push([value.slot, path]);
    return result;
  }
  switch (command.type) {
    case "clock":
      return {
        operands: [], effect: false, result: "clock",
        inputs: [
          ...command.cuts.map((
            name: string,
            i: number,
          ): readonly [string, "seconds", string, "prepare"] =>
            [name, "seconds", `cuts[${i}]`, "prepare"]),
          [command.placement, "placement", "placement", "prepare"],
        ],
      };
    case "capture":
      return {
        operands: [[command.movement, "movement"]],
        operandKind: "movement",
        inputs: [
          [command.instant, "seconds", "instant", "segment"],
          [command.start, "seconds", "start", "segment"],
          [command.end, "seconds", "end", "segment"],
        ],
        effect: false,
        result: "capture",
        outcome: true,
      };
    case "composeFrame":
      // The local track is a guarded demand. Only the held parent is unconditional.
      return {
        operands: [[command.parent, "parent"]],
        operandKind: "capture",
        inputs: [],
        effect: false,
        result: "output",
        outcome: true,
      };
    case "curve":
    case "hold":
      return {
        operands: [],
        inputs: [
          [command.start, "seconds", "start", "segment"],
          [command.end, "seconds", "end", "segment"],
        ],
        effect: false,
        result: "output",
      };
    case "receive":
      if (command.kind !== "leggedMove" && command.kind !== "ackermannDrive")
        return { operands: [], inputs: [], effect: false, result: "invalid" };
      return {
        operands: [],
        inputs: [[command.input, command.kind, "input", "live"]],
        effect: false,
        result: command.kind,
        outcome: true,
      };
    case "read":
      return {
        operands: [],
        inputs: [[command.input, "scalar", "input", "prepare"]],
        effect: false,
        result: "scalar",
      };
    case "compute":
      return {
        operands: slots(
          [command.left, "left.slot"],
          [command.right, "right.slot"],
        ),
        inputs: [],
        effect: false,
        result: "scalar",
      };
    case "opaque":
      return {
        operands: [],
        inputs: [[command.input, "opaque", "input", "live"]],
        effect: true,
        result: "scalar",
      };
    case "check":
      return {
        operands: slots([command.input, "input.slot"]),
        inputs: [],
        effect: true,
        result: "scalar",
      };
    case "emit":
      return {
        operands: [],
        inputs: [[command.instant, "seconds", "instant", "segment"]],
        effect: true,
        result: "output",
      };
    case "compose":
      return {
        operands: [],
        inputs: [[command.input, "human", "input", "live"]],
        effect: true,
        result: "output",
        outcome: true,
      };
    case "call":
      return {
        children: motionChildren(command),
        operands: [],
        inputs: [],
        effect: false,
        result: command.port === undefined ? "output" : "scalar",
      };
    case "choice": {
      const result: "scalar" | "output" = command.cases.every(
        (arm: IAutoMovieMotionCase): boolean => arm.call.port !== undefined,
      )
        ? "scalar"
        : "output";
      if (typeof command.selector === "string")
        return { children: motionChildren(command), operands: [],
          inputs: [[command.selector, "selector", "selector", "segment"]], effect: true, result };
      return {
        children: motionChildren(command),
        operands: [[command.selector.slot, "selector.slot"]],
        operandKind: command.selector.type === "positive"
          ? "scalar"
          : command.selector.type === "contact"
            ? "flightImpact"
            : "outcome",
        inputs: [],
        effect: false,
        result,
      };
    }
    case "repeat":
      return {
        children: motionChildren(command),
        operands: slots([command.count, "count.slot"]),
        inputs: [],
        effect: command.count.type === "slot",
        result: command.carry === undefined ? "output" : "scalar",
      };
    case "solve": {
      const law: typeof command.law = command.law;
      switch (law.type) {
        case "pickUpLift":
          return {
            operands: [],
            inputs: [[law.action, "pickUp", "law.action", "live"]],
            effect: false,
            result: "pickUpLift",
            outcome: true,
          };
        case "pickUp":
          return {
            operands: [[law.lift, "law.lift"]],
            operandKind: "pickUpLift",
            inputs: [],
            effect: false,
            result: "output",
            outcome: true,
          };
        case "ackermannDrive":
          return {
            outcome: true,
            operands: [],
            inputs: [
              [law.vehicle, "ackermannVehicle", "law.vehicle", "prepare"],
              [law.course, "vehicleCourse", "law.course", "live"],
            ],
            effect: false,
            result: "ackermannDrive",
          };
        case "leggedTiming":
          return {
            operands: [],
            inputs: [[law.timing, "leggedTiming", "law.timing", "prepare"]],
            effect: false,
            result: "leggedTiming",
          };
        case "leggedFootfalls":
          return {
            operands: [[law.timing, "law.timing"]],
            operandKind: "leggedTiming",
            inputs: [],
            effect: false,
            result: "output",
            outcome: true,
          };
        case "leggedMove":
          return {
            operands: [[law.timing, "law.timing"]],
            operandKind: "leggedTiming",
            inputs: [[law.support, "leggedSupport", "law.support", "live"]],
            effect: false,
            result: "leggedMove",
            outcome: true,
          };
        case "animalDraft":
          return {
            operands: [[law.movement, "law.movement"]],
            operandKind: "leggedMove",
            inputs: [[law.cart, "draftCart", "law.cart", "prepare"]],
            effect: false,
            result: "output",
            outcome: true,
          };
        case "movement":
          return {
            operands: [],
            inputs: [[law.movement, "movement", "law.movement", "prepare"]],
            effect: false,
            result: "output",
            outcome: true,
          };
        case "flightLaunch":
          return {
            operands: [],
            inputs: [[law.launch, "flightLaunch", "law.launch", "prepare"]],
            effect: false,
            result: "flightLaunch",
            outcome: true,
          };
        case "flightImpact":
          return {
            operands: [[law.flight, "law.flight"]],
            operandKind: "flightLaunch",
            inputs: [[law.plane, "flightPlane", "law.plane", "segment"]],
            effect: false,
            result: "flightImpact",
            outcome: true,
          };
        case "flightContinuation":
          return {
            operands: [[law.impact, "law.impact"]],
            operandKind: "flightImpact",
            inputs: [[law.bounce, "flightBounce", "law.bounce", "segment"]],
            effect: false,
            result: "output",
            outcome: true,
          };
      }
    }
  }
  return { operands: [], inputs: [], effect: false, result: "invalid" };
}
