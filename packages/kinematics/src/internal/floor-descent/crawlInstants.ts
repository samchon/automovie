import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { crawlGait } from "./crawlGait";

/** The first limb pair leaves at the entry into each cycle. */
export function crawlInstants(
  props: Extract<IHumanAction.Part, { type: "crawl" }>["props"],
  instants: readonly Reader.IAnchor[],
): Reader.IAnchor[] | undefined {
  const start: number | undefined = instants.find((a) => a.name === props.settled)?.filmSecond;
  const end: number | undefined = instants.find((a) => a.name === props.end)?.filmSecond;
  if (start === undefined || end === undefined || !Number.isSafeInteger(props.count) || props.count < 1 ||
      !(end > start)) return undefined;
  const period: number = (end - start) / props.count;
  const { knees, paired } = crawlGait(props);
  const rear: string = knees ? "Knee" : "Foot";
  const groups: readonly (readonly string[])[] = paired ? [["leftHand", "rightHand"], ["left" + rear, "right" + rear]]
    : [["leftHand", "right" + rear], ["rightHand", "left" + rear]];
  const marks: Reader.IAnchor[] = [];
  for (let i: number = 0; i < props.count; ++i) {
    const a: number = start + i * period;
    const b: number = start + (i + 0.5) * period;
    const c: number = i + 1 === props.count ? end : start + (i + 1) * period;
    if (!(a < b && b < c)) return undefined;
    for (const [j, pair] of groups.entries())
      for (const limb of pair) {
        marks.push({ name: limb + "Liftoff" + (i + 1), filmSecond: j ? b : a });
        marks.push({ name: limb + "Touchdown" + (i + 1), filmSecond: j ? c : b });
      }
  }
  return marks;
}
