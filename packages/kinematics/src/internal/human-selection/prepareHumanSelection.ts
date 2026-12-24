import type { IHumanSelection } from "./IHumanSelection";
import { enteredHands } from "./enteredHands";
import { enteredStance } from "./enteredStance";

export function prepareHumanSelection(
  input: Omit<IHumanSelection, "hands" | "stance">,
): IHumanSelection {
  const hands: Map<string, ReturnType<typeof enteredHands>> = new Map();
  const stances = new Map<string, ReturnType<typeof enteredStance>>();
  function footing(performer: string): ReturnType<typeof enteredStance> {
    const cached = stances.get(performer);
    if (cached) return cached;
    if (performer !== input.performer)
      input.beforeHands?.(performer, input.start);
    const value = enteredStance(input, performer);
    stances.set(performer, value);
    return value;
  }
  return {
    performer: input.performer,
    action: input.action,
    occurrence: input.occurrence,
    start: input.start,
    performers: input.performers,
    get props() {
      return input.props;
    },
    draw: input.draw,
    against: input.against,
    beforeHands: input.beforeHands,
    siteBone: input.siteBone,
    spawn: input.spawn,
    entry: input.entry,
    body: input.body,
    station: input.station,
    get previous() {
      return input.previous;
    },
    hands(performer: string): ReturnType<typeof enteredHands> {
      let value: ReturnType<typeof enteredHands> | undefined = hands.get(
        performer,
      );
      if (!value) {
        if (performer !== input.performer)
          input.beforeHands?.(performer, input.start);
        value = enteredHands(input, performer);
        hands.set(performer, value);
      }
      return value;
    },
    stance: (performer) => footing(performer).lead,
    oneFooted: (performer) => footing(performer).oneFooted,
  };
}
