import type {
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import type { IEnteredHands } from "./IEnteredHands";
import type { IHumanSelection } from "./IHumanSelection";
import { incomingHandSupport } from "./incomingHandSupport";

export function enteredHands(
  state: Pick<IHumanSelection, "props" | "previous" | "start">,
  performer: string,
): IEnteredHands {
  const hands: Record<Side, Set<string>> = {
    left: new Set(),
    right: new Set(),
  };
  const bearing: Set<Side> = new Set();
  for (const { id, held } of state.props)
    if (held?.subject === performer) hands[held.side].add(id);

  let propIds: Set<string> | undefined;
  const hasProp = (prop: string): boolean => {
    if (!propIds) {
      propIds = new Set<string>();
      for (let i = 0; i < state.props.length; ++i)
        propIds.add(state.props[i]!.id);
    }
    return propIds.has(prop);
  };

  // Placement can visit a later dependency first. Replay only changes reached
  // by the retained prefix, in film order, preserving ties in declaration order.
  interface IChange {
    readonly time: number;
    apply(): void;
  }
  const changes: IChange[] = [];
  function release(prop: string): void {
    hands.left.delete(prop);
    hands.right.delete(prop);
  }
  for (const action of state.previous) {
    const { row, parts } = action;
    if (row.entry > state.start) continue;
    if (row.performer === performer)
      incomingHandSupport(action, state.start, bearing);
    function at(name: string, apply: () => void): void {
      const time: number | undefined = instantTime(row.instants, name);
      if (time !== undefined && time <= row.interval.end && time <= state.start)
        changes.push({ time, apply });
    }
    for (const part of parts) {
      if (part.type === "custodyTransfer") {
        const { prop, time, to } = part.props;
        at(time, () => {
          release(prop);
          if (to.type === "hand" && (to.subject ?? row.performer) === performer)
            hands[to.side].add(prop);
        });
      } else if (part.type === "custodyShare") {
        const { holders, prop } = part.props;
        for (const grip of holders) {
          if ((grip.subject ?? row.performer) !== performer) continue;
          if (grip.start !== undefined)
            at(grip.start, () => hands[grip.side].add(prop));
          if (grip.end !== undefined)
            at(grip.end, () => hands[grip.side].delete(prop));
        }
      } else if (row.performer === performer) {
        if (part.type === "gripOn") {
          const { side, target, time, take, release: open } = part.props;
          const prop: string | undefined = target.entity;
          if (open !== undefined || prop === undefined || !hasProp(prop))
            continue;
          at(time, () => {
            if (take !== false || hands.left.has(prop) || hands.right.has(prop))
              hands[side].add(prop);
          });
        } else if (part.type === "custodyPlace") {
          const { prop, time, holdEnd } = part.props;
          at(holdEnd ?? time, () => release(prop));
        } else if (part.type === "custodyLoose") {
          const { prop, time } = part.props;
          at(time, () => release(prop));
        } else if (part.type === "custodyLaunch") {
          const { prop, time, sides, holding, aim } = part.props;
          if (prop === undefined && !holding && aim.type !== "inherit")
            continue;
          at(time, () => {
            for (const side of sides)
              for (const held of hands[side])
                if (prop === undefined || prop === held) release(held);
          });
        } else if (
          part.type === "custodyGive" ||
          part.type === "custodyReceive"
        ) {
          const { prop, outcome, side, time, release: open } = part.props;
          if (
            prop === undefined ||
            (outcome !== undefined &&
            outcome !== "transfer")
          )
            continue;
          if (part.type === "custodyGive")
            at(open ?? "release", () => hands[side].delete(prop));
          else at(time ?? "contact", () => hands[side].add(prop));
        } else if (part.type === "intercept") {
          const { prop, time, receiver } = part.props;
          if (receiver.type === "palms") at(time, () => {
            hands.left.add(prop);
            hands.right.add(prop);
          });
          else if (receiver.type === "grip") {
            const side: Side | undefined = receiver.side;
            if (side) at(time, () => hands[side].add(prop));
          }
        }
      }
    }
  }
  if (changes.length > 1) changes.sort((a, b) => a.time - b.time);
  for (let i = 0; i < changes.length; ++i) changes[i]!.apply();
  return { ...hands, bearing };
}

function instantTime(
  instants: readonly Reader.IAnchor[],
  name: string,
): number | undefined {
  for (let i = 0; i < instants.length; ++i) {
    const item = instants[i]!;
    if (item.name === name) return item.filmSecond;
  }
  return undefined;
}
