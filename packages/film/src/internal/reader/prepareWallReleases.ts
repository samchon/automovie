import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentWall,
  IAutoMovieEnvironmentWallReference,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function wallReferenceMatches(
  a: IAutoMovieEnvironmentWallReference,
  b: IAutoMovieEnvironmentWallReference,
): boolean {
  return (
    (a.from === b.from && a.to === b.to) ||
    (a.from === b.to && a.to === b.from)
  );
}

function wallOutlineOf(
  wall: IAutoMovieEnvironmentWall,
  levelHeight: number,
): readonly IAutoMovieVector2[] {
  if (wall.outline !== undefined && wall.outline.length >= 3) {
    return wall.outline;
  }
  let wallLength: number = 4;
  if (wall.edge !== undefined) {
    const dx: number = wall.edge.to.x - wall.edge.from.x;
    const dz: number = wall.edge.to.z - wall.edge.from.z;
    const dist: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (dist > 0) wallLength = dist;
  }
  return [
    { x: 0, y: 0 },
    { x: wallLength, y: 0 },
    { x: wallLength, y: levelHeight },
    { x: 0, y: levelHeight },
  ];
}

function openingRingOf(
  opening: IAutoMovieEnvironmentOpening,
  wallLength: number,
): readonly IAutoMovieVector2[] {
  const sill: number = opening.sill ?? 0;
  const center: number =
    opening.along === undefined
      ? wallLength * 0.5
      : "at" in opening.along && typeof opening.along.at === "number"
        ? opening.along.at
        : wallLength * 0.5;
  if (opening.outline !== undefined && opening.outline.length >= 3) {
    return opening.outline.map((p) => ({ x: p.x + center, y: p.y + sill }));
  }
  const width: number =
    "width" in opening.fill && typeof opening.fill.width === "number"
      ? opening.fill.width
      : 1;
  const height: number =
    "height" in opening.fill && typeof opening.fill.height === "number"
      ? opening.fill.height
      : 2;
  const halfW: number = width * 0.5;
  return [
    { x: center - halfW, y: sill },
    { x: center + halfW, y: sill },
    { x: center + halfW, y: sill + height },
    { x: center - halfW, y: sill + height },
  ];
}

/**
 * Prepare timed releasable wall pieces (`#8818`) once per shot directly via
 * Geometry's `AutoMovieGeometryEnvironment.evaluateWallRelease`, touching only
 * walls that actually declare `releases` (zero work for sibling walls or shots
 * without releasable wall pieces).
 */
export function prepareWallReleases(
  decl: IAutoMovieEnvironmentDeclaration,
  onWallCompiled?: (wallId: string) => void,
): prepareWallReleases.IHandle | null {
  const declFrame: IAutoMovieRigidTransform = decl.frame ?? IDENTITY_FRAME;
  const results: Map<
    string,
    ReturnType<typeof AutoMovieGeometryEnvironment.evaluateWallRelease>
  > = new Map();
  const faults: string[] = [];

  for (const entry of decl.entries) {
    if (entry.type !== "place") continue;
    const content = entry.content;
    if (content.type !== "building") continue;
    const buildingFrame: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(declFrame)({
        position: entry.place?.offset ?? IDENTITY_FRAME.position,
        rotation: entry.place?.turn ?? IDENTITY_FRAME.rotation,
      });
    for (const level of content.levels) {
      const walls = level.walls;
      if (walls === undefined || walls.length === 0) continue;
      for (let wIdx: number = 0; wIdx < walls.length; ++wIdx) {
        const wall: IAutoMovieEnvironmentWall = walls[wIdx]!;
        if (!wall.releases || wall.releases.length === 0) continue;
        const wallId: string = `${entry.id}/${level.id}/${wall.from}->${wall.to ?? "outdoors"}#${wIdx}`;
        const wallOutline: readonly IAutoMovieVector2[] = wallOutlineOf(
          wall,
          level.height,
        );
        let maxX: number = 0;
        for (const p of wallOutline) if (p.x > maxX) maxX = p.x;
        const wallThickness: number = wall.thickness ?? content.wallThickness;
        const openings = (level.openings ?? [])
          .filter((op): boolean => wallReferenceMatches(op.wall, wall))
          .map((op) => ({
            id: op.id,
            ring: openingRingOf(op, maxX),
          }));
        const evaluated = AutoMovieGeometryEnvironment.evaluateWallRelease({
          wallId,
          wallFrame: buildingFrame,
          wallOutline,
          wallThickness,
          openings,
          releases: wall.releases,
          ...(onWallCompiled === undefined ? {} : { onWallCompiled }),
        });
        for (const f of evaluated.faults) faults.push(f.message);
        results.set(wallId, evaluated);
      }
    }
  }

  if (results.size === 0) return null;

  return {
    walls: results,
    faults,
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
