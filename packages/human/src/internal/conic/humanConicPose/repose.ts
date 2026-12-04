import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieHumanConicPose } from "@automovie/interface";

import { halves } from "./halves";
import { path } from "./path";
import { map } from "./map";
import { twist } from "./twist";

export function repose(family: IAutoMovieHumanConicLoft.IFamily, centres: AutoMovieVector3Tuple[], up: AutoMovieVector3Tuple, carried: IAutoMovieHumanConicPose.ReposeCarried, stations: "pose" | "material" = "pose", stiff?: (run: number) => boolean): IAutoMovieHumanConicPose.IReposeResult {
  const posed: number[] = halves(family.centres, family.halves, centres);
  const station: ((station: number) => number) | null = centres.length < 3 || stations === "material"
    ? null
    : map(path(family.centres, family.halves), path(centres, posed));
  const twisted: IAutoMovieHumanConicLoft.IRoll | undefined = centres.length < 3
    ? undefined
    : twist(family, { centres, halves: posed, up }, carried, stiff);
  if (twisted !== undefined && family.roll !== undefined) throw new Error("pose: " + family.name + " rolls its chart and its joints twist");
  function tip(end: IAutoMovieHumanConicLoft.ITip | null): IAutoMovieHumanConicLoft.ITip | null {
    return (end === null || station === null
      ? end
      : { ...end, from: station(end.from), tip: station(end.tip) });
  }
  return {
    station,
    family: {
      ...family,
      centres,
      halves: posed,
      up,
      ...(twisted !== undefined ? { roll: twisted } : family.roll === undefined || station === null ? {} : { roll: { ...family.roll, knots: family.roll.knots.map(station) } }),
      ...(station === null
        ? {}
        : {
            knots: family.knots.map(station),
            ...(family.tips === undefined ? {} : { tips: [tip(family.tips[0]), tip(family.tips[1])] as [IAutoMovieHumanConicLoft.ITip | null, IAutoMovieHumanConicLoft.ITip | null] }),
            ...(family.reliefs === undefined ? {} : { reliefs: family.reliefs.map((relief: NonNullable<IAutoMovieHumanConicLoft.IFamily["reliefs"]>[number]): NonNullable<IAutoMovieHumanConicLoft.IFamily["reliefs"]>[number] => ({ ...relief, stations: { start: station(relief.stations.start), end: station(relief.stations.end) } })) }),
          }),
    },
  };
}
