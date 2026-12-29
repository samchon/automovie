import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentWall,
  IAutoMovieEnvironmentWallReference,
  IAutoMovieVector2,
} from "@automovie/interface";

import { traverseEnvironmentEntries } from "./traverseEnvironmentEntries";

function wallReferenceMatches(
  a: IAutoMovieEnvironmentWallReference,
  b: IAutoMovieEnvironmentWallReference,
): boolean {
  const sameSides: boolean =
    (a.from === b.from && a.to === b.to) ||
    (a.from === b.to && a.to === b.from);
  if (!sameSides) return false;
  if (a.edge === undefined || b.edge === undefined) return true;
  if (typeof a.edge === "string" || typeof b.edge === "string") {
    return a.edge === b.edge;
  }
  return (
    (a.edge.from.x === b.edge.from.x &&
      a.edge.from.z === b.edge.from.z &&
      a.edge.to.x === b.edge.to.x &&
      a.edge.to.z === b.edge.to.z) ||
    (a.edge.from.x === b.edge.to.x &&
      a.edge.from.z === b.edge.to.z &&
      a.edge.to.x === b.edge.from.x &&
      a.edge.to.z === b.edge.from.z)
  );
}

function edgeLengthOf(
  edge: IAutoMovieEnvironmentLevel.IEdge | IAutoMovieEnvironmentWallReference.IEdge,
  scale: number,
): number {
  const ax: number = edge.from.x * scale;
  const az: number = edge.from.z * scale;
  const bx: number = edge.to.x * scale;
  const bz: number = edge.to.z * scale;
  const chord: number = AutoMovieGeometryMath.hypot(bx - ax, bz - az);
  if (!("type" in edge) || edge.type !== "arc") return chord;
  const mx: number = edge.through.x * scale;
  const mz: number = edge.through.z * scale;
  const d1: number = AutoMovieGeometryMath.hypot(mx - ax, mz - az);
  const d2: number = AutoMovieGeometryMath.hypot(bx - mx, bz - mz);
  const cross: number = (mx - ax) * (bz - az) - (mz - az) * (bx - ax);
  if (Math.abs(cross) <= 1e-12 || d1 <= 0 || d2 <= 0 || chord <= 0) {
    return d1 + d2;
  }
  const radius: number = (d1 * d2 * chord) / (2 * Math.abs(cross));
  const dot: number = (ax - mx) * (bx - mx) + (az - mz) * (bz - mz);
  const inscribed: number = AutoMovieGeometryMath.acos(
    Math.max(-1, Math.min(1, dot / (d1 * d2))),
  );
  const central: number = 2 * (Math.PI - inscribed);
  return radius * central;
}

function wallOutlineOf(
  wall: IAutoMovieEnvironmentWall,
  level: IAutoMovieEnvironmentLevel,
  scale: number = 1,
): readonly IAutoMovieVector2[] {
  if (wall.outline !== undefined && wall.outline.length >= 3) {
    return scale === 1
      ? wall.outline
      : wall.outline.map((p) => ({ x: p.x * scale, y: p.y * scale }));
  }
  let wallLength: number = 4 * scale;
  if (wall.edge !== undefined) {
    const resolvedEdge =
      typeof wall.edge === "string"
        ? level.edges !== undefined && Object.hasOwn(level.edges, wall.edge)
          ? level.edges[wall.edge]
          : undefined
        : wall.edge;
    if (resolvedEdge !== undefined) {
      const dist: number = edgeLengthOf(resolvedEdge, scale);
      if (dist > 0) wallLength = dist;
    }
  }
  const scaledHeight: number = level.height * scale;
  return [
    { x: 0, y: 0 },
    { x: wallLength, y: 0 },
    { x: wallLength, y: scaledHeight },
    { x: 0, y: scaledHeight },
  ];
}

function openingRingOf(
  opening: IAutoMovieEnvironmentOpening,
  wallLength: number,
  scale: number = 1,
): readonly IAutoMovieVector2[] {
  const sill: number = (opening.sill ?? 0) * scale;
  const center: number =
    opening.along === undefined
      ? wallLength * 0.5
      : "at" in opening.along && typeof opening.along.at === "number"
        ? opening.along.at * scale
        : wallLength * 0.5;
  if (opening.outline !== undefined && opening.outline.length >= 3) {
    return opening.outline.map((p) => ({
      x: p.x * scale + center,
      y: p.y * scale + sill,
    }));
  }
  const width: number =
    ("width" in opening.fill && typeof opening.fill.width === "number"
      ? opening.fill.width
      : 1) * scale;
  const height: number =
    ("height" in opening.fill && typeof opening.fill.height === "number"
      ? opening.fill.height
      : 2) * scale;
  const halfW: number = width * 0.5;
  return [
    { x: center - halfW, y: sill },
    { x: center + halfW, y: sill },
    { x: center + halfW, y: sill + height },
    { x: center - halfW, y: sill + height },
  ];
}

/**
 * Prepare timed releasable wall pieces (`#8818`, `#8925`) once per shot across
 * both root entries and nested `decl.space` buildings directly via Geometry's
 * `AutoMovieGeometryEnvironment.evaluateWallRelease`, touching only walls that
 * actually declare `releases` (zero work for sibling walls or shots without
 * releasable wall pieces).
 */
