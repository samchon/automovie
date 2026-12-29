import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ISpaceStationResult } from "./ISpaceStationResult";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";

/** Preserve the segment boundaries in names used by the station index. */
export function stationPathKey(path: readonly string[]): string {
  return path.map((name) => name.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
}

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

    const anchorKey = stationPathKey(station.anchor);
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

    let rotation: IAutoMovieQuaternion = anchorFrame.rotation;
    if (station.focus !== undefined) {
      let focusPos: IAutoMovieVector3 | undefined;
      if (Array.isArray(station.focus)) {
        const focusKey = stationPathKey(station.focus);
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
        const raw = station.focus as IAutoMovieVector3;
        if (
          raw &&
          typeof raw.x === "number" &&
          typeof raw.y === "number" &&
          typeof raw.z === "number" &&
          Number.isFinite(raw.x) &&
          Number.isFinite(raw.y) &&
          Number.isFinite(raw.z)
        ) {
          focusPos = raw;
        } else {
          localFaults.push(
            new EnvironmentFault(
              [...stationPath, "focus"],
              `Station "${station.id}" focus coordinates must be finite`,
            ),
          );
        }
      }

      if (focusPos !== undefined) {
        const dx: number = focusPos.x - anchorFrame.position.x;
        const dz: number = focusPos.z - anchorFrame.position.z;
        const horiz: number = hypotBinary64(dx, dz);
        if (horiz > EPS) {
          // Closed-form half-angle quaternion rotating local +Z to (dx, 0, dz)/horiz around +Y (zero trig).
          rotation = yawQuaternionFromXZ(dx / horiz, dz / horiz);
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
      const ox: number = offset?.x ?? 0;
      const oy: number = offset?.y ?? 0;
      const oz: number = offset?.z ?? 0;
      if (
        Number.isFinite(width) &&
        width > 0 &&
        Number.isFinite(depth) &&
        depth > 0 &&
        Number.isFinite(height) &&
        height > 0 &&
        Number.isFinite(ox) &&
        Number.isFinite(oy) &&
        Number.isFinite(oz)
      ) {
        const hx: number = width * 0.5;
        const hy: number = height * 0.5;
        const hz: number = depth * 0.5;
        const toWorld = preparePoint(stationFrame);
        const obbCenter: IAutoMovieVector3 = toWorld({ x: ox, y: oy + hy, z: oz });
        const ax: IAutoMovieVector3 = rotateVector(rotation, { x: 1, y: 0, z: 0 });
        const ay: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
        const az: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 0, z: 1 });
        const extX: number = Math.abs(ax.x) * hx + Math.abs(ay.x) * hy + Math.abs(az.x) * hz;
        const extY: number = Math.abs(ax.y) * hx + Math.abs(ay.y) * hy + Math.abs(az.y) * hz;
        const extZ: number = Math.abs(ax.z) * hx + Math.abs(ay.z) * hy + Math.abs(az.z) * hz;
        clearAreaBounds = {
          min: { x: obbCenter.x - extX, y: obbCenter.y - extY, z: obbCenter.z - extZ },
          max: { x: obbCenter.x + extX, y: obbCenter.y + extY, z: obbCenter.z + extZ },
        };
        if (querySolids !== null) {
          for (const solid of querySolids(clearAreaBounds)) {
            const penetration: number = obbVsAabbOverlapDepth(
              obbCenter,
              ax,
              ay,
              az,
              hx,
              hy,
              hz,
              solid.bounds,
            );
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

/**
 * Exact half-angle quaternion rotating +Z onto `(s, 0, c)` around +Y with zero trig calls
 * and no cancellation near +Z (`c = +1`) or -Z (`c = -1`).
 */
function yawQuaternionFromXZ(s: number, c: number): IAutoMovieQuaternion {
  if (c >= 0) {
    const w: number = Math.sqrt((1 + c) * 0.5);
    return { x: 0, y: s / (2 * w), z: 0, w };
  }
  const absY: number = Math.sqrt((1 - c) * 0.5);
  const y: number = s < 0 ? -absY : absY;
  const w: number = s === 0 ? 0 : s / (2 * y);
  return { x: 0, y, z: 0, w };
}

/**
 * Exact 15-axis SAT penetration depth between an oriented box `(center, u0, u1, u2, hx, hy, hz)`
 * and a world AABB `b`, normalized by axis length so rotated clear areas have zero false
 * empty-corner overlaps.
 */
function obbVsAabbOverlapDepth(
  cA: IAutoMovieVector3,
  u0: IAutoMovieVector3,
  u1: IAutoMovieVector3,
  u2: IAutoMovieVector3,
  hx: number,
  hy: number,
  hz: number,
  b: IAutoMovieWorldBounds,
): number {
  const bx: number = (b.max.x - b.min.x) * 0.5;
  const by: number = (b.max.y - b.min.y) * 0.5;
  const bz: number = (b.max.z - b.min.z) * 0.5;
  if (!(bx > 0 && by > 0 && bz > 0)) return 0;
  const dx: number = (b.min.x + b.max.x) * 0.5 - cA.x;
  const dy: number = (b.min.y + b.max.y) * 0.5 - cA.y;
  const dz: number = (b.min.z + b.max.z) * 0.5 - cA.z;

  let minPen: number = Infinity;

  const testAxis = (lx: number, ly: number, lz: number): boolean => {
    const len: number = hypotBinary64(lx, ly, lz);
    if (len <= EPS) return true;
    const inv: number = 1 / len;
    const nx: number = lx * inv;
    const ny: number = ly * inv;
    const nz: number = lz * inv;
    const dist: number = Math.abs(dx * nx + dy * ny + dz * nz);
    const rA: number =
      hx * Math.abs(u0.x * nx + u0.y * ny + u0.z * nz) +
      hy * Math.abs(u1.x * nx + u1.y * ny + u1.z * nz) +
      hz * Math.abs(u2.x * nx + u2.y * ny + u2.z * nz);
    const rB: number = bx * Math.abs(nx) + by * Math.abs(ny) + bz * Math.abs(nz);
    const pen: number = rA + rB - dist;
    if (pen <= EPS) return false;
    if (pen < minPen) minPen = pen;
    return true;
  };

  // 3 world axes (AABB face normals).
  if (!testAxis(1, 0, 0)) return 0;
  if (!testAxis(0, 1, 0)) return 0;
  if (!testAxis(0, 0, 1)) return 0;
  // 3 OBB local axes.
  if (!testAxis(u0.x, u0.y, u0.z)) return 0;
  if (!testAxis(u1.x, u1.y, u1.z)) return 0;
  if (!testAxis(u2.x, u2.y, u2.z)) return 0;
  // 9 edge cross products u_i x e_j.
  const axes: readonly IAutoMovieVector3[] = [u0, u1, u2];
  for (let i: number = 0; i < 3; ++i) {
    const u = axes[i]!;
    // u x (1,0,0) = (0, u.z, -u.y)
    if (!testAxis(0, u.z, -u.y)) return 0;
    // u x (0,1,0) = (-u.z, 0, u.x)
    if (!testAxis(-u.z, 0, u.x)) return 0;
    // u x (0,0,1) = (u.y, -u.x, 0)
    if (!testAxis(u.y, -u.x, 0)) return 0;
  }

  return minPen < Infinity ? minPen : 0;
}
