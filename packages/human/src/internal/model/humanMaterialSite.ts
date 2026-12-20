import { AutoMovieCoreKinematics } from "@automovie/core";
import {
  AutoMovieGeometryHumanoidRings,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanObservationFrame } from "./humanObservationFrame";
import { humanPolygonMesh } from "./humanPolygonMesh";

type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];
type Observation = IAutoMovieHumanInput.IObservation;
type Bone = IAutoMovieResolveHumanoidRingModules.IBone;
type Point = IAutoMovieVector3;
type Frame = IAutoMovieModelProducts.IHumanoidSite;
type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

const down: Point = { x: 0, y: -1, z: 0 };
const forward: Point = { x: 0, y: 0, z: 1 };

/** Keep the opposite hand and unrelated finger sections out of the read. */
export function materialSiteInput(site: Site, observations: readonly Observation[]) {
  if (site === "sternum") {
    const names = ["chest", "neck", "head", "leftUpperArm", "rightUpperArm"];
    return {
      bone: "chest" as const, names,
      observations: observations.filter((item) => item.posture === "T" && names.includes(item.joint)),
    };
  }
  const side = site.endsWith("Left") ? "left" : "right";
  const digit = /^(thumb|index|middle|ring|little)(Pad|Tip)(Left|Right)$/.exec(site)?.[1];
  const name = digit ? digit[0]!.toUpperCase() + digit.slice(1) + "Distal" : "Hand";
  const bone = (side + name) as AutoMovieHumanoidBone;
  const names = digit ? [bone] : [bone, ...["Index", "Middle", "Ring", "Little"].map(
    (finger) => side + finger + "Proximal",
  )];
  return {
    bone, names,
    observations: observations.filter((item) => item.posture === "T" && names.includes(item.joint)),
  };
}

/** One module in the same canonical coordinates and winding as model.polygon. */
export function materialSiteMesh(input: ReturnType<typeof materialSiteInput>): Result<{
  bone: AutoMovieHumanoidBone;
  origin: Point;
  toward: Point;
  mesh: ReturnType<typeof humanPolygonMesh>;
}> {
  const { bone, names, observations } = input;
  try {
    const bones: Bone[] = [];
    for (const name of names) {
      const selected = observations.filter((item) => item.joint === name);
      const item = selected[0];
      if (!item || selected.length !== 1 || !item.source.trim())
        throw new Error(`Expected one attributed T observation for ${name}.`);
      const frame = humanObservationFrame(item.frame);
      if (!frame) throw new Error(`Unknown observation frame on ${name}.`);
      const unit = frame.unitsPerMetre;
      const convert = (p: Point): [number, number, number] => {
        if (!Number.isFinite(Math.hypot(p.x, p.y, p.z))) throw new Error(`Invalid point on ${name}.`);
        return frame.ring(p);
      };
      if (!(item.radius && item.radius > 0 && Number.isFinite(item.radius)))
        throw new Error(`Missing positive T radius on ${name}.`);
      if (name.endsWith("Hand") && !(item.wristRadius && item.wristRadius > 0 && Number.isFinite(item.wristRadius)))
        throw new Error(`Missing positive T wrist radius on ${name}.`);
      if (name.endsWith("Distal") && !item.toward) throw new Error(`Missing tip on ${name}.`);
      const section = name === "chest" ? item.section : undefined;
      if (name === "chest" && (!section || !(section.depth > 0 && section.breadth > 0) ||
          !Number.isFinite(section.depth) || !Number.isFinite(section.breadth) ||
          (section.height !== undefined && !Number.isFinite(section.height))))
        throw new Error("Missing or invalid measured T chest section.");
      bones.push({
        ...(section ? { section: {
          depth: section.depth / unit, breadth: section.breadth / unit,
          ...(section.height === undefined ? {} : { height: section.height / unit }),
        } } : {}),
        bone: name, parent: name === bone || bone === "chest" ? null : bone,
        position: convert(item.center), radius: item.radius / unit,
        tip: name.endsWith("Distal") ? convert(item.toward!) : null,
        ...(name.endsWith("Hand") ? { wristRadius: item.wristRadius! / unit } : {}),
      });
    }
    const selected = AutoMovieGeometryHumanoidRings.resolve(bones, bone).find((item) => item.bone === bone);
    if (!selected) throw new Error(`Missing surface for ${bone}.`);
    const point = ([z, y, x]: readonly number[]): Point => ({ x: x!, y: y!, z: z! });
    const origin = point(bones[0]!.position);
    const toward = point(bones[0]!.tip ?? bones.find((row) => bone === "chest" ? row.bone === "neck" : row.bone.endsWith("MiddleProximal"))!.position);
    return { success: true, value: { bone, origin, toward, mesh: humanPolygonMesh(selected) } };
  } catch (error) {
    return failure(bone, error);
  }
}

