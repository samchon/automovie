import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingScalar,
  IAutoMovieStagingStatement,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";

import { traverseEnvironmentEntries } from "../reader/traverseEnvironmentEntries";

const DEFAULT_WATER_GRAVITY: number = 9.80665;

/** Keep only the yaw turn of a terrain frame, matching Geometry's `uprightFrame` and Compiler's `surfaceYaw` (#8930). */
function uprightTerrainFrame(
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const { y, w } = frame.rotation;
  const len: number = AutoMovieGeometryMath.hypot(y, w);
  return {
    position: frame.position,
    rotation:
      len > 0 ? { x: 0, y: y / len, z: 0, w: w / len } : { x: 0, y: 0, z: 0, w: 1 },
  };
}

function planarBoundsXZ(
  ring: readonly IAutoMovieVector2[],
  frame: IAutoMovieRigidTransform,
): {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
} {
  const toWorld = AutoMovieGeometryRigidTransform.preparePoint(frame);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const pt of ring) {
    const w = toWorld({ x: pt.x, y: 0, z: pt.y });
    if (w.x < minX) minX = w.x;
    if (w.x > maxX) maxX = w.x;
    if (w.z < minZ) minZ = w.z;
    if (w.z > maxZ) maxZ = w.z;
  }
  return { minX, maxX, minZ, maxZ };
}

function matchWaterPath(
  waterPath: readonly [string, ...string[]],
  refPath: readonly [string, ...string[]],
): "exact" | "short" | "none" {
  if (waterPath[waterPath.length - 1] !== refPath[refPath.length - 1]) {
    return "none";
  }
  if (
    waterPath.length === refPath.length &&
    refPath.every((part, i): boolean => part === waterPath[i])
  ) {
    return "exact";
  }
  if (
    refPath.length === 1 ||
    (waterPath.length === refPath.length + 1 &&
      waterPath[waterPath.length - 2] === "water" &&
      refPath.every(
        (part, i): boolean => i === refPath.length - 1 || part === waterPath[i],
      ))
  ) {
    return "short";
  }
  return "none";
}

function compileLevelScalar(
  scalar: IAutoMovieStagingScalar,
): ((second: number) => number) | null {
  if (typeof scalar === "number") {
    return scalar > -Infinity && scalar < Infinity ? () => scalar : null;
  }
  if ("keys" in scalar && Array.isArray(scalar.keys) && scalar.keys.length > 0) {
    const points: { readonly t: number; readonly v: number }[] = [];
    for (const key of scalar.keys) {
      if (typeof key.value !== "number") return null;
      if (key.at.type === "second") {
        points.push({ t: key.at.seconds, v: key.value });
      } else if (key.at.type === "start") {
        points.push({ t: 0, v: key.value });
      } else {
        return null;
      }
    }
    if (points.length === 0) return null;
    points.sort((a, b) => a.t - b.t);
    if (points.length === 1) {
      const only = points[0]!.v;
      return () => only;
    }
    return (second: number): number => {
      if (second <= points[0]!.t) return points[0]!.v;
      const last = points[points.length - 1]!;
      if (second >= last.t) return last.v;
      for (let i: number = 1; i < points.length; ++i) {
        const a = points[i - 1]!;
        const b = points[i]!;
        if (second <= b.t) {
          const span: number = b.t - a.t;
          if (span <= 0) return b.v;
          const u: number = (second - a.t) / span;
          return a.v + (b.v - a.v) * u;
        }
      }
      return last.v;
    };
  }
  return null;
}

interface IStagedWaterOverride {
  readonly path: readonly [string, ...string[]];
  readonly shiftAt: (second: number) => number;
}

