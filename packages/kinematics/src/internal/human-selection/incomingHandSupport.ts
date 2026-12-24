import type { AutoMovieHumanSide as Side } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export function incomingHandSupport(
  { row, parts }: IHumanAction,
  entry: number,
  bearing: Set<Side>,
): void {
  // Match admitHands at a shared boundary. Contacts bear on the incoming
  // limit, whereas a custody change at the boundary has already occurred.
  if (entry <= row.entry || entry > row.interval.end) return;
  function covers(start?: string, end?: string): boolean {
    const from: number | undefined = start === undefined
      ? row.entry
      : instantSecond(row.instants, start);
    const until: number | undefined = end === undefined
      ? row.interval.end
      : instantSecond(row.instants, end);
    return from !== undefined &&
      until !== undefined &&
      from < entry &&
      entry <= until;
  }
  for (let p = 0; p < parts.length; ++p) {
    const part = parts[p]!;
    if (part.type === "gripOn") {
      const { side, time, release, take } = part.props;
      if ((take === false ||
        release !== undefined) && covers(time, release))
        bearing.add(side);
    } else if (part.type === "gripDrive") {
      const { time, effector, holdEnd, release } = part.props;
      if (covers(time, release ?? holdEnd)) bearing.add(effector.side);
    } else if (part.type === "contact") {
      const { kind, part: body, start, end } = part.props;
      if (
        kind !== "strike" &&
        (body === "leftHand" ||
        body === "rightHand") &&
        covers(start, end)
      )
        bearing.add(body === "leftHand" ? "left" : "right");
    } else if (part.type === "support") {
      const { stances, contacts } = part.props;
      if (stances) {
        for (let i = 0; i < stances.length; ++i) {
          const stance = stances[i]!;
          if (!covers(stance.time, stances[i + 1]?.time)) continue;
          for (let c = 0; c < stance.contacts.length; ++c) {
            const { effector } = stance.contacts[c]!;
            if (effector.type === "hand") bearing.add(effector.side);
          }
          break;
        }
      } else {
        for (let c = 0; c < contacts.length; ++c) {
          const { effector, start, end } = contacts[c]!;
          if (effector.type === "hand" && covers(start, end))
            bearing.add(effector.side);
        }
      }
    }
  }
}

function instantSecond(
  instants: IHumanAction["row"]["instants"],
  name: string,
): number | undefined {
  for (let i = 0; i < instants.length; ++i)
    if (instants[i]!.name === name) return instants[i]!.filmSecond;
  return undefined;
}
