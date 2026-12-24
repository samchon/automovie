import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** Upright datum at the end of a complete crawl, including a low exit. */
export function crawlExit(action: IHumanAction): Frame | undefined {
  const { row, standingEntry } = action;
  if (
    !standingEntry ||
    row.instants.find((a) => a.name === "end")?.filmSecond !== row.interval.end
  )
    return;
  const part = action.parts[0];
  if (part?.type === "crawlDown") return standingEntry;
  if (part?.type !== "crawl") return;
  const p = part.props;
  const delta = p.chest === "up" ? p.to : { x: 0, y: 0, z: p.stride * p.count };
  return {
    position: Rigid.preparePoint(standingEntry)(delta),
    rotation: standingEntry.rotation,
  };
}