function collectStagingWaterOverrides(
  staging: Pick<IAutoMovieStaging, "statements" | "gravity">,
  environmentId: string,
): {
  readonly gravity: number;
  readonly overrides: readonly IStagedWaterOverride[];
} {
  const g = staging.gravity;
  const gMag: number =
    g !== undefined
      ? AutoMovieGeometryMath.hypot(g.x, g.y, g.z)
      : DEFAULT_WATER_GRAVITY;
  const gravity: number =
    gMag > 0 && gMag < Infinity ? gMag : DEFAULT_WATER_GRAVITY;
  const overrides: IStagedWaterOverride[] = [];
  const visit = (list: readonly IAutoMovieStagingStatement[]): void => {
    for (const stmt of list) {
      if (stmt.type === "influence") {
        if (
          stmt.law.type === "fluid" &&
          stmt.law.water !== undefined &&
          stmt.law.water.level !== undefined
        ) {
          const ref = stmt.law.water;
          if (ref.environment === undefined || ref.environment === environmentId) {
            const shiftAt = compileLevelScalar(ref.level!);
            if (shiftAt !== null) {
              overrides.push({ path: ref.path, shiftAt });
            }
          }
        }
      } else if (stmt.type === "group") {
        visit(stmt.statements);
      } else if (stmt.type === "choice") {
        for (const group of stmt.groups) visit(group.statements);
      } else if (stmt.type === "cycle") {
        for (const member of stmt.members) {
          if (member.before) visit(member.before);
          visit(member.statements);
          if (member.after) visit(member.after);
        }
      }
    }
  };
  visit(staging.statements);
  return { gravity, overrides };
}

interface IPreparedMediaWater {
  readonly id: string;
  readonly path: readonly [string, ...string[]];
  readonly medium: IAutoMovieMedium;
  readonly restLevel: number;
  readonly bedDepth: number | null;
  readonly unbounded: boolean;
  readonly regionSpaceKey: string | null;
  readonly boundsXZ: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  } | null;
  readonly ring: readonly IAutoMovieVector2[];
  readonly holes?: readonly (readonly IAutoMovieVector2[])[];
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly levelShift: ((second: number) => number) | null;
  readonly waveHeightAt: ((localX: number, localZ: number, second: number) => number) | null;
}

