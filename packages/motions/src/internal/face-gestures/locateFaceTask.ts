import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHandToFaceRows,
} from "@automovie/interface";

import { SHEET_SIGHT } from "./SHEET_SIGHT";
import { handToFaceMirrored } from "./handToFaceMirrored";

/**
 * Name the place a task brings one hand to: a region of the performer's own
 * face, or a point before the eyes when the row names none.
 *
 * @param walking Whether the performer reads on the walk.
 */
export function locateFaceTask(
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  region: AutoMovieHumanoidRegion | null,
  side: AutoMovieHumanSide,
  walking: boolean,
): IAutoMovieMotionFrameTarget {
  const eyes: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: { type: "link", link: "leftEye" },
    b: { type: "link", link: "rightEye" },
    axes: "root",
  };
  if (region === null && row.view === "level")
    return {
      type: "proportional",
      of: { type: "place", name: "shoulder", side },
      axes: "heading",
      y: { from: eyes },
      z: { shares: { upperArm: 1, forearm: 1 } },
      facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
    };
  if (region === null) {
    const { distance, down }: { distance: number; down: number } =
      SHEET_SIGHT[walking ? "walking" : "still"];
    return {
      type: "proportional",
      of: {
        type: "proportional",
        of: eyes,
        axes: "heading",
        pitch: row.head + down,
      },
      z: { metres: distance },
      facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
    };
  }
  const site: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: handToFaceMirrored(region, side),
  };
  if (row.level === true)
    return {
      type: "proportional",
      of: site,
      axes: "heading",
      ...(row.outward === undefined ? {} : { z: { metres: row.outward } }),
      facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } },
    };
  if (row.outward === undefined && row.tangent === "up") return site;
  return {
    type: "proportional",
    of: site,
    ...(row.outward === undefined ? {} : { y: { metres: row.outward } }),
    // Across runs from the acting hand's side of the face to the other.
    ...(row.tangent === "across" ? { yaw: side === "right" ? -90 : 90 } : {}),
  };
}
