import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentWall,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

interface IWallOpeningShape {
  readonly id: string;
  readonly at?: number;
  readonly sill?: number;
  readonly width?: number;
  readonly height?: number;
}

type IWallLike = IAutoMovieEnvironmentWall & {
  readonly id?: string;
  readonly length?: number;
  readonly height?: number;
  readonly thickness?: number;
  readonly openings?: readonly IWallOpeningShape[];
};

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
      entry.place !== undefined && "frame" in entry.place && entry.place.frame !== undefined
        ? entry.place.frame
        : IDENTITY_FRAME;
    for (const storey of content.storeys) {
      const walls = storey.walls as readonly IWallLike[] | undefined;
      if (!Array.isArray(walls)) continue;
      for (let wIdx: number = 0; wIdx < walls.length; ++wIdx) {
        const wall: IWallLike = walls[wIdx]!;
        if (!wall.releases || wall.releases.length === 0) continue;
        const wallId: string = wall.id ?? `${entry.id}/wall-${wIdx}`;
        const wallLength: number = wall.length ?? 4;
        const wallHeight: number = wall.height ?? storey.height ?? 3;
        const wallThickness: number = wall.thickness ?? 0.2;
        const wallOutline: readonly IAutoMovieVector2[] = [
          { x: 0, y: 0 },
          { x: wallLength, y: 0 },
          { x: wallLength, y: wallHeight },
          { x: 0, y: wallHeight },
        ];
        const openings = (wall.openings ?? []).map((op: IWallOpeningShape) => {
          const x0: number = op.at ?? 0;
          const y0: number = op.sill ?? 0;
          const x1: number = x0 + (op.width ?? 1);
          const y1: number = y0 + (op.height ?? 2);
          return {
            id: op.id,
            ring: [
              { x: x0, y: y0 },
              { x: x1, y: y0 },
              { x: x1, y: y1 },
              { x: x0, y: y1 },
            ] as readonly IAutoMovieVector2[],
          };
        });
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
