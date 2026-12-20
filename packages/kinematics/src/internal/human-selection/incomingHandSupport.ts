import type { AutoMovieHumanSide as Side } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export function incomingHandSupport(
  { row, parts }: IHumanAction,
  entry: number,
  bearing: Set<Side>,
): void {
  // Match admitHands at a shared boundary. Contacts bear on the incoming
  // limit, whereas a custody change at the boundary has already occurred.
  if (!(row.entry < entry && entry <= row.interval.end)) return;
  function covers(start?: string, end?: string): boolean {
    const from: number | undefined = start === undefined ? row.entry :
      row.instants.find((item) => item.name === start)?.filmSecond;
    const until: number | undefined = end === undefined ? row.interval.end :
      row.instants.find((item) => item.name === end)?.filmSecond;
    return from !== undefined && until !== undefined && from < entry && entry <= until;
  }
  for (const part of parts) {
    if (part.type === "gripOn") {
      const { side, time, release, take } = part.props;
      if ((take === false || release !== undefined) && covers(time, release)) bearing.add(side);
    } else if (part.type === "gripDrive") {
      const { time, effector, holdEnd, release } = part.props;
      if (covers(time, release ?? holdEnd)) bearing.add(effector.side);
    } else if (part.type === "contact") {
      const { kind, part: body, start, end } = part.props;
      if (kind !== "strike" && (body === "leftHand" || body === "rightHand") && covers(start, end))
        bearing.add(body === "leftHand" ? "left" : "right");
    } else if (part.type === "support") {
      const { stances, contacts } = part.props;
      if (stances) {
        for (const [i, stance] of stances.entries()) {
          if (!covers(stance.time, stances[i + 1]?.time)) continue;
          for (const { effector } of stance.contacts)
            if (effector.type === "hand") bearing.add(effector.side);
          break;
        }
      } else {
        for (const { effector, start, end } of contacts)
          if (effector.type === "hand" && covers(start, end)) bearing.add(effector.side);
      }
    }
  }
}
