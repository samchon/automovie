import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionLaw,
  IAutoMovieMotionParameter,
  IAutoMovieMotionSolve,
} from "@automovie/interface";

import type { AutoMovieMotionFactory as Factory } from "../../primitives/compiler/AutoMovieMotionFactory";

/** Resolve references by identity before emitting plain local ordinals. */
export function createMotionScope<P extends Factory.IParameters, Scope extends string>(
  name: Scope,
  inputs: P,
): Factory.IScope<P, Scope> {
  type ISlot = Factory.ISlot<IAutoMovieMotionLaw["type"], Scope>;
  const names: string[] = Object.getOwnPropertyNames(inputs);
  const parameters: IAutoMovieMotionParameter[] = new Array(names.length);
  let count: number = 0;
  // Match Object.entries when an earlier getter hides, reveals or removes a later key.
  for (const key of names)
    if (Object.prototype.propertyIsEnumerable.call(inputs, key))
      parameters[count++] = Object.freeze({ name: key, type: inputs[key]! });
  if (count !== names.length) parameters.length = count;
  Object.freeze(parameters);
  const commands: IAutoMovieMotionSolve[] = [];
  const slots: WeakMap<ISlot, number> = new WeakMap();

  function ordinal(
    slot: ISlot,
    field: string | number,
    source?: string,
  ): number {
    const index: number | undefined = slots.get(slot);
    if (index === undefined) {
      const path: string = typeof field === "number"
        ? `outputs[${field}]`
        : field;
      throw new TypeError(
        `${name}${source === undefined ? "" : ` / ${source}`} / ${path} requires a result from this scope.`,
      );
    }
    return index;
  }

  function solve<L extends Factory.ILaw<P, Scope>>(
    source: string,
    law: L,
  ): Factory.ISlot<L["type"], Scope> {
    let value: IAutoMovieMotionLaw;
    switch (law.type) {
      case "pickUpLift":
        value = { type: "pickUpLift", action: law.action };
        break;
      case "pickUp":
        value = { type: "pickUp", lift: ordinal(law.lift, "law.lift", source) };
        break;
      case "ackermannDrive":
        value =
          { type: "ackermannDrive", vehicle: law.vehicle, course: law.course };
        break;
      case "flightLaunch":
        value = { type: "flightLaunch", launch: law.launch };
        break;
      case "flightImpact":
        value =
          { type: "flightImpact", flight: ordinal(law.flight, "law.flight", source), plane: law.plane };
        break;
      case "flightContinuation":
        value =
          { type: "flightContinuation", impact: ordinal(law.impact, "law.impact", source), bounce: law.bounce };
        break;
      case "leggedTiming":
        value = { type: "leggedTiming", timing: law.timing };
        break;
      case "leggedFootfalls":
        value =
          { type: "leggedFootfalls", timing: ordinal(law.timing, "law.timing", source) };
        break;
      case "leggedMove":
        value =
          { type: "leggedMove", timing: ordinal(law.timing, "law.timing", source), support: law.support };
        break;
      case "animalDraft":
        value =
          { type: "animalDraft", movement: ordinal(law.movement, "law.movement", source), cart: law.cart };
        break;
      case "movement":
        value = { type: "movement", movement: law.movement };
        break;
      default:
        throw new TypeError(`${name} / ${source} / law.type is unknown.`, {
          cause: law satisfies never,
        });
    }
    // Only this scope can issue the nominal reference registered below.
    const slot: Factory.ISlot<L["type"], Scope> =
      Object.freeze({ type: value.type }) as Factory.ISlot<L["type"], Scope>;
    slots.set(slot, commands.length);
    commands.push(
      Object.freeze({ type: "solve", source, law: Object.freeze(value) }),
    );
    return slot;
  }

  function define(...outputs: ISlot[]): IAutoMovieMotionDefinition {
    const selected: number[] = new Array(outputs.length);
    for (let i: number = 0; i < outputs.length; ++i)
      selected[i] = ordinal(outputs[i]!, i);
    return Object.freeze({
      name,
      parameters,
      commands: Object.freeze(commands.slice()),
      outputs: Object.freeze(selected),
    });
  }

  return { solve, define };
}
