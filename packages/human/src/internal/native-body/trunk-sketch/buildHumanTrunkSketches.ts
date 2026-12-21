import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanMeasuredArcPair } from "../../conic/measured-section/IHumanMeasuredArcPair";
import { buildHumanMeasuredWall } from "../../conic/measured-section/buildHumanMeasuredWall";
import { resolveHumanPlacementFrame } from "../placement/resolveHumanPlacementFrame";
import type { HumanTrunkSketch } from "./HumanTrunkSketch";

/**
 * Place editable sections on the straight median bind path. A joint
 * translation changes only its own controls. Bending belongs to the
 * subsequent material path and skin rig, after the ports have been cut.
 */
export function buildHumanTrunkSketches(
  sketches: readonly HumanTrunkSketch[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  floor: AutoMovieVector3Tuple,
): ReturnType<typeof buildHumanMeasuredWall> {
  const { axes } = resolveHumanPlacementFrame("pelvis", frames);
  const stations: number[] = [];
  const front: number[] = [];
  const back: number[] = [];
  const contact: number[] = [];
  const reach: number[] = [];
  for (const [bone, height, a, b, [x, z]] of sketches) {
    const frame = resolveHumanPlacementFrame(bone, frames);
    const offset = V.sub(frame.origin, floor);
    if (
      Math.abs(V.dot(offset, axes[2])) > 1e-9 ||
      frame.axes.some((axis, i) => Math.abs(1 - V.dot(axis, axes[i]!)) > 1e-12)
    )
      throw new RangeError("Trunk sketches require aligned median bind frames.");
    const advance = V.dot(offset, axes[0]);
    stations.push(V.dot(offset, axes[1]) + height);
    front.push(advance + a);
    back.push(advance + b);
    contact.push(advance + x);
    reach.push(z);
  }
  function arc(side: 5 | 6): IHumanMeasuredArcPair {
    return {
      median: sketches.map((row) => row[side][0]),
      axial: sketches.map((row) => row[side][1]),
      lateral: sketches.map((row) => row[side][2] ?? row[side][1]),
    };
  }
  return buildHumanMeasuredWall({
    stations, front, back,
    positive: { contact, reach, front: arc(5), back: arc(6) },
    negative: "mirror",
  });
}
