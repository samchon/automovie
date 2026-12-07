import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkydive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "./FORWARD";
import type { ICanopy as ISkydivePathCanopy } from "./ICanopy";
import type { ICanopyArc as ISkydivePathCanopyArc } from "./ICanopyArc";
import { SINK } from "./SINK";
import { TURN } from "./TURN";
import { prepareArc as skydivePathPrepareArc } from "./prepareArc";

/**
 * Bind the known canopy arcs, keeping the live time inside each arc.
 */
export function prepareCanopy(
  heading: number,
  end: number,
  toggles: readonly IAutoMovieMotionHumanSkydive.IToggle[],
): (t: number) => ISkydivePathCanopy {
  const arcs: ISkydivePathCanopyArc[] = [
    {
      start: 0,
      offset: { x: 0, y: 0, z: 0 },
      heading,
      rate: 0,
      at: skydivePathPrepareArc(FORWARD, heading, 0),
    },
  ];
  // The arc that follows one, from the second it starts at, at a rate.
  function follow(
    before: ISkydivePathCanopyArc,
    start: number,
    rate: number,
  ): ISkydivePathCanopyArc {
    const lasted: number = start - before.start;
    const turn: number = before.heading + before.rate * lasted;
    return {
      start,
      offset: AutoMovieEngineVector3.add(before.offset, before.at(lasted)),
      heading: turn,
      rate,
      at: skydivePathPrepareArc(FORWARD, turn, rate),
    };
  }
  for (const toggle of toggles) {
    if (toggle.time >= end) break;
    arcs.push(
      follow(arcs.at(-1)!, toggle.time, toggle.side === "left" ? TURN : -TURN),
    );
    const release: number = toggle.time + toggle.hold;
    if (release >= end) break;
    arcs.push(follow(arcs.at(-1)!, release, 0));
  }
  const started: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    arcs.length,
    (index: number): number => arcs[index]!.start,
  );
  return (t: number): ISkydivePathCanopy => {
    const i: number = started(t) - 1;
    const arc: ISkydivePathCanopyArc = arcs[Math.max(0, i)]!;
    const intoArc: number = Math.max(0, t - arc.start);
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      arc.offset,
      arc.at(intoArc),
    );
    return {
      offset: { ...offset, y: -SINK * t },
      heading: arc.heading + arc.rate * intoArc,
    };
  };
}
