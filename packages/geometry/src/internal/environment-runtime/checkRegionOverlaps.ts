import type { IAutoMoviePlanarRegion, IAutoMovieVector2, IAutoMovieWorldBounds } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { collisionIndex } from "./collisionIndex";
import { isUprightFrame } from "./isUprightFrame";
import { prepareRegionOverlap } from "./prepareRegionOverlap";
import { prepareRegionParents } from "./prepareRegionParents";

/**
 * Detect undeclared overlaps between compiled regions using a spatial BVH
 * (`collisionIndex`) so compared faces grow with neighbours rather than all pairs.
 *
 * Regions linked by an `inside` ancestor relationship are permitted to nest.
 * Every other overlapping pair emits one fault stating both regions and the
 * exact shared volume in cubic metres.
 */
export function checkRegionOverlaps(
  regions: readonly IEnvironmentRegionRecord[],
  onFaceCompare?: () => void,
): {
  readonly faults: readonly EnvironmentFault[];
  readonly overlaps: readonly {
    readonly first: string;
    readonly second: string;
    readonly sharedVolumeCubicMeters: number;
  }[];
  readonly faceComparisons: number;
} {
  const { faults, isAncestor } = prepareRegionParents(regions);
  const overlaps: {
    readonly first: string;
    readonly second: string;
    readonly sharedVolumeCubicMeters: number;
  }[] = [];
  let faceComparisons: number = 0;

  if (regions.length < 2) {
    return { faults, overlaps, faceComparisons };
  }

  const indexByRecord = new Map<IEnvironmentRegionRecord, number>();
  for (let i = 0; i < regions.length; ++i) indexByRecord.set(regions[i]!, i);

  const query = collisionIndex(regions);
  const fromFaces = prepareRegionOverlap();

  for (const a of regions) {
    const candidates: readonly IEnvironmentRegionRecord[] = query(a.bounds);
    for (const b of candidates) {
      if (a === b) continue;
      const idxA: number = indexByRecord.get(a)!;
      const idxB: number = indexByRecord.get(b)!;
      const first: IEnvironmentRegionRecord =
        a.declarationIndex < b.declarationIndex ||
        (a.declarationIndex === b.declarationIndex && idxA < idxB)
          ? a
          : b;
      const second: IEnvironmentRegionRecord = first === a ? b : a;
      if (idxA >= idxB) continue;
      if (isAncestor(first, second) || isAncestor(second, first)) continue;
      if (!positiveOverlap(first.bounds, second.bounds)) continue;
      const sharedVolume = computeSharedVolume(first, second, fromFaces, () => {
        ++faceComparisons;
        onFaceCompare?.();
      });
      if (sharedVolume === null) {
        faults.push(new EnvironmentFault(["entries", ...second.path],
          `Cannot measure shared volume of ${first.spaceId} and ${second.spaceId} from their boundaries`));
        continue;
      }
      if (sharedVolume <= 0) continue;

      overlaps.push({
        first: first.spaceId,
        second: second.spaceId,
        sharedVolumeCubicMeters: sharedVolume,
      });
      faults.push(
        new EnvironmentFault(
          ["entries", ...second.path],
          `Region ${second.spaceId} overlaps ${first.spaceId} by ${sharedVolume} m³ without an inside declaration`,
        ),
      );
    }
  }

  return { faults, overlaps, faceComparisons };
}

function positiveOverlap(a: IAutoMovieWorldBounds, b: IAutoMovieWorldBounds): boolean {
  return a.min.x < b.max.x && b.min.x < a.max.x &&
    a.min.y < b.max.y && b.min.y < a.max.y &&
    a.min.z < b.max.z && b.min.z < a.max.z;
}

/** Intersect the two base faces in the first prism's frame, including their holes. */
function computeSharedVolume(
  a: IEnvironmentRegionRecord,
  b: IEnvironmentRegionRecord,
  fromFaces: ReturnType<typeof prepareRegionOverlap>,
  compare: () => void,
): number | null {
  if (!a.planOuter || !a.yRange || !b.planOuter || !b.yRange) return fromFaces(a, b, compare);
  const relative = prepareRelative(a.frame)(b.frame);
  if (!isUprightFrame(relative)) return fromFaces(a, b, compare);
  const low = Math.max(a.yRange[0], relative.position.y + b.yRange[0]);
  const high = Math.min(a.yRange[1], relative.position.y + b.yRange[1]);
  if (low >= high) return 0;
  const move = preparePoint(relative);
  const project = (p: IAutoMovieVector2): IAutoMovieVector2 => {
    const q = move({ x: p.x, y: 0, z: p.y });
    return { x: q.x, y: q.z };
  };
  const first: IAutoMoviePlanarRegion = { outer: a.planOuter, holes: a.planHoles };
  const second: IAutoMoviePlanarRegion = {
    outer: b.planOuter.map(project),
    holes: b.planHoles?.map((h) => h.map(project)),
  };
  compare();
  const intersection = combinePlanarRegions([first], [second], "intersection");
  if (!intersection.success || !intersection.value) return null;
  let area: number = 0;
  for (const piece of intersection.value) {
    area += Math.abs(measurePlanarArea(piece.outer));
    for (const hole of piece.holes ?? []) area -= Math.abs(measurePlanarArea(hole));
  }
  return area * (high - low);
}
