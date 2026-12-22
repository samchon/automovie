import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** Upright datum at the end of a complete crawl, including a low exit. */
export function crawlExit(action: IHumanAction): IAutoMovieRigidTransform | undefined {
  const { row, standingEntry } = action;
  if (!standingEntry || row.instants.find((a) => a.name === "end")?.filmSecond !== row.interval.end) return undefined;
  const part: IHumanAction.Part | undefined = action.parts[0];
  if (part?.type === "crawlDown") return standingEntry;
  if (part?.type !== "crawl") return undefined;
  const { props } = part;
  const delta: IAutoMovieVector3 = props.chest === "up" ? props.to : { x: 0, y: 0, z: props.stride * props.count };
  return { position: Rigid.preparePoint(standingEntry)(delta), rotation: standingEntry.rotation };
}
