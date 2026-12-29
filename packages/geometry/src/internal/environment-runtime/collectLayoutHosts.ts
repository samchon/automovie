import type {
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentOutline,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IHostMatter } from "./IHostMatter";
import { collectRegionHosts } from "./collectRegionHosts";

const SLAB_TURN_UP = prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);

/**
 * Collect real solid `IHostMatter` descriptors across a laid-out environment
 * (building walls, mass slabs, enclosed region faces and terrain parcels) so
 * ID-only `IAutoMovieEnvironmentHostOpening.hostId` references resolve against
 * actual compiled geometry (#8828).
 */
export function collectLayoutHosts(
  state: IEnvironmentState,
  entries: ReadonlyMap<string, IAutoMovieEnvironmentEntry>,
  frames: IPathTree<string, IAutoMovieRigidTransform>,
): IHostMatter[] {
  const hosts: IHostMatter[] = [];
  const seen = new Set<string>();

  const pushUnique = (host: IHostMatter): void => {
    if (seen.has(host.id)) return;
    seen.add(host.id);
    hosts.push(host);
  };

  // 1. Building wall boundaries from compiled layers.
  for (const layer of state.layers) {
    const ownerPrefix: string = layer.id.includes("/")
      ? layer.id.slice(layer.id.indexOf("/") + 1)
      : layer.id;
    for (const boundary of layer.boundaries) {
      if (!boundary.face) continue;
      const base: IHostMatter = {
        id: `${ownerPrefix}/${boundary.id}`,
        type: "wall",
        frame: {
          position: boundary.face.origin,
          rotation: boundary.face.rotation,
        },
        thickness: boundary.face.thickness,
        outline: boundary.face.outline,
      };
      pushUnique(base);
      pushUnique({ ...base, id: boundary.id });
    }
  }

  // 2. Mass slabs/decks and terrain hillsides from placed entries.
  for (const [entryId, entry] of entries) {
    if (entry.type !== "place") continue;
    const frame: IAutoMovieRigidTransform | undefined = pathValue(frames, [entryId]);
    if (!frame) continue;

    if (entry.content.type === "mass") {
      const outline: IAutoMovieVector2[] = outlineToXY(entry.content.outline);
      if (outline.length >= 3 && entry.content.height > 0) {
        const slabFrame: IAutoMovieRigidTransform = prepareCompose(frame)({
          position: { x: 0, y: entry.content.height * 0.5, z: 0 },
          rotation: SLAB_TURN_UP,
        });
        pushUnique({
          id: entryId,
          type: "slab",
          frame: slabFrame,
          thickness: entry.content.height,
          outline,
        });
      }
    } else if (entry.content.type === "terrain") {
      const w: number = entry.content.width;
      const d: number = entry.content.depth;
      if (w > 0 && d > 0) {
        const terrainFrame: IAutoMovieRigidTransform = prepareCompose(frame)({
          position: { x: 0, y: 0, z: 0 },
          rotation: SLAB_TURN_UP,
        });
        pushUnique({
          id: entryId,
          type: "hillside",
          frame: terrainFrame,
          thickness: 1,
          outline: [
            { x: 0, y: 0 },
            { x: w, y: 0 },
            { x: w, y: d },
            { x: 0, y: d },
          ],
        });
      }
    }
  }

  // 3. Enclosed region faces (floor, ceiling, walls).
  for (const region of state.regions ?? []) {
    for (const host of collectRegionHosts(region)) {
      pushUnique(host);
    }
  }

  return hosts;
}

function outlineToXY(outline: IAutoMovieEnvironmentOutline): IAutoMovieVector2[] {
  if (outline.type === "rectangle") {
    return [
      { x: outline.x, y: outline.z },
      { x: outline.x + outline.width, y: outline.z },
      { x: outline.x + outline.width, y: outline.z + outline.depth },
      { x: outline.x, y: outline.z + outline.depth },
    ];
  }
  return outline.vertices.map((p) => ({ x: p.x, y: p.z }));
}
