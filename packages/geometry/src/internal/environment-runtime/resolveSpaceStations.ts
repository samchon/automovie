import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ISpaceStationResult } from "./ISpaceStationResult";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const YAW_AXIS = prepareAxisAngle(UP);
const EPS: number = 1e-12;

/**
 * Resolve declared space stations (`approach`, `use`, `leave` sites and clear-area checks)
 * from resolved space anchors and solids in one frame evaluation per station (#8809).
 *
 * Facing is derived from `station.focus` (anchor path or local 3D point) without naming
 * any action, pose, or time. Clear-area solid overlaps are reported with overlap depth
 * and solid id without moving any placement.
 */
export function resolveSpaceStations(props: {
  readonly stations: readonly IAutoMoviePartSpace.IStation[];
  readonly anchors: ReadonlyMap<string, IAutoMovieRigidTransform>;
  readonly solids?: readonly {
    readonly id: string;
    readonly bounds: IAutoMovieWorldBounds;
  }[];
  readonly basePath?: readonly (string | number)[];
  readonly onStationResolved?: (stationId: string) => void;
}): {
  readonly stations: readonly ISpaceStationResult[];
  readonly anchors: readonly IAutoMovieEnvironmentAnchor[];
  readonly faults: readonly EnvironmentFault[];
} {
  const basePath: readonly (string | number)[] = props.basePath ?? ["stations"];
  const results: ISpaceStationResult[] = [];
  const publishedAnchors: IAutoMovieEnvironmentAnchor[] = [];
  const allFaults: EnvironmentFault[] = [];
  const seenIds = new Set<string>();

  const solidList = props.solids ?? [];
  const querySolids = solidList.length > 0 ? collisionIndex(solidList) : null;

  for (const station of props.stations) {
    const stationPath: readonly (string | number)[] = [...basePath, station.id];
    if (!station.id || seenIds.has(station.id)) {
      allFaults.push(
        new EnvironmentFault(
          stationPath,
          `Missing or duplicate station id "${station.id}"`,
        ),
      );
      continue;
    }
    seenIds.add(station.id);

    const anchorKey: string = station.anchor.join("/");
    const anchorFrame: IAutoMovieRigidTransform | undefined =
      props.anchors.get(anchorKey);
    if (!anchorFrame) {
      allFaults.push(
        new EnvironmentFault(
          [...stationPath, "anchor"],
          `Station "${station.id}" references missing anchor "${anchorKey}"`,
        ),
      );
      continue;
    }

    // Exactly one station frame evaluation per station (O(1) at N and 2N).
    props.onStationResolved?.(station.id);
    const localFaults: EnvironmentFault[] = [];

    let rotation = anchorFrame.rotation;
    if (station.focus !== undefined) {
      let focusPos: IAutoMovieVector3 | undefined;
      if (Array.isArray(station.focus)) {
        const focusKey: string = station.focus.join("/");
        const target = props.anchors.get(focusKey);
        if (target) {
          focusPos = target.position;
        } else {
          localFaults.push(
            new EnvironmentFault(
              [...stationPath, "focus"],
              `Station "${station.id}" references missing focus anchor "${focusKey}"`,
            ),
          );
        }
      } else {
        focusPos = station.focus as IAutoMovieVector3;
      }

      if (focusPos !== undefined) {
        const dx: number = focusPos.x - anchorFrame.position.x;
        const dz: number = focusPos.z - anchorFrame.position.z;
        const horiz: number = hypotBinary64(dx, dz);
        if (horiz > EPS) {
          // Local +Z faces the focus; +X is right-handed perpendicular to +Y and +Z.
          const yawDeg: number = (atan2Binary64(dx, dz) * 180) / Math.PI;
          rotation = YAW_AXIS(yawDeg);
        }
      }
    }

    const stationFrame: IAutoMovieRigidTransform = {
      position: anchorFrame.position,
      rotation,
    };
    const compose = prepareCompose(stationFrame);
    const approach: IAutoMovieRigidTransform = compose(
      environmentFrame(station.approach ?? { x: 0, y: 0, z: 0 }),
    );
    const use: IAutoMovieRigidTransform = compose(
      environmentFrame(station.use ?? { x: 0, y: 0, z: 0 }),
    );
    const leave: IAutoMovieRigidTransform = compose(
      environmentFrame(station.leave ?? { x: 0, y: 0, z: 0 }),
    );

    publishedAnchors.push(
      { path: [station.id, "approach"], frame: approach },
      { path: [station.id, "use"], frame: use },
      { path: [station.id, "leave"], frame: leave },
    );

    let clearAreaBounds: IAutoMovieWorldBounds | null = null;
    const overlaps: ISpaceStationResult.IOverlap[] = [];
    if (station.clearArea !== undefined) {
      const { width, depth, height, offset } = station.clearArea;
      if (width > 0 && depth > 0 && height > 0) {
        const ox: number = offset?.x ?? 0;
        const oy: number = offset?.y ?? 0;
        const oz: number = offset?.z ?? 0;
        const hx: number = width * 0.5;
        const hz: number = depth * 0.5;
        const toWorld = preparePoint(stationFrame);
        const corners: IAutoMovieVector3[] = [
          toWorld({ x: ox - hx, y: oy, z: oz - hz }),
          toWorld({ x: ox + hx, y: oy, z: oz - hz }),
          toWorld({ x: ox + hx, y: oy, z: oz + hz }),
          toWorld({ x: ox - hx, y: oy, z: oz + hz }),
          toWorld({ x: ox - hx, y: oy + height, z: oz - hz }),
          toWorld({ x: ox + hx, y: oy + height, z: oz - hz }),
          toWorld({ x: ox + hx, y: oy + height, z: oz + hz }),
          toWorld({ x: ox - hx, y: oy + height, z: oz + hz }),
        ];
        clearAreaBounds = boundsOfPoints(corners);
        if (querySolids !== null) {
          for (const solid of querySolids(clearAreaBounds)) {
            const penetration: number = boxOverlapDepth(clearAreaBounds, solid.bounds);
            if (penetration > EPS) {
              overlaps.push({ solidId: solid.id, depth: penetration });
              localFaults.push(
                new EnvironmentFault(
                  [...stationPath, "clearArea"],
                  `Station "${station.id}" clear area overlaps solid "${solid.id}" by ${Number(penetration.toFixed(6))} m`,
                  undefined,
                  undefined,
                  penetration,
                ),
              );
            }
          }
        }
      } else {
        localFaults.push(
          new EnvironmentFault(
            [...stationPath, "clearArea"],
            `Station "${station.id}" clear area dimensions must be positive`,
          ),
        );
      }
    }

    allFaults.push(...localFaults);
    results.push({
      id: station.id,
      frame: stationFrame,
      sites: { approach, use, leave },
      clearAreaBounds,
      overlaps,
      faults: localFaults,
    });
  }

  return { stations: results, anchors: publishedAnchors, faults: allFaults };
}

function boundsOfPoints(points: readonly IAutoMovieVector3[]): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

function boxOverlapDepth(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): number {
  const ox: number = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const oy: number = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const oz: number = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  if (ox > 0 && oy > 0 && oz > 0) {
    return Math.min(ox, oy, oz);
  }
  return 0;
}
