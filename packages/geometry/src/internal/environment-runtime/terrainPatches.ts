import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { shapedRelief } from "../graded-ground/shapedRelief";
import { weldDistance } from "../mesh-topology/weldDistance";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply, rotateVector } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { ITerrainExclusion } from "./ITerrainExclusion";
import { TERRAIN_PIECES } from "./TERRAIN_PIECES";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";
import { planBounds } from "./planBounds";
import { planOverlap } from "./planOverlap";
import { planPieces } from "./planPieces";
import { routeLink } from "./routeLink";
import { terrainGrades } from "./terrainGrades";
import { terrainPlane } from "./terrainPlane";
import { terrainWay } from "./terrainWay";
import { uprightFrame } from "./uprightFrame";

/**
 * Lay the ground of a terrain with its cuts, grades, ways and finishes.
 *
 * A feature that cannot be laid is left out alone. One that meets another or leaves the
 * parcel lies as declared. Both are reported.
 */
export function terrainPatches(
  entry: string, id: string, terrain: IAutoMovieEnvironmentTerrain, placed: IAutoMovieRigidTransform,
  seed: number | undefined, builder: IEnvironmentBuilder,
) {
  type Bed = IAutoMovieHeightRule.IGraded["beds"][number];
  type Face = IEnvironmentState.ITerrain["faces"][number];
  type Path = readonly (string | number)[];
  const { anchor } = builder;
  const { width, depth, relief, tolerance } = terrain;
  const { x, y, z } = placed.position;
  const frame: IAutoMovieRigidTransform = uprightFrame(placed);
  const place = preparePoint(frame);
  const { x: alongX, z: alongZ } = rotateVector(frame.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const turned = alongX === 1 ? {} : { along: { x: alongX, z: alongZ } };
  const field = ["entries", id, "content"];
  if (placed.rotation.x || placed.rotation.z)
    builder.report(new EnvironmentFault(["entries", id, "place"], "Keep the terrain upright"));
  if (width <= 0 || depth <= 0 || tolerance <= 0)
    throw new RangeError("Invalid terrain size or tolerance");
  const parcel = seed === undefined
    ? undefined
    : deriveSeed(String(seed), entry);
  const compiledRelief: IAutoMovieHeightRule.IGraded["relief"] = buildRelief();

  function buildNoise(
    source: {
      readonly height?: number;
      readonly wavelength: number;
      readonly amplitude: number;
      readonly octaves: number;
      readonly roughness: number;
    },
    atPath: Path,
  ): IAutoMovieHeightRule.INoise | undefined {
    const valid = source.wavelength > 0 && source.amplitude > 0 &&
      source.roughness > 0 && source.roughness < 1
      ? { ...source, octaves: Math.max(1, Math.min(8, Math.round(source.octaves))) }
      : undefined;
    if (!valid || parcel === undefined) {
      tell(atPath, "Terrain noise requires a seed and finite octave series");
      return undefined;
    }
    if (valid.octaves !== source.octaves) {
      tell([...atPath, "octaves"], `The relief has ${valid.octaves} octaves, the nearest number that a terrain takes`);
    }
    return {
      kind: "noise",
      seed: deriveSeed(parcel, "relief"),
      originX: x,
      originZ: z,
      ...turned,
      mean: y + (source.height ?? 0),
      amplitude: valid.amplitude,
      wavelength: valid.wavelength,
      octaves: valid.octaves,
      roughness: valid.roughness,
    };
  }

  function buildPlane(
    plane: { readonly height?: number; readonly risePerX?: number; readonly risePerZ?: number } | undefined,
  ): IAutoMovieHeightRule.IPlane {
    const { x: slopeX, z: slopeZ } = rotateVector(
      frame.rotation,
      { x: plane?.risePerX ?? 0, y: 0, z: plane?.risePerZ ?? 0 },
    );
    return terrainPlane(
      placed.position, plane?.height ?? 0, slopeX, slopeZ, tolerance,
      (reason) => tell(relief.type === "shaped" ? ["relief", "base"] : ["relief"], reason),
    );
  }

  function buildRelief(): IAutoMovieHeightRule.IGraded["relief"] {
    if (relief.type === "plane") return buildPlane(relief);
    if (relief.type === "noise") {
      return buildNoise(relief, ["relief"]) ?? buildPlane({ height: relief.height });
    }
    // Authored shaped relief (`type: "shaped"`).
    const basePlane: IAutoMovieHeightRule.IPlane = buildPlane(relief.base);
    const compiledLines: IAutoMovieHeightRule.IShapedLine[] = [];
    for (const [li, line] of (relief.lines ?? []).entries()) {
      const linePath: Path = ["relief", "lines", li];
      if (line.falloffWidth <= 0) {
        tell([...linePath, "falloffWidth"], "Height line falloffWidth must be positive");
        continue;
      }
      if (Array.isArray(line.height) && line.height.length !== line.points.length) {
        tell(
          [...linePath, "height"],
          `Height line has ${line.height.length} heights for ${line.points.length} points`,
        );
        continue;
      }
      const worldPoints: IAutoMovieHeightRule.IBedCorner[] = line.points.map((pt) => {
        const w = place({ x: pt.x, y: 0, z: pt.y });
        return { x: w.x, z: w.z };
      });
      const worldHeights: number[] = typeof line.height === "number"
        ? line.points.map(() => y + (line.height as number))
        : line.height.map((h) => y + h);
      compiledLines.push({
        points: worldPoints,
        heights: worldHeights,
        ...(line.closed ? { closed: true } : {}),
        falloffWidth: line.falloffWidth,
      });
    }

    for (const conflict of shapedRelief.findCrossings(compiledLines)) {
      tell(
        ["relief", "lines", conflict.secondLine],
        `Height lines ${conflict.firstLine} (${conflict.firstHeight} m) and ${conflict.secondLine} (${conflict.secondHeight} m) cross at (${conflict.x.toFixed(4)}, ${conflict.z.toFixed(4)}) with different heights`,
      );
    }

    let compiledGrid: IAutoMovieHeightRule.IShapedGrid | undefined;
    if (relief.grid) {
      const g = relief.grid;
      const validGrid: boolean =
        g.cols >= 2 &&
        g.rows >= 2 &&
        g.maxX > g.minX &&
        g.maxZ > g.minZ &&
        g.heights.length === g.cols * g.rows;
      if (!validGrid) {
        tell(["relief", "grid"], "Invalid relief height grid dimensions or sample count");
      } else {
        // Report uncovered parcel area whenever the grid does not span [0, width] x [0, depth].
        const coverMinX: number = Math.max(0, g.minX);
        const coverMaxX: number = Math.min(width, g.maxX);
        const coverMinZ: number = Math.max(0, g.minZ);
        const coverMaxZ: number = Math.min(depth, g.maxZ);
        const coveredArea: number = Math.max(0, coverMaxX - coverMinX) * Math.max(0, coverMaxZ - coverMinZ);
        const parcelArea: number = width * depth;
        const uncoveredArea: number = parcelArea - coveredArea;
        // A grid that ends at the rim can miss it by the weld distance of the parcel.
        if (uncoveredArea > weldDistance(Math.max(width, depth)) * 2 * (width + depth)) {
          tell(
            ["relief", "grid"],
            `Height grid [${g.minX}..${g.maxX}] x [${g.minZ}..${g.maxZ}] leaves ${uncoveredArea.toFixed(4)} m^2 of parcel [0..${width}] x [0..${depth}] uncovered`,
          );
        }
        // Report cell spacing wider than any authored line's rim/falloff width (never refine silently).
        const cellX: number = (g.maxX - g.minX) / (g.cols - 1);
        const cellZ: number = (g.maxZ - g.minZ) / (g.rows - 1);
        const maxCell: number = Math.max(cellX, cellZ);
        for (const [li, line] of compiledLines.entries()) {
          if (maxCell > line.falloffWidth) {
            tell(
              ["relief", "grid"],
              `Height grid cell spacing ${maxCell} m is wider than line ${li} rim width ${line.falloffWidth} m`,
            );
          }
        }
        compiledGrid = {
          originX: x,
          originZ: z,
          ...turned,
          minX: g.minX,
          maxX: g.maxX,
          minZ: g.minZ,
          maxZ: g.maxZ,
          cols: g.cols,
          rows: g.rows,
          heights: g.heights.map((h) => y + h),
        };
      }
    }

    const compiledNoise: IAutoMovieHeightRule.INoise | undefined = relief.noise
      ? buildNoise(relief.noise, ["relief", "noise"])
      : undefined;

    return {
      kind: "shaped",
      base: basePlane,
      ...(compiledLines.length > 0 ? { lines: compiledLines } : {}),
      ...(compiledGrid ? { grid: compiledGrid } : {}),
      ...(compiledNoise ? { noise: compiledNoise } : {}),
      order: relief.order ?? "shapes-then-noise",
    };
  }

  const rule: IAutoMovieHeightRule.IGraded = {
    kind: "graded",
    extent: { x, z, ...turned, width, depth },
    tolerance,
    beds: [],
    relief: compiledRelief,
  };
  const anchors: IAutoMovieEnvironmentAnchor[] = [];
  const footprint = environmentOutline(
    { type: "rectangle", x: 0, z: 0, width, depth },
    frame,
  );
  const holes: {
    readonly ring: IAutoMovieVector3[];
    readonly inner?: IAutoMovieVector3[][];
    readonly pieces: Face["pieces"];
    readonly pieceBounds: ReturnType<typeof planBounds>[];
    readonly bounds: ReturnType<typeof planBounds>;
  }[] = [];
  const faceBounds = new Map<
    Face,
    { readonly bounds: ReturnType<typeof planBounds>; readonly pieceBounds: ReturnType<typeof planBounds>[] }
  >();
  const exclusions: ITerrainExclusion[] = [];
  /** Which feature lays each bed. */
  const names: string[] = [];
  /** The holes, open pads and waters, which cut every surface and which no path may meet unsaid. */
  const features: Face[] = [];
  const waters: ICompiledWaterBody[] = [];
  const ways: ReturnType<typeof terrainWay>[] = [];
  const patches: IEnvironmentState.IPatch[] = [];
  const surfaces: { name: string; ring: IAutoMovieVector3[]; holes: IAutoMovieVector3[][];
    finish: IAutoMovieEnvironmentFinish
  }[] = [];
  const inside = prepareSurfaceContainsPoint(footprint.boundary);
  function remove(name: string, ring: IAutoMovieVector3[], inner: IAutoMovieVector3[][]): void {
    const face = cut(name, ring, null, undefined, inner);
    const meta = faceBoundsOf(face, ring);
    holes.push({ ring, inner, pieces: face.pieces, pieceBounds: meta.pieceBounds, bounds: meta.bounds });
    features.push(face);
    exclusions.push({ ring, holes: inner });
  }
  for (const [i, mouth] of (builder.terrainCuts?.(id, placed) ?? []).entries())
    remove("hollows/" + i, [...mouth], []);
  each("holes", terrain.holes, (area, at) => {
    const { boundary, holes: inner } = solid(area.outline, frame, at);
    remove("holes/" + area.id, boundary, inner);
  });
  each("pads", terrain.pads, (pad, at) => {
    const base = pad.area.type === "entry"
      ? anchor([pad.area.entry])
      : pad.area.on
        ? anchor(pad.area.on)
        : frame;
    const value = !pad.height
      ? base.position.y
      : pad.height.type === "local"
        ? y + pad.height.height
        : anchor(pad.height.anchor).position.y;
    const rings = pad.area.type === "entry"
      ? builder.footprints.get(pad.area.entry)
      : [solid(pad.area.outline, base, at)];
    if (!rings?.length)
      throw new RangeError("Pad " + pad.id + " needs a building or mass footprint");
    const margin: number = verge(pad.grade, at);
    const beds = rings.flatMap(({ boundary, holes: inner }) =>
      grade(pad.id, boundary, pad.grade, margin, {
        kind: "plane",
        originHeight: value,
        slopeX: 0,
        slopeZ: 0,
      }, inner),
    );
    for (const { boundary, holes: inner } of rings) {
      if (pad.open) remove("pads/" + pad.id, boundary, inner);
      else exclusions.push({ ring: boundary, holes: inner });
    }
    lay(pad.id, beds);
    const localPoint = prepareLocalPoint(base);
    const corners = rings.flatMap(({ boundary }) => boundary.map(localPoint));
    const xs = corners.map((p) => p.x);
    const zs = corners.map((p) => p.z);
    const middle = preparePoint(base)({
      x: (Math.min(...xs) + Math.max(...xs)) / 2, y: 0,
      z: (Math.min(...zs) + Math.max(...zs)) / 2,
    });
    anchors.push({
      path: [id, "pads", pad.id],
      frame: {
        rotation: base.rotation,
        position: { ...middle, y: value },
      },
    });
  });
  const base = [...terrain.paths ?? [], ...terrain.streams ?? []].some((way) =>
    way.points.some(
      (point) => point.type === "local" && point.height === undefined,
    ),
  )
    ? prepareGradedGround(rule)
    : undefined;
  each("water", terrain.water, (water, at) => {
    // An unresolved level must leave the parcel intact, including its bed and supports.
    const levelAnchorPos: IAutoMovieVector3 | undefined = water.levelAnchor
      ? builder.attempt([...field, ...at, "levelAnchor"], () => anchor(water.levelAnchor!).position)
      : { x: frame.position.x, y: y + water.height, z: frame.position.z };
    if (!levelAnchorPos) return;
    const topY: number = levelAnchorPos.y;
    const { boundary: ring, holes: inner } = solid(water.outline, frame, at);
    const face = cut(TERRAIN_PIECES.water + "/" + water.id, ring, water.finish, undefined, inner);
    apart("Water " + water.id, face, at);
    const beds = grade(water.id, ring, water.grade, verge(water.grade, at), {
      kind: "plane",
      originHeight: topY,
      slopeX: 0,
      slopeZ: 0,
    }, inner);
    lay(water.id, beds);
    const waterMeta = faceBoundsOf(face, ring);
    holes.push({ ring, inner, pieces: face.pieces, pieceBounds: waterMeta.pieceBounds, bounds: waterMeta.bounds });
    features.push(face);
    const depthVal: number | undefined = bedDepth(water.depth, at);
    exclusions.push({ ring, holes: inner, water: { path: ["water", water.id], depth: depthVal } });
    const basin = environmentOutline(water.outline, environmentFrame());
    const xs = ring.map((p) => p.x);
    const zs = ring.map((p) => p.z);
    const minX: number = water.unbounded ? -Infinity : Math.min(...xs);
    const maxX: number = water.unbounded ? Infinity : Math.max(...xs);
    const minZ: number = water.unbounded ? -Infinity : Math.min(...zs);
    const maxZ: number = water.unbounded ? Infinity : Math.max(...zs);
    const minY: number = depthVal !== undefined ? topY - depthVal : topY - 1;
    waters.push({
      id: `${entry}/water/${water.id}`,
      path: [id, "water", water.id],
      frame,
      levelAnchor: levelAnchorPos,
      restLevel: topY,
      bedDepth: depthVal ?? null,
      regionSpaceId: water.region ? builder.qualify(water.region) : null,
      unbounded: water.unbounded === true,
      outline: basin.boundary.map(({ x, z }) => ({ x, y: z })),
      ...(basin.holes.length ? { holes: basin.holes.map((loop) => loop.map(({ x, z }) => ({ x, y: z }))) } : {}),
      bounds: {
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: topY, z: maxZ },
      },
      ...(water.waves ? { waves: water.waves } : {}),
      ...(water.flow ? { flow: water.flow } : {}),
      ...(water.medium ? { medium: water.medium } : {}),
    });
  });
  each("streams", terrain.streams, (stream, at) => {
    const points = stream.points.map(stand);
    const beds: Bed[] = [];
    const [left, right]: [IAutoMovieVector3[], IAutoMovieVector3[]] = [[], []];
    terrainWay(entry, stream, points,
      (ring, plane) => { beds.push(...grade(stream.id, ring, stream.grade, 0, plane)); },
      (_, [a, b, c, d]) => {
        // Two legs share the border of the bend between them.
        if (!left.length) {
          left.push(a!);
          right.push(b!);
        }
        right.push(c!);
        left.push(d!);
      }, (reason) => tell(at, reason), tolerance);
    const ring = [...right, ...left.reverse()];
    const face = cut(TERRAIN_PIECES.streams + "/" + stream.id, ring, stream.finish, (reason) => {
      throw new EnvironmentFault([...field, ...at, "points"], reason);
    });
    for (const [i, point] of points.entries()) if (
      i && point.y > points[i - 1]!.y
    )
      tell([...at, "points", i], `Stream ${stream.id} climbs by ${point.y - points[i - 1]!.y} m`);
    // It may flow into another water and over the border of the parcel.
    apart("Stream " + stream.id, face, at);
    lay(stream.id, beds);
    const streamMeta = faceBoundsOf(face, ring);
    holes.push({ ring, pieces: face.pieces, pieceBounds: streamMeta.pieceBounds, bounds: streamMeta.bounds });
    features.push(face);
    exclusions.push({ ring, water: { path: ["streams", stream.id], depth: bedDepth(stream.depth, at) } });
  });
  const faces: IEnvironmentState.ITerrain["faces"] = [...features];
  // All holes (terrainCuts, holes, open pads, waters, streams) are finalized before paths,
  // regions, and open ground call carve(); index them once so disjoint holes are skipped in O(log H).
  const holeIndex = holes.length > 4 ? collisionIndex(holes) : null;
  const pathFaces: Face[] = [];
  each("paths", terrain.paths, (path, at) => {
    const points = path.points.map(stand);
    const beds: Bed[] = [];
    const strips: { face: Face; ring: IAutoMovieVector3[] }[] = [];
    const met = new Set<string>();
    const way = terrainWay(entry, path, points,
      (ring, plane) => { beds.push(...grade(path.id, ring, path.grade, 0, plane)); },
      (name, ring) => {
        const face = cut(name, ring, path.finish ?? null, (reason) => met.add(reason));
        if (!ring.every(inside))
          met.add("Path " + path.id + " leaves the parcel");
        for (const hole of features) if (meets(hole, face))
          met.add("Path " + path.id + " crosses " + hole.name);
        strips.push({ face, ring });
      }, (reason) => tell(at, reason), tolerance);
    for (const reason of met) tell(at, reason);
    lay(path.id, beds);
    for (const { face, ring } of strips) {
      exclusions.push({ ring });
      if (!path.finish) {
        // Border matching still needs the resolved, mitred strip. Drawing a
        // face with no finish would instead punch a hole in the ground.
        pathFaces.push(face);
        continue;
      }
      faces.push(face);
      surfaces.push(...carve(face.name, ring, [], path.finish, at));
    }
    ways.push(way);
    anchors.push({ path: [id, "paths", path.id, "start"], frame: way.from.frame },
      { path: [id, "paths", path.id, "end"], frame: way.to.frame });
  });
  const regions: Face[] = [];
  each("regions", terrain.regions, (region, at) => {
    const name = TERRAIN_PIECES.regions + "/" + region.id;
    const area = environmentOutline(region.outline, frame);
    const face: Face = { name, finish: region.finish,
      pieces: planPieces(area.boundary, area.holes, name, (reason) => tell([...at, "outline"], reason)) };
    if (!area.boundary.every(inside)) tell(at, name + " leaves the parcel");
    for (const other of regions)
      if (meets(other, face)) tell(at, name + " overlaps " + other.name);
    faces.push(face);
    regions.push(face);
    surfaces.push(...carve(name, area.boundary, area.holes, region.finish, at));
  });
  terrainGrades(rule, names, (reason) => tell([], reason));
  const ground = prepareGroundRule(rule);
  const voids = terrain.amenities?.length
    ? holes.flatMap(({ pieces }) => pieces.map((piece) => prepareSurfaceContainsPoint(piece)))
    : [];
  each("amenities", terrain.amenities, (point, at) => {
    const p = place({ x: point.at.x, y: 0, z: point.at.z });
    // It stands at the height that the ground would have there.
    if (!inside(p) || voids.some((test) => test(p)))
      tell(at, "No ground under amenity " + point.id);
    p.y = ground.height(p.x, p.z);
    anchors.push({ path: [id, "amenities", point.id],
      frame: { position: p, rotation: multiply(frame.rotation, environmentFrame(undefined, point.heading).rotation) } });
  });
  const open = carve(
    TERRAIN_PIECES.ground,
    footprint.boundary,
    [],
    terrain.finish,
    [],
  );
  surfaces.unshift(...open);
  // A way without a face of its own goes over the piece of the ground that it lies on.
  const plain: string = entry + "/" + TERRAIN_PIECES.ground;
  const needsPlainLookup: boolean = ways.some((way) =>
    way.sections.some((section) => section.surfaceId === plain),
  );
  const pieces = needsPlainLookup
    ? open.map(({ name, ring }) => ({
        name,
        contains: prepareSurfaceContainsPoint(ring),
      }))
    : [];
  const laid = needsPlainLookup
    ? ways.map((way) => ({
        ...way,
        sections: way.sections.map((section) => {
          if (section.surfaceId !== plain) return section;
          const [a, b] = [section.points[0]!, section.points.at(-1)!];
          const piece = pieces.find(({ contains }) =>
            contains({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }),
          );
          return piece
            ? { ...section, surfaceId: entry + "/" + piece.name }
            : section;
        }),
      }))
    : ways;
  for (const surface of surfaces) patches.push(environmentPatch(entry, entry, {
    id: surface.name, polygon: surface.ring, holes: surface.holes, height: rule,
    kind: "floor", ...(surface.finish.material ? { material: surface.finish.material } : {}),
  }, environmentFrame(), true, !open.includes(surface), ground));
  const drawing: IEnvironmentState.ITerrain = {
    placement: entry,
    frame,
    rule,
    faces,
    ...(pathFaces.length ? { pathFaces } : {}),
    finish: terrain.finish,
  };
  return { frame, patches, anchors, drawing, exclusions, parcel, ground, emit: (): void => {
    builder.state.terrain.push(drawing);
    builder.state.waters?.push(...waters);
    for (const way of laid)
      routeLink(builder.state, way.from.id.slice(0, -"/start".length), way.from, way.to, way.sections);
  } };

  /** Read each feature of a list for itself. Of two of one name the first stands. */
  function each<Item extends { readonly id: string }>(
    list: string, items: readonly Item[] | undefined, read: (
      item: Item,
      at: Path,
    ) => void,
  ): void {
    const seen = new Set<string>();
    for (const item of items ??
      []) builder.attempt([...field, list, item.id], () => {
      if (!item.id || seen.has(item.id))
        throw new RangeError("Duplicate or empty terrain feature " + item.id);
      seen.add(item.id);
      read(item, [list, item.id]);
    });
  }

  function tell(at: Path, reason: string): void {
    builder.report(new EnvironmentFault([...field, ...at], reason));
  }

  /** Where a point of a way is in the world. */
  function stand(p: IAutoMovieEnvironmentPathPoint): IAutoMovieVector3 {
    return p.type === "anchor"
      ? anchor(p.anchor).position
      : local(p.x, p.z, p.height);
  }

  function local(
    u: number,
    v: number,
    height: number | undefined,
  ): IAutoMovieVector3 {
    const p = place({ x: u, y: 0, z: v });
    return { ...p, y: height === undefined ? initial(p.x, p.z) : y + height };
  }

  /**
   * What an area keeps outside of the holes, open pads and waters: one piece, or several
   * where they part it, of which the first bears the name alone.
   */
  function carve(
    name: string, ring: IAutoMovieVector3[], inner: IAutoMovieVector3[][], finish: IAutoMovieEnvironmentFinish, at: Path,
  ): (typeof surfaces)[number][] {
    if (!holes.length) return [{ name, ring, holes: inner, finish }];
    const ringBounds = planBounds(ring, 0);
    const nearHoles = holeIndex
      ? holeIndex(ringBounds)
      : holes.filter(({ bounds }) => overlapXZ(ringBounds, bounds));
    if (!nearHoles.length) return [{ name, ring, holes: inner, finish }];
    const flat = (points: IAutoMovieVector3[]) => points.map((p) => ({
      x: p.x,
      y: p.z,
    }));
    const deep = (
      points: readonly { x: number; y: number }[],
    ): IAutoMovieVector3[] => points.map((p) => ({ x: p.x, y: 0, z: p.y }));
    const own = planPieces(ring, [], name);
    const ownBounds = own.map((piece) => planBounds(piece, 0));
    const cuts = nearHoles.filter(({ pieces, pieceBounds }) =>
      own.some((piece, i) => {
        const pb = ownBounds[i]!;
        return pieces.some((other, j) => overlapXZ(pb, pieceBounds[j]!) && planOverlap(piece, other) > 0);
      }),
    );
    if (!cuts.length) return [{ name, ring, holes: inner, finish }];
    const left = combinePlanarRegions(
      [{ outer: flat(ring), holes: inner.map(flat) }],
      cuts.map((hole) => ({ outer: flat(hole.ring), holes: hole.inner?.map(flat) ?? [] })),
      "difference",
    );
    // A ring that crosses itself is told where it is read.
    if (!left.success && left.value === null) {
      tell(
        at,
        name + " cannot be cut around its holes and waters: " + left.errors[0]!.reason,
      );
      return [{ name, ring, holes: inner, finish }];
    }
    return (left.value ?? []).map((region, i) => ({
      name: i ? name + "/" + (i + 1) : name,
      finish,
      ring: deep(region.outer),
      holes: (region.holes ?? []).map(deep),
    }));
  }

  function initial(x: number, z: number): number {
    const pad = base!.beds.find((bed) => bed.distance(x, z) <= bed.margin);
    return pad ? pad.plane(x, z).value : base!.relief.at(x, z).value;
  }

  function solid(
    outline: IAutoMovieEnvironmentOutline,
    base: IAutoMovieRigidTransform,
    at: Path,
  ): ReturnType<typeof environmentOutline> {
    const area = environmentOutline(outline, base);
    const plan = partPlanarRegion(
      { outer: area.boundary.map(({ x, z }) => ({ x, y: z })),
        holes: area.holes.map((loop) => loop.map(({ x, z }) => ({ x, y: z }))) },
      String(at[1]),
    );
    if (!plan.success && plan.value.length)
      tell([...at, "outline"], plan.errors[0]!.reason);
    return area;
  }

  function faceBoundsOf(
    face: Face,
    fallbackRing?: readonly IAutoMovieVector3[],
  ): { readonly bounds: ReturnType<typeof planBounds>; readonly pieceBounds: ReturnType<typeof planBounds>[] } {
    let meta = faceBounds.get(face);
    if (!meta) {
      const pieceBounds = face.pieces.map((piece) => planBounds(piece, 0));
      let minX = Infinity;
      let minZ = Infinity;
      let maxX = -Infinity;
      let maxZ = -Infinity;
      for (const b of pieceBounds) {
        if (b.min.x < minX) minX = b.min.x;
        if (b.min.z < minZ) minZ = b.min.z;
        if (b.max.x > maxX) maxX = b.max.x;
        if (b.max.z > maxZ) maxZ = b.max.z;
      }
      const bounds = pieceBounds.length
        ? { min: { x: minX, y: 0, z: minZ }, max: { x: maxX, y: 0, z: maxZ } }
        : fallbackRing?.length
          ? planBounds(fallbackRing, 0)
          : { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
      meta = { bounds, pieceBounds };
      faceBounds.set(face, meta);
    }
    return meta;
  }

  function cut(
    name: string,
    ring: IAutoMovieVector3[],
    finish: IAutoMovieEnvironmentFinish | null,
    crossed?: (reason: string) => void,
    inner: IAutoMovieVector3[][] = [],
  ): Face {
    const face: Face = { name, pieces: planPieces(ring, inner, name, crossed), finish };
    faceBoundsOf(face, ring);
    return face;
  }

  function overlapXZ(
    a: ReturnType<typeof planBounds>,
    b: ReturnType<typeof planBounds>,
  ): boolean {
    return (
      a.min.x <= b.max.x && a.max.x >= b.min.x &&
      a.min.z <= b.max.z && a.max.z >= b.min.z
    );
  }

  /** Tell where a water has no ground under it. */
  function apart(name: string, face: Face, at: Path): void {
    for (const feature of features)
      if (feature.finish === null && meets(feature, face))
        tell(at, name + " crosses " + feature.name);
  }

  function meets(a: Face, b: Face): boolean {
    const ma = faceBoundsOf(a);
    const mb = faceBoundsOf(b);
    if (!overlapXZ(ma.bounds, mb.bounds)) return false;
    return a.pieces.some((part, i) => {
      const ba = ma.pieceBounds[i]!;
      return b.pieces.some((piece, j) => overlapXZ(ba, mb.pieceBounds[j]!) && planOverlap(part, piece) > 0);
    });
  }

  /** The stated depth of a water. One under 0 is passed over. */
  function bedDepth(depth: number | undefined, at: Path): number | undefined {
    if (depth === undefined || depth >= 0) return depth;
    builder.report(
      new EnvironmentFault(
        [...field, ...at, "depth"],
        "A bed lies at or under its water, not over it",
        undefined,
        "State a depth of 0 or more.",
        depth,
      ),
    );
    return undefined;
  }

  /** How far a grade stays level past its outline. */
  function verge(spec: IAutoMovieEnvironmentGrade, at: Path): number {
    const margin: number = spec.margin ?? 0;
    if (margin < 0) tell([...at, "grade"], "Invalid grade " + at[1]);
    return Math.max(0, margin);
  }

  function grade(
    name: string, ring: IAutoMovieVector3[], { cut, fill }: IAutoMovieEnvironmentGrade, margin: number,
    height: IAutoMovieHeightRule.IPlane,
    inner: IAutoMovieVector3[][] = [],
  ): Bed[] {
    if (cut <= 0 || fill <= 0) throw new RangeError("Invalid grade " + name);
    return planPieces(ring, inner, name).map((piece) => ({
      polygon: piece.map((p) => ({ x: p.x, z: p.z })),
      height,
      cut,
      fill,
      margin,
    }));
  }

  function lay(name: string, beds: readonly Bed[]): void {
    for (const bed of beds) {
      rule.beds.push(bed);
      names.push(name);
    }
  }
}
