import type { IHumanSelection } from "./IHumanSelection";
import { enteredHands } from "./enteredHands";

export function prepareHumanSelection(input: Omit<IHumanSelection, "hands">): IHumanSelection {
  const hands: Map<string, ReturnType<typeof enteredHands>> = new Map();
  return {
    performer: input.performer,
    action: input.action,
    occurrence: input.occurrence,
    start: input.start,
    performers: input.performers,
    get props() { return input.props; },
    draw: input.draw,
    against: input.against,
    beforeHands: input.beforeHands,
    siteBone: input.siteBone,
    get previous() { return input.previous; },
    hands(performer: string): ReturnType<typeof enteredHands> {
      let value: ReturnType<typeof enteredHands> | undefined = hands.get(performer);
      if (!value) {
        if (performer !== input.performer) input.beforeHands?.(performer, input.start);
        value = enteredHands(input, performer);
        hands.set(performer, value);
      }
      return value;
    },
  };
}
