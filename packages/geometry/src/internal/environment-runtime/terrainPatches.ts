import type {
  IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentFinish, IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentOutline, IAutoMovieEnvironmentTerrain, IAutoMovieHeightRule,
  IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { planOverlap } from "./planOverlap";
import { planPieces } from "./planPieces";
import { routeLink } from "./routeLink";
import { terrainGrades } from "./terrainGrades";
import { terrainWay } from "./terrainWay";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";

export function terrainPatches(
  entry: string, id: string, terrain: IAutoMovieEnvironmentTerrain, frame: IAutoMovieRigidTransform,
  seed: number | undefined, builder: IEnvironmentBuilder,
) {
  const { anchor } = builder;
  const { width, depth, relief, tolerance } = terrain;
  const { x, y, z } = frame.position;
  if (frame.rotation.x || frame.rotation.y || frame.rotation.z)
    throw new RangeError("Terrain cannot be turned");
  if (!(width > 0 && depth > 0 && tolerance > 0)) throw new RangeError("Invalid terrain size or tolerance");
  if (relief.type === "noise" && (seed === undefined || !(relief.wavelength > 0 && relief.amplitude > 0 &&
    relief.roughness > 0 && relief.roughness < 1 && Number.isSafeInteger(relief.octaves) &&
    relief.octaves >= 1 && relief.octaves <= 8)))
    throw new RangeError("Terrain noise requires a seed and finite octave series");
  const mean: number = y + (relief.height ?? 0);
  const parcel = seed === undefined ? undefined : deriveSeed(String(seed), entry);
  const rule: IAutoMovieHeightRule.IGraded = {
    kind: "graded", extent: { x, z, width, depth }, tolerance, beds: [],
    relief: relief.type === "plane" ? {
      kind: "plane", originHeight: mean - x * (relief.risePerX ?? 0) - z * (relief.risePerZ ?? 0),
      slopeX: relief.risePerX ?? 0, slopeZ: relief.risePerZ ?? 0,
    } : {
      kind: "noise", seed: deriveSeed(parcel!, "relief"), originX: x, originZ: z, mean,
      amplitude: relief.amplitude, wavelength: relief.wavelength, octaves: relief.octaves, roughness: relief.roughness,
    },
  };
  const anchors: IAutoMovieEnvironmentAnchor[] = [];
  const footprint = environmentOutline({ type: "rectangle", x: 0, z: 0, width, depth }, frame);
  const holes: IAutoMovieVector3[][] = [];
  const exclusions: IAutoMovieVector3[][] = [];
  const names: string[] = [];
  const faces: IEnvironmentState.ITerrain["faces"] = [];
  const ways: ReturnType<typeof terrainWay>[] = [];
  const patches: IEnvironmentState.IPatch[] = [];
  const surfaces: { name: string; ring: IAutoMovieVector3[]; holes: IAutoMovieVector3[][];
    finish: IAutoMovieEnvironmentFinish }[] = [];
  const inside = prepareSurfaceContainsPoint(footprint.boundary);
  const declared = new Set<string>();
  for (const list of [terrain.pads, terrain.water, terrain.holes, terrain.paths, terrain.regions, terrain.amenities]) {
    declared.clear();
    for (const item of list ?? []) {
      if (!item.id || declared.has(item.id)) throw new RangeError("Duplicate or empty terrain feature " + item.id);
      declared.add(item.id);
    }
  }
  for (const area of terrain.holes ?? []) {
    const ring = solid(area.outline, frame);
    cut("holes/" + area.id, ring, null);
    exclusions.push(ring);
  }
  for (const pad of terrain.pads ?? []) {
    const base = pad.area.type === "entry" ? anchor([pad.area.entry]) : pad.area.on ? anchor(pad.area.on) : frame;
    const value = !pad.height ? base.position.y :
      pad.height.type === "local" ? y + pad.height.height : anchor(pad.height.anchor).position.y;
    const rings = pad.area.type === "entry" ? builder.footprints.get(pad.area.entry) : [solid(pad.area.outline, base)];
    if (!rings?.length) throw new RangeError("Pad " + pad.id + " needs a building or mass footprint");
    for (const ring of rings) {
      grade(pad.id, ring, pad.grade, { kind: "plane", originHeight: value, slopeX: 0, slopeZ: 0 });
      exclusions.push(ring);
      if (pad.open) cut("pads/" + pad.id, ring, null);
    }
    const xs = rings.flat().map((p) => p.x);
    const zs = rings.flat().map((p) => p.z);
    anchors.push({ path: [id, "pads", pad.id], frame: { rotation: base.rotation,
      position: { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: value, z: (Math.min(...zs) + Math.max(...zs)) / 2 } } });
  }
  const base = terrain.paths?.some((path) =>
    path.points.some((point) => point.type === "local" && point.height === undefined))
    ? prepareGradedGround(rule) : undefined;
  for (const water of terrain.water ?? []) {
    const ring = solid(water.outline, frame);
    cut("water/" + water.id, ring, water.finish);
    exclusions.push(ring);
    grade(water.id, ring, water.grade, { kind: "plane", originHeight: y + water.height, slopeX: 0, slopeZ: 0 });
  }
  planPieces(footprint.boundary, holes, entry);
  function initial(x: number, z: number): number {
    const pad = base!.beds.find((bed) => bed.distance(x, z) <= bed.margin);
    return pad ? pad.plane(x, z).value : base!.relief.at(x, z).value;
  }
  for (const path of terrain.paths ?? []) {
    const points = path.points.map((p) => p.type === "anchor" ? anchor(p.anchor).position :
      { x: x + p.x, y: p.height === undefined ? initial(x + p.x, z + p.z) : y + p.height, z: z + p.z });
    const way = terrainWay(entry, path, points,
      (ring, plane) => grade(path.id, ring, { cut: path.grade.cut, fill: path.grade.fill }, plane),
      (name, ring) => {
        const pieces = planPieces(ring, [], name);
        if (!ring.every(inside)) throw new RangeError("Path " + path.id + " leaves the parcel");
        for (const hole of faces) if (!hole.name.startsWith("paths/") &&
          hole.pieces.some((part) => pieces.some((piece) => planOverlap(part, piece) > 0)))
          throw new RangeError("Path " + path.id + " crosses " + hole.name);
        exclusions.push(ring);
        if (path.finish) {
          faces.push({ name, pieces, finish: path.finish });
          surfaces.push({ name, ring, holes: [], finish: path.finish });
        }
      });
    ways.push(way);
    anchors.push({ path: [id, "paths", path.id, "start"], frame: way.from.frame },
      { path: [id, "paths", path.id, "end"], frame: way.to.frame });
  }
  for (const region of terrain.regions ?? []) {
    const name = "regions/" + region.id;
    const area = environmentOutline(region.outline, frame);
    if (!area.boundary.every(inside)) throw new RangeError(name + " leaves the parcel");
    const contains = prepareSurfaceContainsPoint(area.boundary);
    const pieces = planPieces(area.boundary, area.holes, name);
    for (const other of faces) {
      if (other.name.startsWith("paths/") || !other.pieces.some((ring) =>
        pieces.some((piece) => planOverlap(ring, piece) > 0))) continue;
      if (other.name.startsWith("regions/") || !other.pieces.every((part) => part.every(contains)))
        throw new RangeError(name + " overlaps " + other.name);
    }
    faces.push({ name, pieces, finish: region.finish });
    const cuts = holes.filter((ring) => ring.every(contains) &&
      !area.holes.some((h) => ring.every(prepareSurfaceContainsPoint(h))));
    surfaces.push({ name, ring: area.boundary, holes: [...area.holes, ...cuts], finish: region.finish });
  }
  terrainGrades(rule, names);
  const ground = prepareGroundRule(rule);
  const voids = holes.map((ring) => prepareSurfaceContainsPoint(ring));
  for (const point of terrain.amenities ?? []) {
    const p = { x: x + point.at.x, y: 0, z: z + point.at.z };
    if (!inside(p) || voids.some((test) => test(p))) throw new RangeError("No ground under amenity " + point.id);
    p.y = ground.height(p.x, p.z);
    anchors.push({ path: [id, "amenities", point.id], frame: environmentFrame(p, point.heading) });
  }
  surfaces.unshift({ name: "ground", ring: footprint.boundary, holes, finish: terrain.finish });
  for (const surface of surfaces) patches.push(environmentPatch(entry, entry, {
    id: surface.name, polygon: surface.ring, holes: surface.holes, height: rule,
    kind: "floor", ...(surface.finish.material ? { material: surface.finish.material } : {}),
  }, environmentFrame(), true, surface.name !== "ground", ground));
  const drawing: IEnvironmentState.ITerrain = { placement: entry, origin: frame.position, rule, faces, finish: terrain.finish };
  return { patches, anchors, drawing, exclusions, parcel, ground, emit: (): void => {
    builder.state.terrain.push(drawing);
    for (const way of ways) routeLink(builder.state, way.from.id.slice(0, -"/start".length), way.from, way.to, way.sections);
  } };

  function solid(outline: IAutoMovieEnvironmentOutline, base: IAutoMovieRigidTransform): IAutoMovieVector3[] {
    const area = environmentOutline(outline, base);
    if (area.holes.length) throw new RangeError("Use separate solid grading areas");
    return area.boundary;
  }

  function cut(name: string, ring: IAutoMovieVector3[], finish: IAutoMovieEnvironmentFinish | null): void {
    holes.push(ring);
    faces.push({ name, pieces: planPieces(ring, [], name), finish });
  }

  function grade(
    name: string, ring: IAutoMovieVector3[], spec: IAutoMovieEnvironmentGrade, height: IAutoMovieHeightRule.IPlane,
  ): void {
    const margin = spec.margin ?? (spec.shoulder ?? 0) / 2;
    if (!(spec.cut > 0 && spec.fill > 0 && margin >= 0) || spec.margin !== undefined && spec.shoulder !== undefined)
      throw new RangeError("Invalid grade " + name);
    for (const piece of planPieces(ring, [], name)) {
      rule.beds.push({ polygon: piece.map((p) => ({ x: p.x, z: p.z })), height, cut: spec.cut, fill: spec.fill, margin });
      names.push(name);
    }
  }
}