function outlineToRings(
  outline: IAutoMovieEnvironmentOutline,
  scale: number = 1,
): {
  readonly outer: readonly IAutoMovieVector2[];
  readonly holes?: readonly (readonly IAutoMovieVector2[])[];
} {
  if (outline.type === "rectangle") {
    const x0: number = outline.x * scale;
    const z0: number = outline.z * scale;
    const x1: number = (outline.x + outline.width) * scale;
    const z1: number = (outline.z + outline.depth) * scale;
    return {
      outer: [
        { x: x0, y: z0 },
        { x: x1, y: z0 },
        { x: x1, y: z1 },
        { x: x0, y: z1 },
      ],
    };
  }
  const outer: readonly IAutoMovieVector2[] = outline.vertices.map(
    (p): IAutoMovieVector2 => ({ x: p.x * scale, y: p.z * scale }),
  );
  const holes = outline.holes?.map((loop) =>
    loop.map((p): IAutoMovieVector2 => ({ x: p.x * scale, y: p.z * scale })),
  );
  return holes !== undefined && holes.length > 0 ? { outer, holes } : { outer };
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

function sweepRingAndRange(
  sweep: IAutoMovieEnvironmentEnclosed.ISweep,
  scale: number,
): {
  readonly ring: readonly IAutoMovieVector2[];
  readonly minY: number;
  readonly maxY: number;
} | null {
  if (sweep.path.length === 0 || sweep.section.length === 0) return null;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let secMinX: number = Infinity;
  let secMaxX: number = -Infinity;
  let secMinY: number = Infinity;
  let secMaxY: number = -Infinity;
  for (const s of sweep.section) {
    if (s.x < secMinX) secMinX = s.x;
    if (s.x > secMaxX) secMaxX = s.x;
    if (s.y < secMinY) secMinY = s.y;
    if (s.y > secMaxY) secMaxY = s.y;
  }
  const padXZ: number = Math.max(Math.abs(secMinX), Math.abs(secMaxX)) * scale;
  for (const p of sweep.path) {
    const px: number = p.x * scale;
    const py: number = p.y * scale;
    const pz: number = p.z * scale;
    if (px - padXZ < minX) minX = px - padXZ;
    if (px + padXZ > maxX) maxX = px + padXZ;
    if (py + secMinY * scale < minY) minY = py + secMinY * scale;
    if (py + secMaxY * scale > maxY) maxY = py + secMaxY * scale;
    if (pz - padXZ < minZ) minZ = pz - padXZ;
    if (pz + padXZ > maxZ) maxZ = pz + padXZ;
  }
  if (maxX <= minX || maxY <= minY || maxZ <= minZ) return null;
  return {
    ring: [
      { x: minX, y: minZ },
      { x: maxX, y: minZ },
      { x: maxX, y: maxZ },
      { x: minX, y: maxZ },
    ],
    minY,
    maxY,
  };
}

/**
 * Prepare shared Geometry water (`#8829`) and enclosed-air (`#8831`) media
 * queries once per shot from the environment declaration (including nested
 * `decl.space` layouts, turned frames, choice-filtered entries, sweeps, cover,
 * and portals, `#8924`) so `prepareShot.read` populates `view.media` with zero
 * duplicate wave or ray-region math.
 *
 * Returns `null` with zero work when the environment declares neither water
 * media nor enclosed air regions.
 */
export function prepareEnvironmentMedia(
  decl: IAutoMovieEnvironmentDeclaration,
  options?: prepareEnvironmentMedia.IOptions,
): prepareEnvironmentMedia.IHandle | null {
  const resolveAnchor = options?.resolveAnchor;
  const gravityMag: number =
    options?.gravity !== undefined &&
    options.gravity > 0 &&
    options.gravity < Infinity
      ? options.gravity
      : DEFAULT_WATER_GRAVITY;
  const placementFrameByPathKey: Map<string, IAutoMovieRigidTransform> | undefined =
    options?.placements !== undefined && options.placements.length > 0
      ? new Map()
      : undefined;
  if (placementFrameByPathKey !== undefined && options?.placements !== undefined) {
    for (const p of options.placements) {
      const key: string = JSON.stringify(p.path);
      if (!placementFrameByPathKey.has(key)) {
        placementFrameByPathKey.set(key, p.frame);
      }
    }
  }
  const waters: Parameters<
    typeof AutoMovieGeometryEnvironment.prepareWaterQuery
  >[0]["waters"][number][] = [];
  const mediaWaters: IPreparedMediaWater[] = [];
  const regions: Parameters<
    typeof AutoMovieGeometryEnvironment.prepareEnvironmentAir
  >[0]["regions"][number][] = [];
  const portals: NonNullable<
    Parameters<typeof AutoMovieGeometryEnvironment.prepareEnvironmentAir>[0]["portals"]
  >[number][] = [];
  const extraFaults: string[] = [];

  let declIndex: number = 0;
  traverseEnvironmentEntries(decl, ({ entry, pathPrefix, path, worldFrame: frame, scale }) => {
    const content = entry.content;
    const pathKey: string = JSON.stringify(path);
    const entryIdPath: string = path.join("/");
    if (content.type === "terrain" && content.water !== undefined) {
      const registeredFrame: IAutoMovieRigidTransform | undefined =
        placementFrameByPathKey?.get(pathKey);
      const terrainFrame: IAutoMovieRigidTransform = uprightTerrainFrame(
        registeredFrame ?? frame,
      );
      const toWorld = AutoMovieGeometryRigidTransform.preparePoint(terrainFrame);
      const toLocal = AutoMovieGeometryRigidTransform.prepareLocalPoint(terrainFrame);
      const seenWaterIds = new Set<string>();
      for (const water of content.water) {
        if (!water.id || seenWaterIds.has(water.id)) continue;
        seenWaterIds.add(water.id);
        if (water.medium === undefined && water.waves === undefined) continue;
        const { outer: ring, holes: waterHoles } = outlineToRings(
          water.outline,
          scale,
        );
        const scaledHeight: number = water.height * scale;
        const scaledDepth: number | null =
          water.depth !== undefined && water.depth >= 0
            ? water.depth * scale
            : null;
        let levelAnchor: IAutoMovieVector3 = toWorld({
          x: 0,
          y: scaledHeight,
          z: 0,
        });
        if (water.levelAnchor !== undefined && resolveAnchor !== undefined) {
          const scopedAnchorPath: readonly [string, ...string[]] =
            pathPrefix.length > 0
              ? [pathPrefix[0]!, ...pathPrefix.slice(1), ...water.levelAnchor]
              : water.levelAnchor;
          const resolvedAnchor: IAutoMovieVector3 | null =
            resolveAnchor(scopedAnchorPath) ??
            (pathPrefix.length > 0 ? resolveAnchor(water.levelAnchor) : null);
          if (resolvedAnchor !== null) {
            levelAnchor = resolvedAnchor;
          }
        }
        const restLevel: number = levelAnchor.y;
        const waterPath: readonly [string, ...string[]] = [
          ...path,
          "water",
          water.id,
        ] as readonly [string, ...string[]];
        const waterPathKey: string = JSON.stringify(waterPath);

        // Prepare wave field ONCE via Physics's authoritative solver so yawed
        // occurrences, Gerstner horizontal displacement, Phillips wind seas, and
        // nonzero `waves.level` agree bit-for-bit with Compiler & Physics (#8930).
        let waveHeightAt:
          | ((localX: number, localZ: number, second: number) => number)
          | null = null;
        let waveTopMargin: number = 0;
        let validWaves:
          | IAutoMovieFluidWavesGerstner
          | IAutoMovieFluidWavesSea
          | undefined = water.waves;
        if (water.waves !== undefined) {
          const prepared = AutoMoviePhysicsFluidWaves.prepare(
            water.waves,
            gravityMag,
          );
          if (!prepared.success) {
            for (const err of prepared.errors) {
              extraFaults.push(`${waterPath.join("/")}: ${err.reason}`);
            }
            validWaves = undefined;
          } else {
            const field = prepared.value;
            let cachedSecond: number = NaN;
            let cachedReader:
              | ReturnType<AutoMoviePhysicsFluidWaves.IPrepared["frame"]>
              | undefined;
            waveHeightAt = (
              localX: number,
              localZ: number,
              second: number,
            ): number => {
              if (second !== cachedSecond || cachedReader === undefined) {
                cachedReader = field.frame(second);
                cachedSecond = second;
              }
              return cachedReader(localX, localZ).height;
            };
            waveTopMargin = Math.max(0, water.waves.level) + field.crest;
          }
        }

        // Compute world bounds directly in world Y (never double-adding frame.position.y).
        const worldMinY: number =
          scaledDepth !== null ? restLevel - scaledDepth : -Infinity;
        const worldMaxY: number = restLevel + waveTopMargin;
        const boundsXZ = water.unbounded ? null : planarBoundsXZ(ring, terrainFrame);
        const bounds: IAutoMovieWorldBounds = water.unbounded
          ? {
              min: { x: -Infinity, y: worldMinY, z: -Infinity },
              max: { x: Infinity, y: worldMaxY, z: Infinity },
            }
          : {
              min: { x: boundsXZ!.minX, y: worldMinY, z: boundsXZ!.minZ },
              max: { x: boundsXZ!.maxX, y: worldMaxY, z: boundsXZ!.maxZ },
            };

        const scopedRegion: readonly [string, ...string[]] | null =
          water.region === undefined
            ? null
            : pathPrefix.length > 0
              ? [pathPrefix[0]!, ...pathPrefix.slice(1), ...water.region]
              : water.region;
        const regionSpaceKey: string | null =
          scopedRegion !== null ? JSON.stringify(scopedRegion) : null;

        waters.push({
          id: waterPathKey,
          path: waterPath,
          frame: terrainFrame,
          levelAnchor,
          restLevel,
          bedDepth: scaledDepth,
          regionSpaceId: regionSpaceKey,
          unbounded: water.unbounded === true,
          ...(water.unbounded ? {} : { outline: ring }),
          ...(waterHoles !== undefined && !water.unbounded
            ? { holes: waterHoles }
            : {}),
          bounds,
          ...(validWaves === undefined ? {} : { waves: validWaves }),
          ...(water.flow === undefined ? {} : { flow: water.flow }),
          ...(water.medium === undefined ? {} : { medium: water.medium }),
        });

        if (water.medium !== undefined) {
          mediaWaters.push({
            id: waterPathKey,
            path: waterPath,
            medium: water.medium,
            restLevel,
            bedDepth: scaledDepth,
            unbounded: water.unbounded === true,
            regionSpaceKey,
            boundsXZ,
            ring,
            ...(waterHoles !== undefined && !water.unbounded
              ? { holes: waterHoles }
              : {}),
            toLocal,
            levelShift: null,
            waveHeightAt,
          });
        }
      }
    } else if (content.type === "enclosed" && content.air !== undefined) {
      const regionFrame: IAutoMovieRigidTransform =
        content.frame !== undefined
          ? AutoMovieGeometryRigidTransform.prepareCompose(frame)(content.frame)
          : frame;
      let ring: readonly IAutoMovieVector2[];
      let base: number;
      let topY: number;
      let openTop: boolean = false;
      if (content.extrude !== undefined) {
        ring = outlineToRings(content.extrude.outline, scale).outer;
        base = (content.extrude.base ?? 0) * scale;
        topY = base + content.extrude.height * scale;
        openTop = content.extrude.openTop === true;
      } else if (content.sweep !== undefined) {
        const swept = sweepRingAndRange(content.sweep, scale);
        if (swept === null) return;
        ring = swept.ring;
        base = swept.minY;
        topY = swept.maxY;
        openTop = content.sweep.closed === false;
      } else {
        return;
      }
      const bounds: IAutoMovieWorldBounds = ringBounds(
        ring,
        regionFrame,
        base,
        topY,
      );
      const faces: IAutoMovieEnvironmentRoomFace[] = [];
      const covered: boolean = content.air.covered ?? !openTop;
      if (covered) {
        faces.push({
          id: `${entryIdPath}/ceiling`,
          kind: "ceiling",
          outline: ring.map((p) => ({ x: p.x, y: topY, z: p.y })),
          holes: [],
          openings: [],
          normal: { x: 0, y: -1, z: 0 },
          material: null,
          behind: null,
        });
      }
      for (const side of content.sides ?? []) {
        if (
          (typeof side.openWidth === "number" && side.openWidth > 0) ||
          (side.travel !== undefined && side.travel.fraction > 0)
        ) {
          const toWorld =
            AutoMovieGeometryRigidTransform.preparePoint(regionFrame);
          const rawCenter: IAutoMovieVector3 =
            side.outline !== undefined && side.outline.length > 0
              ? {
                  x:
                    side.outline.reduce((s, p) => s + p.x, 0) /
                    side.outline.length,
                  y:
                    side.outline.reduce((s, p) => s + p.y, 0) /
                    side.outline.length,
                  z:
                    side.outline.reduce((s, p) => s + p.z, 0) /
                    side.outline.length,
                }
              : {
                  x: (bounds.min.x + bounds.max.x) * 0.5,
                  y: (base + topY) * 0.5,
                  z: (bounds.min.z + bounds.max.z) * 0.5,
                };
          const center: IAutoMovieVector3 =
            side.outline !== undefined && side.outline.length > 0
              ? toWorld(rawCenter)
              : rawCenter;
          const openFraction: number =
            side.travel !== undefined ? side.travel.fraction : 1;
          portals.push({
            id: `${entryIdPath}/${side.id}`,
            spaceId: pathKey,
            kind: "opening",
            frame: { position: center, rotation: regionFrame.rotation },
            width: (side.openWidth ?? 1) * scale,
            height: topY - base,
            open: openFraction > 0,
          });
        }
      }
      const scopedInside: readonly [string, ...string[]] | null =
        content.inside === undefined
          ? null
          : pathPrefix.length > 0
            ? [pathPrefix[0]!, ...pathPrefix.slice(1), ...content.inside]
            : content.inside;
      regions.push({
        spaceId: pathKey,
        path,
        inside: scopedInside,
        declarationIndex: declIndex++,
        enclosed: covered,
        frame: regionFrame,
        bounds,
        faces,
        openSides: [],
        volumeCubicMeters: 0,
        surfaceSquareMeters: 0,
        planOuter: ring,
        yRange: [base, topY],
        air: content.air,
      });
    }
  });

  // Bind optional staged water level shifts using Compiler's exact literal-tuple /
  // penultimate-"water" / unambiguous-short-name matching semantics (#8930).
  const boundWaterLevels = new Map<string, (second: number) => number>();
  if (options?.stagedWaterOverrides !== undefined && options.stagedWaterOverrides.length > 0) {
    for (const override of options.stagedWaterOverrides) {
      const exact: IPreparedMediaWater[] = [];
      const short: IPreparedMediaWater[] = [];
      for (const mw of mediaWaters) {
        const match = matchWaterPath(mw.path, override.path);
        if (match === "exact") exact.push(mw);
        else if (match === "short") short.push(mw);
      }
      const chosen = exact.length > 0 ? exact : short;
      if (chosen.length === 1) {
        boundWaterLevels.set(chosen[0]!.id, override.shiftAt);
      }
    }
  }
  const resolvedMediaWaters: readonly IPreparedMediaWater[] =
    boundWaterLevels.size === 0
      ? mediaWaters
      : mediaWaters.map((mw) => {
          const shift = boundWaterLevels.get(mw.id);
          return shift === undefined ? mw : { ...mw, levelShift: shift };
        });

  const hasWaterMedia: boolean = resolvedMediaWaters.length > 0;
  const hasAirRegions: boolean = regions.length > 0;
  if (!hasWaterMedia && !hasAirRegions && extraFaults.length === 0) return null;

  const waterLevelOverridesForQuery =
    boundWaterLevels.size > 0
      ? new Map(
          waters
            .filter((w) => boundWaterLevels.has(w.id))
            .map((w) => {
              const shift = boundWaterLevels.get(w.id)!;
              return [w.id, (second: number) => w.restLevel + shift(second)] as const;
            }),
        )
      : undefined;
  const waterQuery =
    waters.length > 0
      ? AutoMovieGeometryEnvironment.prepareWaterQuery({
          waters,
          regions,
          ...(waterLevelOverridesForQuery !== undefined
            ? { levelOverrides: waterLevelOverridesForQuery }
            : {}),
        })
      : null;
  const airQuery = hasAirRegions
    ? AutoMovieGeometryEnvironment.prepareEnvironmentAir({
        regions,
        ...(portals.length > 0 ? { portals } : {}),
      })
    : null;
  const regionByKey = new Map(regions.map((r) => [r.spaceId, r]));

  const faults: string[] = [
    ...extraFaults,
    ...(waterQuery?.faults.map((f) => f.message) ?? []),
    ...(airQuery?.faults.map((f) => f.message) ?? []),
  ];

  function insideWaterRegion(
    regionSpaceKey: string,
    point: IAutoMovieVector3,
  ): boolean {
    const region = regionByKey.get(regionSpaceKey);
    if (region === undefined) return false;
    const b = region.bounds;
    if (
      point.x < b.min.x ||
      point.x > b.max.x ||
      point.y < b.min.y ||
      point.y > b.max.y ||
      point.z < b.min.z ||
      point.z > b.max.z
    ) {
      return false;
    }
    if (region.planOuter !== undefined && region.yRange !== undefined) {
      const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(
        region.frame,
      )(point);
      if (local.y < region.yRange[0] || local.y > region.yRange[1]) {
        return false;
      }
      return (
        AutoMovieGeometryPlanarGeometry.placeInRing(
          { x: local.x, y: local.z },
          region.planOuter,
        ) >= 0
      );
    }
    return true;
  }

  return {
    waterQuery,
    airQuery,
    faults,
    mediaAt(
      cameraPosition: IAutoMovieVector3,
      second: number,
    ): readonly IAutoMovieMedium[] {
      const media: IAutoMovieMedium[] = [];
      for (const w of resolvedMediaWaters) {
        // Declared bed stays fixed at `restLevel - bedDepth` even when waves or
        // staged levels move (#8930).
        if (w.bedDepth !== null && cameraPosition.y < w.restLevel - w.bedDepth) {
          continue;
        }
        if (w.regionSpaceKey !== null) {
          if (!insideWaterRegion(w.regionSpaceKey, cameraPosition)) continue;
        } else if (!w.unbounded) {
          const b = w.boundsXZ;
          if (
            b !== null &&
            (cameraPosition.x < b.minX ||
              cameraPosition.x > b.maxX ||
              cameraPosition.z < b.minZ ||
              cameraPosition.z > b.maxZ)
          ) {
            continue;
          }
        }
        const local = w.toLocal(cameraPosition);
        if (w.regionSpaceKey === null && !w.unbounded && w.ring.length >= 3) {
          const pt2: IAutoMovieVector2 = { x: local.x, y: local.z };
          if (AutoMovieGeometryPlanarGeometry.placeInRing(pt2, w.ring) < 0) {
            continue;
          }
          if (
            w.holes !== undefined &&
            w.holes.some(
              (hole): boolean =>
                AutoMovieGeometryPlanarGeometry.placeInRing(pt2, hole) > 0,
            )
          ) {
            continue;
          }
        }
        const baseLevel: number =
          w.restLevel + (w.levelShift !== null ? w.levelShift(second) : 0);
        const waveOffset: number =
          w.waveHeightAt !== null ? w.waveHeightAt(local.x, local.z, second) : 0;
        const surfaceY: number = baseLevel + waveOffset;
        if (cameraPosition.y < surfaceY) {
          media.push(w.medium);
          break;
        }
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
  export interface IOptions {
    readonly resolveAnchor?: (
      path: readonly [string, ...string[]],
    ) => IAutoMovieVector3 | null;
    readonly placements?: readonly IAutoMovieEnvironment.IPlacement[];
    readonly gravity?: number;
    readonly stagedWaterOverrides?: readonly IStagedWaterOverride[];
  }

  export const readStagingWater = collectStagingWaterOverrides;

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