/** Read the outer exit, even when the ray crosses more than one convex band. */
export function humanMaterialSite(site: Site, surface: ReturnType<typeof materialSiteMesh>): Result<Frame> {
  if (!surface.success) return surface;
  const { bone, origin, toward, mesh } = surface.value;
  try {
    const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh, "linear");
    function exit(start: Point, direction: Point) {
      const hit = caster.allHits([start.x, start.y, start.z], [direction.x, direction.y, direction.z], Infinity).at(-1);
      if (!hit) throw new Error(`Ray misses ${bone} for ${site}.`);
      return { point: V.addScaled(start, direction, hit.distance), triangle: hit.triangle };
    }
    const axis = unit(V.subtract(toward, origin));
    if (site === "sternum" || site.startsWith("palm")) {
      let start: Point;
      let direction: Point;
      if (!mesh.indices) throw new Error("Missing indexed material surface.");
      if (site === "sternum") {
        const sternum = AutoMovieGeometryKinematicsOperations.HUMANOID_SURFACE_REGION_LIST.find(
          (row) => row.region === site,
        )?.definition;
        if (!sternum || sternum.station.type !== "station" || sternum.station.bone !== bone ||
            sternum.station.toward !== "neck")
          throw new Error("Missing chest-to-neck sternum station or indexed surface.");
        start = V.prepareLerp(origin, toward)(sternum.station.share);
        direction = unit(sternum.direction);
      } else {
        start = V.prepareLerp(origin, toward)(0.5);
        direction = down;
      }
      const hit = exit(start, direction);
      // The station defines the ray. The sloped facet defines the contact plane.
      const indices = mesh.indices;
      const vertex = (corner: number): Point => {
        const i = 3 * indices[3 * hit.triangle + corner]!;
        return { x: mesh.positions[i]!, y: mesh.positions[i + 1]!, z: mesh.positions[i + 2]! };
      };
      const a = vertex(0);
      const normal = unit(V.cross(V.subtract(vertex(1), a), V.subtract(vertex(2), a)));
      if (!(V.dot(normal, direction) > 0)) throw new Error(`No outward exit for ${site}.`);
      return { success: true, value: {
        bone, point: V.subtract(hit.point, origin), normal, forward: tangent(axis, normal),
      } };
    }
    const middle = V.prepareLerp(origin, toward)(0.5);
    const grip = site.startsWith("grip");
    const tip = site.includes("Tip");
    const normal = tip ? axis : site.startsWith("handBack") ? V.scale(down, -1) :
      site.includes("Pad") ? tangent(down, axis) : down;
    const hit = exit(grip ? toward : tip ? origin : middle, normal).point;
    const point = grip ? V.addScaled(hit, normal, AutoMovieCoreKinematics.HUMANOID_GRIP_RADIUS) : hit;
    return { success: true, value: {
      bone, point: V.subtract(point, origin), normal,
      forward: tangent(grip ? forward : tip ? down : axis, normal),
    } };
  } catch (error) {
    return failure(bone, error);
  }
}

function tangent(axis: Point, normal: Point): Point {
  return unit(V.addScaled(axis, normal, -V.dot(axis, normal)));
}

function unit(v: Point): Point {
  const length = V.length(v);
  if (!(length > 0 && Number.isFinite(length))) throw new Error("Degenerate material axis.");
  return V.scale(v, 1 / length);
}

function failure(bone: string, error: unknown): Result<never> {
  return { success: false, value: null, errors: [humanFinding(
    "human.humanoidSite", "unsupported", ["observations"], "a measured T surface on " + bone,
    error instanceof Error ? error.message : "Unavailable material frame.",
  )] };
}
