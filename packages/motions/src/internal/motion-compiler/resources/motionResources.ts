import type {
  IAutoMovieMotionCommand,
  IAutoMovieMotionOperand,
} from "@automovie/interface";

import type { IMotionSignature } from "../IMotionSignature";
import { motionSignature } from "../motionSignature";
import type { IMotionAccess } from "./IMotionAccess";
import type { IMotionChannelAccess } from "./IMotionChannelAccess";
import type { IMotionGuard } from "./IMotionGuard";
import type { IMotionInputAccess } from "./IMotionInputAccess";
import type { IMotionProjection } from "./IMotionProjection";
import type { IMotionResources } from "./IMotionResources";
import type { IMotionResultAccess } from "./IMotionResultAccess";
import type { IMotionSlotAccess } from "./IMotionSlotAccess";
import type { MotionEffect } from "./MotionEffect";

/**
 * Project direct accesses without reaching a binding, a clock or a reader.
 * Literals live in the definition. An entered child contributes its own
 * observations at the argument remapping chosen by the caller.
 */
export function motionResources(
  command: IAutoMovieMotionCommand,
  resultKind?: IMotionSignature["result"],
): IMotionResources {
  function input(
    name: string,
    kind: IMotionInputAccess["kind"],
    unit: IMotionProjection["unit"],
    space: IMotionProjection["space"] = "none",
    scope: IMotionProjection["scope"] = "none",
    field?: IMotionInputAccess["field"],
    guard?: IMotionGuard,
  ): IMotionInputAccess {
    return {
      type: "input",
      name,
      kind,
      unit,
      space,
      scope,
      ...(field === undefined ? {} : { field }),
      ...(guard === undefined ? {} : { guard }),
    };
  }
  function slot(
    index: number,
    scope: IMotionProjection["scope"],
    space: IMotionProjection["space"] = "none",
  ): IMotionSlotAccess {
    return {
      type: "slot",
      slot: index,
      unit: scope === "none" ? "scalar" : "record",
      space,
      scope,
    };
  }
  function operands(...values: IAutoMovieMotionOperand[]): IMotionSlotAccess[] {
    const reads: IMotionSlotAccess[] = [];
    for (const value of values)
      if (value.type === "slot") reads.push(slot(value.slot, "none"));
    return reads;
  }
  function result(
    kind: IMotionResultAccess["kind"],
    unit: IMotionProjection["unit"],
    scope: IMotionProjection["scope"] = "none",
    space: IMotionProjection["space"] = "none",
  ): IMotionResultAccess {
    return { type: "result", kind, unit, scope, space };
  }
  function plan(
    reads: readonly IMotionAccess[],
    output: IMotionResultAccess | IMotionChannelAccess,
    order: IMotionResources["order"],
    ...effects: MotionEffect[]
  ): IMotionResources {
    return { reads, writes: [output], effects, order };
  }
  switch (command.type) {
    case "receive":
      return plan(
        [input(command.input, command.kind, "record", "mixed", "trajectory")],
        result("outcome", "record", "trajectory", "mixed"),
        "data",
      );
    case "read":
      return plan(
        [input(command.input, "scalar", "scalar")],
        result("value", "scalar"),
        "data",
      );
    case "compute":
      return plan(
        operands(command.left, command.right),
        result("value", "scalar"),
        "data",
      );
    case "clock": {
      const reads: IMotionInputAccess[] = command.cuts.map(
        (name: string): IMotionInputAccess =>
          input(name, "seconds", "seconds", "none", "instant"),
      );
      reads.push(
        input(command.placement, "placement", "record", "none", "window"),
      );
      return plan(
        reads,
        result("value", "record", "window"),
        "control",
        "validation",
      );
    }
    case "capture": {
      const guard: IMotionGuard = { type: "accepted", slot: command.movement };
      const reads: IMotionAccess[] = [
        slot(command.movement, "trajectory", "mixed"),
      ];
      for (const name of new Set([command.instant, command.start, command.end]))
        reads.push(input(name, "seconds", "seconds", "none", "instant", undefined, guard));
      return plan(
        reads,
        {
          type: "channel",
          channel: command.channel,
          start: command.start,
          end: command.end,
          unit: "rigid-transform",
          space: "channel",
          scope: "window",
        },
        "control",
        "outcome",
      );
    }
    case "composeFrame":
      return plan(
        [
          {
            type: "slot",
            slot: command.parent,
            unit: "rigid-transform",
            space: "channel",
            scope: "window",
          },
          {
            type: "slot",
            slot: command.local,
            unit: "rigid-transform",
            space: "channel",
            scope: "window",
            guard: { type: "accepted", slot: command.parent },
          },
        ],
        result("outcome", "rigid-transform", "window", "world"),
        "control",
        "outcome",
      );
    case "curve":
    case "hold": {
      const { start, end } = command;
      const { channel } = command.type === "curve"
        ? command.keys
        : command.constant;
      let unit: IMotionProjection["unit"];
      switch (channel.type) {
        case "scalar":
          unit = channel.unit;
          break;
        case "joint":
          unit = "degrees";
          break;
        case "position":
          unit = "metres";
          break;
        case "rotation":
          unit = "unit-quaternion";
          break;
        case "transform":
          unit = "rigid-transform";
          break;
      }
      return plan(
        [
          input(start, "seconds", "seconds", "none", "instant"),
          input(end, "seconds", "seconds", "none", "instant"),
        ],
        {
          type: "channel",
          channel,
          start,
          end,
          unit,
          scope: "window",
          space: channel.type === "scalar" ? "none" : "channel",
        },
        "publication",
        "outcome",
      );
    }
    case "check":
      return plan(
        operands(command.input),
        result("value", "scalar"),
        "control",
        "validation",
      );
    case "opaque":
      return plan(
        [input(command.input, "opaque", "scalar")],
        result("value", "scalar"),
        "barrier",
        "live-read",
      );
    case "emit":
      return plan(
        [input(command.instant, "seconds", "seconds", "none", "instant")],
        result("event", "seconds", "instant"),
        "publication",
        "event",
      );
    case "compose":
      // A human context contains lazy observations. Its action clock, part
      // outcomes and publication policy stay together at this boundary.
      return plan(
        [input(command.input, "human", "record", "mixed", "action")],
        result("outcome", "record", "action", "mixed"),
        "barrier",
        "composition",
        "outcome",
      );
    case "call":
      return plan(
        [],
        command.port === undefined
          ? result("outcome", "record")
          : result("value", "scalar"),
        "control",
        "call",
      );
    case "choice": {
      const selector: typeof command.selector = command.selector;
      const read: IMotionAccess = typeof selector === "string"
        ? input(selector, "selector", "label")
        : selector.type === "positive"
          ? slot(selector.slot, "none")
          : selector.type === "contact"
            ? slot(selector.slot, "instant", "world")
            : {
                type: "slot",
                slot: selector.slot,
                unit: "record",
                space: "mixed",
                scope: "none",
              };
      const scalar: boolean = (resultKind ??
        motionSignature(command).result) ===
        "scalar";
      return plan(
        [read],
        scalar ? result("value", "scalar") : result("outcome", "record"),
        "control",
        "choice",
        "call",
      );
    }
    case "repeat":
      return plan(
        operands(command.count),
        command.carry === undefined
          ? result("outcome", "record")
          : result("value", "scalar"),
        "control",
        "validation",
        "iteration",
        "call",
      );
    case "solve": {
      const law: typeof command.law = command.law;
      switch (law.type) {
        case "pickUpLift":
          return plan(
            [
              {
                ...input(law.action, "pickUp", "label", "none", "action", "hand"),
                stage: "prepare",
              },
              {
                ...input(law.action, "pickUp", "label", "none", "action", "dominance"),
                stage: "live",
              },
              {
                ...input(law.action, "pickUp", "metres", "none", "action", "lift"),
                stage: "prepare",
              },
              {
                ...input(law.action, "pickUp", "label", "none", "action", "prop"),
                stage: "prepare",
              },
              {
                ...input(law.action, "pickUp", "record", "none", "instant", "holds"),
                stage: "live",
              },
              {
                ...input(law.action, "pickUp", "seconds", "none", "instant", "offset"),
                stage: "live",
              },
              {
                ...input(law.action, "pickUp", "record", "none", "action", "defaults"),
                stage: "live",
              },
            ],
            result("outcome", "record", "action", "mixed"),
            "barrier",
            "validation",
            "outcome",
          );
        case "pickUp": {
          const guard: IMotionGuard = { type: "accepted", slot: law.lift };
          const request: IMotionSlotAccess = {
            ...slot(law.lift, "action"),
            guard,
          };
          return plan(
            [
              slot(law.lift, "action", "mixed"),
              { ...request, stage: "prepare", field: "handle", unit: "label" },
              { ...request, stage: "prepare", field: "along", unit: "ratio" },
              { ...request, stage: "prepare", field: "use", space: "mixed" },
              { ...request, stage: "live", field: "scene", space: "mixed" },
              { ...request, stage: "live", field: "interrupts" },
            ],
            result("outcome", "record", "action", "mixed"),
            "barrier",
            "composition",
            "outcome",
          );
        }
        case "ackermannDrive":
          // A course can defer slip and surface reads until after validation.
          // Capturing either binding must not force those observations.
          return plan(
            [
              input(
                law.vehicle,
                "ackermannVehicle",
                "record",
                "mixed",
                "trajectory",
              ),
              input(
                law.course,
                "vehicleCourse",
                "record",
                "mixed",
                "trajectory",
              ),
            ],
            result("outcome", "record", "trajectory", "mixed"),
            "barrier",
            "live-read",
            "outcome",
          );
        case "leggedTiming":
          return plan(
            [input(law.timing, "leggedTiming", "record", "mixed", "trajectory")],
            result("value", "record", "trajectory", "mixed"),
            "data",
          );
        case "leggedFootfalls":
          return plan(
            [slot(law.timing, "trajectory", "mixed")],
            result("outcome", "record", "trajectory", "world"),
            "publication",
            "outcome",
          );
        case "leggedMove":
          return plan(
            [
              slot(law.timing, "trajectory", "mixed"),
              input(
                law.support,
                "leggedSupport",
                "record",
                "mixed",
                "trajectory",
              ),
            ],
            result("outcome", "record", "trajectory", "mixed"),
            "publication",
            "outcome",
          );
        case "animalDraft":
          return plan(
            [
              slot(law.movement, "trajectory", "mixed"),
              input(law.cart, "draftCart", "record", "mixed", "trajectory"),
            ],
            result("outcome", "record", "trajectory", "mixed"),
            "publication",
            "outcome",
          );
        case "movement":
          return plan(
            [input(law.movement, "movement", "record", "mixed", "trajectory")],
            result("outcome", "record", "trajectory", "mixed"),
            "publication",
            "outcome",
          );
        case "flightLaunch":
          return plan(
            [
              input(
                law.launch,
                "flightLaunch",
                "metres",
                "world",
                "flight",
                "origin",
              ),
              input(
                law.launch,
                "flightLaunch",
                "metres-per-second",
                "world",
                "flight",
                "velocity",
              ),
              input(
                law.launch,
                "flightLaunch",
                "metres-per-second-squared",
                "world",
                "flight",
                "gravity",
              ),
              input(
                law.launch,
                "flightLaunch",
                "metres",
                "none",
                "flight",
                "radius",
              ),
              input(
                law.launch,
                "flightLaunch",
                "seconds",
                "none",
                "flight",
                "scope",
              ),
            ],
            result("outcome", "record", "flight", "world"),
            "publication",
            "outcome",
          );
        case "flightImpact": {
          const guard: IMotionGuard = { type: "accepted", slot: law.flight };
          return plan(
            [
              slot(law.flight, "flight", "world"),
              input(
                law.plane,
                "flightPlane",
                "label",
                "none",
                "flight",
                "id",
                guard,
              ),
              input(
                law.plane,
                "flightPlane",
                "metres",
                "world",
                "flight",
                "point",
                guard,
              ),
              input(
                law.plane,
                "flightPlane",
                "direction",
                "world",
                "flight",
                "normal",
                guard,
              ),
              input(
                law.plane,
                "flightPlane",
                "metres-per-second",
                "world",
                "flight",
                "velocity",
                guard,
              ),
            ],
            result("outcome", "record", "instant", "world"),
            "publication",
            "outcome",
          );
        }
        case "flightContinuation": {
          const guard: IMotionGuard = { type: "impact", slot: law.impact };
          return plan(
            [
              slot(law.impact, "instant", "world"),
              input(
                law.bounce,
                "flightBounce",
                "ratio",
                "surface",
                "instant",
                "restitution",
                guard,
              ),
              input(
                law.bounce,
                "flightBounce",
                "ratio",
                "surface",
                "instant",
                "friction",
                guard,
              ),
              input(
                law.bounce,
                "flightBounce",
                "ratio",
                "none",
                "instant",
                "gyration",
                guard,
              ),
            ],
            result("outcome", "record", "flight", "world"),
            "control",
            "outcome",
          );
        }
      }
    }
  }
}
