import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorPosture } from "./IFloorPosture";
import type { IFloorSpan } from "./IFloorSpan";
import type { IFloorStage } from "./IFloorStage";
import type { IFloorWindow } from "./IFloorWindow";

/** State when and where each part bears. A stated place counts for the whole time that the part bears. */
export function floorWindows(props: {
  rig: IRig;
  stages: readonly IFloorStage[];
  postures: readonly IFloorPosture[];
  spans: readonly IFloorSpan[];
  roots: readonly IAutoMovieVector3[];
  floor: number;
}): IFloorWindow[] {
  const { rig, stages, postures, spans, roots, floor } = props;
  function find(i: number, { part, site }: IFloorBearing): IFloorBearing | undefined {
    return stages[i]?.bearings.find((item: IFloorBearing): boolean => item.part === part && item.site === site);
  }
  /** The same bearing at the next stage, unless it lands there anew. */
  function kept(i: number, bearing: IFloorBearing): IFloorBearing | undefined {
    const next: IFloorBearing | undefined = find(i + 1, bearing);
    return next?.fresh ? undefined : next;
  }
  const windows: IFloorWindow[] = [];
  for (const [i, stage] of stages.entries()) for (const bearing of stage.bearings) {
    if (i > 0 && !bearing.fresh && find(i - 1, bearing)) continue;
    let last: number = i;
    let at: IAutoMovieVector3 | undefined = bearing.at;
    for (let next: IFloorBearing | undefined = kept(i, bearing); next; next = kept(last, bearing)) {
      ++last;
      at ??= next.at;
    }
    const span: IFloorSpan | undefined = spans[last];
    function passes(k: number): boolean {
      return !!spans[k]?.through.some((item: IFloorBearing): boolean => item.part === bearing.part && item.site === bearing.site);
    }
    const end: number = stages[passes(last) ? last + 1 : last]!.second;
    // The toe of a foot that stood on its sole bears from where the heel lifts.
    const first: number = !bearing.fresh && passes(i - 1) ? i - 1 : i;
    const posture: IFloorPosture = postures[first]!;
    const posed: IAutoMovieVector3 = V.add(roots[first]!, Q.rotateVector(posture.rotation, rigSite(rig, posture.bones, bearing.site)!.position));
    const place: IAutoMovieVector3 = at ?? (bearing.ahead ? V.add(posed, bearing.ahead) : posed);
    windows.push({ bearing, stage: first, start: stages[first]!.second, end,
      kept: span?.turning ? stages[last]!.second : end, place: { ...place, y: floor } });
  }
  return windows;
}
