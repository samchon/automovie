import type { IHumanSelection } from "./IHumanSelection";
import { enteredHands } from "./enteredHands";

export function prepareHumanSelection(input: Omit<IHumanSelection, "hands">): IHumanSelection {
  const hands: Map<string, ReturnType<typeof enteredHands>> = new Map();
  return {
    ...input,
    hands(performer) {
      let value: ReturnType<typeof enteredHands> | undefined = hands.get(performer);
      if (!value) {
        value = enteredHands(input, performer);
        hands.set(performer, value);
      }
      return value;
    },
  };
}
