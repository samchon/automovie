import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import type { IHumanMasterLodGrid } from "./IHumanMasterLodGrid";
import { humanMasterLodPortBounds } from "./humanMasterLodPortBounds";

/**
 * Transport the trunk budgets through the same material map as its leaf.
 *
 * Port centres already belong to the placed chart. Keep the mapped span
 * around each centre and cover both sides with one interval. Core takes
 * the strictest chord and step limits wherever different budgets overlap.
 */
export function resolveHumanMasterLodGrid(
  spec: Readonly<Record<string, IHumanMasterLodGrid>>,
  trunk: string,
  station: (name: string, mm: number) => number,
  root: IAutoMovieConstructionNode,
): Map<string, IAutoMovieConstructionRealization.IFaceGrid> {
  const grid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> =
    new Map(Object.entries(spec));
  const face: IHumanMasterLodGrid | undefined = spec[trunk];
  if (!face?.windows?.length) return grid;
  const loops: Map<string, IAutoMovieConstructionPortLoop> = new Map();
  for (
    let node: IAutoMovieConstructionNode = root;
    "host" in node;
    node = node.host
  )
    if (node.type === "port" && node.hostFace === trunk)
      loops.set(node.partFace, node.loop);
  const windows: IAutoMovieConstructionRealization.IFaceGridWindow[] = [];
  for (const { ports, start, end, ...budget } of face.windows) {
    let low: number = station(trunk, start * 1000) / 1000;
    let high: number = station(trunk, end * 1000) / 1000;
    if (!(Number.isFinite(low) && Number.isFinite(high) && low < high))
      throw new Error(`Invalid ${trunk} station interval [${low}, ${high}]`);
    if (ports !== undefined) {
      const half: number = (high - low) / 2;
      low = Infinity;
      high = -Infinity;
      for (const name of ports) {
        const loop: IAutoMovieConstructionPortLoop | undefined = loops.get(
          name,
        );
        if (loop === undefined || !Number.isFinite(loop.centre.station))
          throw new Error(`Missing finite ${trunk} port station for ${name}`);
        const [from, to]: [number, number] = humanMasterLodPortBounds(loop);
        low = Math.min(low, loop.centre.station - half, from);
        high = Math.max(high, loop.centre.station + half, to);
      }
      if (!(Number.isFinite(low) && Number.isFinite(high) && low < high))
        throw new Error(`Invalid ${trunk} port interval [${low}, ${high}]`);
    }
    windows.push({ ...budget, start: low, end: high });
  }
  grid.set(trunk, { ...face, windows });
  return grid;
}
