import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function outlineToRing(
  outline: IAutoMovieEnvironmentOutline,
): readonly IAutoMovieVector2[] {
  if (outline.type === "rectangle") {
    const x0: number = outline.x;
    const z0: number = outline.z;
    const x1: number = x0 + outline.width;
    const z1: number = z0 + outline.depth;
    return [
      { x: x0, y: z0 },
      { x: x1, y: z0 },
      { x: x1, y: z1 },
      { x: x0, y: z1 },
    ];
  }
  return outline.vertices.map((p): IAutoMovieVector2 => ({ x: p.x, y: p.z }));
}

function ringBounds(
  ring: readonly IAutoMovieVector2[],
  frame: IAutoMovieRigidTransform,
  minY: number,
  maxY: number,
): IAutoMovieWorldBounds {
  const toWorld = AutoMovieGeometryRigidTransform.preparePoint(frame);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let wMinY: number = Infinity;
  let wMaxY: number = -Infinity;
  for (const pt of ring) {
    for (const y of [minY, maxY]) {
      const w = toWorld({ x: pt.x, y, z: pt.y });
      if (w.x < minX) minX = w.x;
      if (w.x > maxX) maxX = w.x;
      if (w.y < wMinY) wMinY = w.y;
      if (w.y > wMaxY) wMaxY = w.y;
      if (w.z < minZ) minZ = w.z;
      if (w.z > maxZ) maxZ = w.z;
    }
  }
  return {
    min: { x: minX, y: wMinY, z: minZ },
    max: { x: maxX, y: wMaxY, z: maxZ },
  };
}

function placeFrameOf(
  entry: Extract<
    IAutoMovieEnvironmentDeclaration["entries"][number],
    { readonly type: "place" }
  >,
  declFrame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const local: IAutoMovieRigidTransform = {
    position: entry.place?.offset ?? IDENTITY_FRAME.position,
    rotation: entry.place?.turn ?? IDENTITY_FRAME.rotation,
  };
  return AutoMovieGeometryRigidTransform.prepareCompose(declFrame)(local);
}

/**
 * Prepare shared Geometry water (`#8829`) and enclosed-air (`#8831`) media
 * queries once per shot from the environment declaration so `prepareShot.read`
 * populates `view.media` (and Render's `applySceneMedia` draws underwater and
 * wall-bounded air media) with zero duplicate wave or ray-region math.
 *
 * Returns `null` with zero work when the environment declares neither water
 * media nor enclosed air regions.
 */