export function prepareWallReleases(
  decl: IAutoMovieEnvironmentDeclaration,
  onWallCompiled?: (wallId: string) => void,
): prepareWallReleases.IHandle | null {
  const results: Map<
    string,
    ReturnType<typeof AutoMovieGeometryEnvironment.evaluateWallRelease>
  > = new Map();
  const wallByReleasePath: Map<
    string,
    { readonly wallId: string; readonly releaseId: string }
  > = new Map();
  const faults: string[] = [];

  traverseEnvironmentEntries(decl, ({ entry, path, worldFrame: buildingFrame, scale }) => {
    const content = entry.content;
    if (content.type !== "building") return;
    const buildingPath: string = path.join("/");
    for (const level of content.levels) {
      // Surface located faults for unsupported floor/roof release requests (#8925).
      const rawLevel = level as unknown as {
        readonly floor?: { readonly releases?: readonly unknown[] };
        readonly ceiling?: { readonly releases?: readonly unknown[] };
      };
      if (rawLevel.floor?.releases?.length) {
        faults.push(
          `${buildingPath}/${level.id}/floor: Releasable pieces are unsupported on floor slabs.`,
        );
      }
      if (rawLevel.ceiling?.releases?.length) {
        faults.push(
          `${buildingPath}/${level.id}/ceiling: Releasable pieces are unsupported on ceiling slabs.`,
        );
      }
      const walls = level.walls;
      if (walls === undefined || walls.length === 0) continue;
      for (let wIdx: number = 0; wIdx < walls.length; ++wIdx) {
        const wall: IAutoMovieEnvironmentWall = walls[wIdx]!;
        if (!wall.releases || wall.releases.length === 0) continue;
        const wallId: string = `${buildingPath}/${level.id}/${wall.from}->${wall.to ?? "outdoors"}#${wIdx}`;
        const wallOutline: readonly IAutoMovieVector2[] = wallOutlineOf(
          wall,
          level,
          scale,
        );
        let maxX: number = 0;
        for (const p of wallOutline) if (p.x > maxX) maxX = p.x;
        const wallThickness: number =
          (wall.thickness ?? content.wallThickness) * scale;
        const openings = (level.openings ?? [])
          .filter((op): boolean => wallReferenceMatches(op.wall, wall))
          .map((op) => ({
            id: op.id,
            ring: openingRingOf(op, maxX, scale),
          }));
        const scaledReleases =
          scale === 1
            ? wall.releases
            : wall.releases.map((rel) => ({
                ...rel,
                outline: rel.outline.map((p) => ({
                  x: p.x * scale,
                  y: p.y * scale,
                })),
              }));
        const evaluated = AutoMovieGeometryEnvironment.evaluateWallRelease({
          wallId,
          wallFrame: buildingFrame,
          wallOutline,
          wallThickness,
          openings,
          releases: scaledReleases,
          ...(onWallCompiled === undefined ? {} : { onWallCompiled }),
        });
        for (const f of evaluated.faults) faults.push(f.message);
        results.set(wallId, evaluated);
        for (const rel of wall.releases) {
          const releaseKey: string = JSON.stringify([
            ...path,
            level.id,
            rel.id,
          ]);
          if (!wallByReleasePath.has(releaseKey)) {
            wallByReleasePath.set(releaseKey, { wallId, releaseId: rel.id });
          }
          const directKey: string = JSON.stringify([...path, rel.id]);
          if (!wallByReleasePath.has(directKey)) {
            wallByReleasePath.set(directKey, { wallId, releaseId: rel.id });
          }
        }
      }
    }
    for (const roof of content.roofs ?? []) {
      const rawRoof = roof as unknown as {
        readonly id?: string;
        readonly releases?: readonly unknown[];
      };
      if (rawRoof.releases?.length) {
        faults.push(
          `${buildingPath}/roofs/${rawRoof.id ?? "roof"}: Releasable pieces are unsupported on roofs.`,
        );
      }
    }
  });

  if (results.size === 0 && faults.length === 0) return null;

  return {
    walls: results,
    faults,
    resolveRelease(
      placementPath: readonly string[],
    ): { readonly wallId: string; readonly releaseId: string } | null {
      return wallByReleasePath.get(JSON.stringify(placementPath)) ?? null;
    },
    atInstant(
      wallId: string,
      second: number,
      replacements: ReadonlyMap<
        string,
        {
          readonly from: number;
          readonly bodyShape: IAutoMovieEnvironmentCollisionShape;
        }
      >,
    ) {
      return results.get(wallId)?.atInstant(second, replacements) ?? null;
    },
  };
}

export namespace prepareWallReleases {
  export interface IHandle {
    readonly walls: ReadonlyMap<
      string,
      ReturnType<typeof AutoMovieGeometryEnvironment.evaluateWallRelease>
    >;
    readonly faults: readonly string[];
    readonly resolveRelease: (
      placementPath: readonly string[],
    ) => { readonly wallId: string; readonly releaseId: string } | null;
    readonly atInstant: (
      wallId: string,
      second: number,
      replacements: ReadonlyMap<
        string,
        {
          readonly from: number;
          readonly bodyShape: IAutoMovieEnvironmentCollisionShape;
        }
      >,
    ) => ReturnType<
      ReturnType<
        typeof AutoMovieGeometryEnvironment.evaluateWallRelease
      >["atInstant"]
    > | null;
  }
}
