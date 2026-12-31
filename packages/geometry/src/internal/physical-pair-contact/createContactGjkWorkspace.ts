import { createHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/createHullSegmentWorkspace";
import type { IContactGjkWorkspace } from "./IContactGjkWorkspace";

export function createContactGjkWorkspace(): IContactGjkWorkspace {
  return {
    matrix: new Float64Array(9),
    gjk: createHullSegmentWorkspace(),
    aPoints: new Float64Array(12),
    bPoints: new Float64Array(12),
  };
}
