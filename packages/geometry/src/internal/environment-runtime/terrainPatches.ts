import type {
  IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentFinish, IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentOutline, IAutoMovieEnvironmentTerrain, IAutoMovieHeightRule,
  IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { environmentPatch } from "./environmentPatch";

export function terrainPatches(
  entry: string, id: string, terrain: IAutoMovieEnvironmentTerrain, frame: IAutoMovieRigidTransform,
  seed: number | undefined, anchor: (path: IAutoMovieEnvironmentAnchor["path"]) => IAutoMovieRigidTransform,
): { patches: IEnvironmentState.IPatch[]; anchors: IAutoMovieEnvironmentAnchor[] } {
  const { width, depth, relief, tolerance } = terrain;
  const { x, y, z } = frame.position;
  if (frame.rotation.x || frame.rotation.y || frame.rotation.z)
    throw new RangeError("Terrain cannot be turned");
  if (!(width > 0 && depth > 0 && tolerance > 0)) throw new RangeError("Invalid terrain size or tolerance");
  if (relief.type === "noise" && (seed === undefined || !(relief.wavelength > 0 && relief.amplitude >= 0 &&
    Number.isSafeInteger(relief.octaves) && relief.octaves >= 1 && relief.octaves <= 1024)))
    throw new RangeError("Terrain noise requires a seed and finite octave series");
  const mean: number = y + (relief.height ?? 0);
  const rule: IAutoMovieHeightRule.IGraded = {
    kind: "graded", extent: { x, z, width, depth }, tolerance, beds: [],
    relief: relief.type === "plane" ? {
      kind: "plane", originHeight: mean - x * (relief.risePerX ?? 0) - z * (relief.risePerZ ?? 0),
      slopeX: relief.risePerX ?? 0, slopeZ: relief.risePerZ ?? 0,
    } : {
      kind: "noise", seed: deriveSeed(String(seed), entry), originX: x, originZ: z, mean,
      amplitude: relief.amplitude, wavelength: relief.wavelength, octaves: relief.octaves, roughness: relief.roughness,
    },
  };
  const anchors: IAutoMovieEnvironmentAnchor[] = [];
  const footprint = environmentOutline({ type: "rectangle", x: 0, z: 0, width, depth }, frame);
  const holes = (terrain.holes ?? []).map((area) => environmentOutline(area.outline, frame).boundary);
  const surfaces: { name: string; ring: IAutoMovieVector3[]; holes: IAutoMovieVector3[][];
    finish: IAutoMovieEnvironmentFinish; walkable: boolean }[] = [
    { name: "ground", ring: footprint.boundary, holes, finish: terrain.finish, walkable: true },
  ];
  for (const pad of terrain.pads ?? []) {
    if (pad.area.type !== "outline") throw new RangeError(`Pad ${pad.id} needs a resolved entry outline`);
    const base = pad.area.on ? anchor(pad.area.on) : frame;
    const value: number = !pad.height ? base.position.y :
      pad.height.type === "local" ? y + pad.height.height : anchor(pad.height.anchor).position.y;
    const { boundary } = environmentOutline(pad.area.outline, base);
    grade(boundary, pad.grade, { kind: "plane", originHeight: value, slopeX: 0, slopeZ: 0 });
    if (pad.open) holes.push(boundary);
    const xs: number[] = boundary.map((p) => p.x);
    const zs: number[] = boundary.map((p) => p.z);
    anchors.push({ path: [id, "pads", pad.id], frame: { rotation: base.rotation,
      position: { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: value, z: (Math.min(...zs) + Math.max(...zs)) / 2 } } });
  }
  for (const water of terrain.water ?? []) {
    const { boundary } = add("water/" + water.id, water.outline, water.finish, false);
    holes.push(boundary);
    grade(boundary, water.grade, { kind: "plane", originHeight: y + water.height, slopeX: 0, slopeZ: 0 });
  }
  for (const region of terrain.regions ?? []) add("regions/" + region.id, region.outline, region.finish, true);
  const base = prepareGroundRule(rule);
  for (const path of terrain.paths ?? []) {
    const points: IAutoMovieVector3[] = path.points.map((p) => p.type === "anchor" ? anchor(p.anchor).position :
      { x: x + p.x, y: p.height === undefined ? base.height(x + p.x, z + p.z) : y + p.height, z: z + p.z });
    if (points.length < 2 || !(path.width > 0)) throw new RangeError(`Invalid path ${path.id}`);
    for (let i: number = 1; i < points.length; ++i) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const span: number = Math.hypot(dx, dz);
      const slope: number = (b.y - a.y) / span;
      if (!(span > 0 && Math.abs(slope) <= (path.maximumSlope ?? Infinity) &&
        Math.abs(slope) < Math.min(path.grade.cut, path.grade.fill)))
        throw new RangeError(`Invalid slope on path ${path.id}`);
      const sx: number = dx / span * slope;
      const sz: number = dz / span * slope;
      const shift = (p: IAutoMovieVector3, sign: number): IAutoMovieVector3 => ({
        x: p.x + sign * dz / span * path.width / 2, z: p.z - sign * dx / span * path.width / 2, y: p.y,
      });
      const ring = [shift(a, -1), shift(a, 1), shift(b, 1), shift(b, -1)];
      grade(ring, path.grade, { kind: "plane", slopeX: sx, slopeZ: sz, originHeight: a.y - sx * a.x - sz * a.z },
        path.width / 4);
      if (path.finish) surfaces.push({ name: `paths/${path.id}/${i - 1}`, ring, holes: [], finish: path.finish, walkable: true });
      const heading: number = Math.atan2(dx, dz) * 180 / Math.PI;
      if (i === 1) anchors.push({ path: [id, "paths", path.id, "start"], frame: environmentFrame(a, heading) });
      if (i === points.length - 1) anchors.push({ path: [id, "paths", path.id, "end"], frame: environmentFrame(b, heading) });
    }
  }
  const ground = prepareGroundRule(rule);
  for (const bed of rule.beds)
    for (const p of bed.polygon) {
      const expected: number = bed.height.originHeight + bed.height.slopeX * p.x + bed.height.slopeZ * p.z;
      const actual: number = ground.height(p.x, p.z);
      if (Math.abs(expected - actual) > 32 * Number.EPSILON * Math.max(1, Math.abs(expected), Math.abs(actual)))
        throw new RangeError(`Conflicting terrain grades at ${p.x}, ${p.z} differ by ${actual - expected} metres`);
    }
  for (const point of terrain.amenities ?? []) {
    const px: number = x + point.at.x;
    const pz: number = z + point.at.z;
    anchors.push({ path: [id, "amenities", point.id],
      frame: environmentFrame({ x: px, y: ground.height(px, pz), z: pz }, point.heading) });
  }
  const patches = surfaces.map((surface) => environmentPatch(entry, entry, {
    id: surface.name, polygon: surface.ring, holes: surface.holes, height: rule,
    kind: "floor", ...(surface.finish.material ? { material: surface.finish.material } : {}),
  }, environmentFrame(), surface.walkable, surface.name !== "ground"));
  return { patches, anchors };

  function grade(
    polygon: IAutoMovieVector3[], spec: IAutoMovieEnvironmentGrade,
    height: IAutoMovieHeightRule.IPlane, margin: number = 0,
  ): void {
    if (!(spec.cut > 0 && spec.fill > 0)) throw new RangeError("Expected positive cut and fill slopes");
    rule.beds.push({ polygon: polygon.map((p) => ({ x: p.x, z: p.z })), height, cut: spec.cut, fill: spec.fill,
      margin: spec.margin ?? (spec.shoulder === undefined ? margin : spec.shoulder / 2) });
  }

  function add(name: string, outline: IAutoMovieEnvironmentOutline, finish: IAutoMovieEnvironmentFinish, walkable: boolean) {
    const area = environmentOutline(outline, frame);
    surfaces.push({ name, ring: area.boundary, holes: area.holes, finish, walkable });
    return area;
  }
}