export function prepareEnvironmentMedia(
  decl: IAutoMovieEnvironmentDeclaration,
): prepareEnvironmentMedia.IHandle | null {
  const declFrame: IAutoMovieRigidTransform = decl.frame ?? IDENTITY_FRAME;
  const waters: Parameters<
    typeof AutoMovieGeometryEnvironment.prepareWaterQuery
  >[0]["waters"][number][] = [];
  const regions: Parameters<
    typeof AutoMovieGeometryEnvironment.prepareEnvironmentAir
  >[0]["regions"][number][] = [];

  let declIndex: number = 0;
  for (const entry of decl.entries) {
    if (entry.type !== "place") continue;
    const content = entry.content;
    const frame: IAutoMovieRigidTransform = placeFrameOf(entry, declFrame);
    if (content.type === "terrain" && content.water !== undefined) {
      for (const water of content.water) {
        if (water.medium === undefined && water.waves === undefined) continue;
        const ring: readonly IAutoMovieVector2[] = outlineToRing(water.outline);
        const minY: number =
          water.depth !== undefined ? water.height - water.depth : -1e6;
        const bounds: IAutoMovieWorldBounds = water.unbounded
          ? {
              min: { x: -Infinity, y: minY, z: -Infinity },
              max: { x: Infinity, y: frame.position.y + water.height + 100, z: Infinity },
            }
          : ringBounds(ring, frame, minY, water.height + 100);
        waters.push({
          id: `${entry.id}/water/${water.id}`,
          path: [entry.id, "water", water.id],
          frame,
          levelAnchor: {
            x: frame.position.x,
            y: frame.position.y + water.height,
            z: frame.position.z,
          },
          restLevel: frame.position.y + water.height,
          bedDepth: water.depth ?? null,
          regionSpaceId: water.region ? water.region.join("/") : null,
          unbounded: water.unbounded === true,
          ...(water.unbounded ? {} : { outline: ring }),
          bounds,
          ...(water.waves === undefined ? {} : { waves: water.waves }),
          ...(water.flow === undefined ? {} : { flow: water.flow }),
          ...(water.medium === undefined ? {} : { medium: water.medium }),
        });
      }
    } else if (content.type === "enclosed" && content.air !== undefined) {
      const extrude = content.extrude;
      if (extrude === undefined) continue;
      const regionFrame: IAutoMovieRigidTransform = content.frame ?? frame;
      const ring: readonly IAutoMovieVector2[] = outlineToRing(extrude.outline);
      const base: number = extrude.base ?? 0;
      const height: number = extrude.height;
      const bounds: IAutoMovieWorldBounds = ringBounds(
        ring,
        regionFrame,
        base,
        base + height,
      );
      const faces: IAutoMovieEnvironmentRoomFace[] = [];
      if (!extrude.openTop) {
        faces.push({
          id: `${entry.id}/ceiling`,
          kind: "ceiling",
          outline: ring.map((p) => ({ x: p.x, y: base + height, z: p.y })),
          holes: [],
          openings: [],
          normal: { x: 0, y: -1, z: 0 },
          material: null,
          behind: null,
        });
      }
      regions.push({
        spaceId: entry.id,
        path: [entry.id],
        inside: content.inside ?? null,
        declarationIndex: declIndex++,
        enclosed: !extrude.openTop,
        frame: regionFrame,
        bounds,
        faces,
        openSides: [],
        volumeCubicMeters: 0,
        surfaceSquareMeters: 0,
        planOuter: ring,
        yRange: [base, base + height],
        air: content.air,
      });
    }
  }

  const hasWaterMedia: boolean = waters.some((w) => w.medium !== undefined);
  const hasAirRegions: boolean = regions.length > 0;
  if (!hasWaterMedia && !hasAirRegions) return null;

  const waterQuery =
    waters.length > 0
      ? AutoMovieGeometryEnvironment.prepareWaterQuery({
          waters,
          regions,
        })
      : null;
  const airQuery = hasAirRegions
    ? AutoMovieGeometryEnvironment.prepareEnvironmentAir({ regions })
    : null;

  const faults: string[] = [
    ...(waterQuery?.faults.map((f) => f.message) ?? []),
    ...(airQuery?.faults.map((f) => f.message) ?? []),
  ];

  return {
    waterQuery,
    airQuery,
    faults,
    mediaAt(
      cameraPosition: IAutoMovieVector3,
      second: number,
    ): readonly IAutoMovieMedium[] {
      const media: IAutoMovieMedium[] = [];
      if (waterQuery !== null) {
        const underwater: IAutoMovieMedium | null = waterQuery.mediumAt(
          cameraPosition,
          second,
        );
        if (underwater !== null) media.push(underwater);
      }
      if (airQuery !== null) {
        const airItems = airQuery.mediaFor(cameraPosition);
        for (const item of airItems) {
          media.push(item.medium);
        }
      }
      return media;
    },
    precipitationAt(
      point: IAutoMovieVector3,
    ): IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null {
      return airQuery?.precipitationAt(point) ?? null;
    },
  };
}

export namespace prepareEnvironmentMedia {
  export interface IHandle {
    readonly waterQuery: ReturnType<
      typeof AutoMovieGeometryEnvironment.prepareWaterQuery
    > | null;
    readonly airQuery: ReturnType<
      typeof AutoMovieGeometryEnvironment.prepareEnvironmentAir
    > | null;
    readonly faults: readonly string[];
    readonly mediaAt: (
      cameraPosition: IAutoMovieVector3,
      second: number,
    ) => readonly IAutoMovieMedium[];
    readonly precipitationAt: (
      point: IAutoMovieVector3,
    ) => IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null;
  }
}
