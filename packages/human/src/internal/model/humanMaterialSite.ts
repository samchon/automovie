import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanoidSurfaceRegions,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { materialSiteFailure } from "./materialSiteFailure";
import { chestSite } from "./chestSite";
import { headSite } from "./headSite";
import { thighSite } from "./thighSite";
import type { materialSiteMesh } from "./materialSiteMesh";

type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];
type Point = IAutoMovieVector3;
type Frame = IAutoMovieModelProducts.IHumanoidSite;
type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

const down: Point = { x: 0, y: -1, z: 0 };
const forward: Point = { x: 0, y: 0, z: 1 };
// Grant, Habes and Steward (1992), 50 mm power-grip handle, radius in metres.
const gripRadius: number = 0.025;

/** Read the outer exit, even when the ray crosses more than one convex band. */
export function humanMaterialSite(site: Site, surface: ReturnType<typeof materialSiteMesh>): Result<Frame> {
  if (!surface.success) return surface;
  if (surface.value.bone === "hips")
    return { success: true, value: { ...surface.value, normal: { ...down }, forward: { ...forward } } };
  const { bone, origin, toward, mesh } = surface.value;
  try {
    const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh, "linear");
    if (site === "gripLeft" || site === "gripRight") {
      // The middle knuckle can lie on the tilted end cap. Starting there
      // rounds a zero crossing behind the ray. The first hit from below
      // is the same outer palmar exit without collecting and sorting hits.
      const positions = mesh.positions;
      let bottom: number = Infinity;
      for (let i = 1; i < positions.length; i += 3) bottom = Math.min(bottom, positions[i]!);
      const distance: number | null = caster.nearest([toward.x, bottom, toward.z], [0, 1, 0], Infinity);
      if (distance === null) throw new Error(`Ray misses ${bone} for ${site}.`);
      const point: Point = { x: toward.x, y: bottom + distance - gripRadius, z: toward.z };
      return { success: true, value: {
        bone, point: V.subtract(point, origin), normal: { ...down }, forward: { ...forward },
      } };
    }
    function exit(start: Point, direction: Point) {
      const hit = caster.allHits([start.x, start.y, start.z], [direction.x, direction.y, direction.z], Infinity).at(-1);
      if (!hit) throw new Error(`Ray misses ${bone} for ${site}.`);
      return { point: V.addScaled(start, direction, hit.distance), triangle: hit.triangle };
    }
    const axis = unit(V.subtract(toward, origin));
    if (headSite(site) || chestSite(site) || thighSite(site) || site === "abdomen" || site === "lowerBack" ||
        site === "elbowLeft" || site === "elbowRight" ||
        site === "wristLeft" || site === "wristRight" ||
        site === "forearmLeft" || site === "forearmRight" ||
        site === "kneeLeft" || site === "kneeRight" || site === "palmLeft" || site === "palmRight") {
      let start: Point;
      let direction: Point;
      let reference: Point = axis;
      if (!mesh.indices) throw new Error("Missing indexed material surface.");
      if (site === "palmLeft" || site === "palmRight") {
        start = V.prepareLerp(origin, toward)(0.5);
        direction = down;
      } else {
        const region: IAutoMovieHumanoidSurfaceRegions.IDefinition | undefined =
          AutoMovieGeometryKinematicsOperations.HUMANOID_SURFACE_REGION_TABLE[site];
        const endpoint: string = bone === "head" ? "centre" : site === "shoulderLeft" ? "leftUpperArm" :
          site === "shoulderRight" ? "rightUpperArm" : bone === "chest" ? "neck" :
          bone === "leftLowerArm" ? "leftHand" : bone === "rightLowerArm" ? "rightHand" :
          site === "kneeLeft" ? "leftFoot" : site === "kneeRight" ? "rightFoot" :
          bone === "spine" ? "chest" : bone === "leftUpperLeg" ? "leftLowerLeg" : "rightLowerLeg";
        if (!region || region.station.type !== "station" || region.station.bone !== bone ||
            region.station.toward !== endpoint)
          throw new Error(`Missing ${bone}-to-${endpoint} station for ${site}.`);
        let end = toward;
        if (endpoint === "leftUpperArm" || endpoint === "rightUpperArm") {
          if (!surface.value.shoulders) throw new Error("Missing shoulder stations.");
          end = surface.value.shoulders[endpoint];
          reference = forward;
        }
        if (endpoint === "centre") {
          if (!surface.value.centre) throw new Error("Missing measured head centre.");
          start = surface.value.centre;
        } else start = V.prepareLerp(origin, end)(region.station.share);
        direction = unit(region.direction);
      }
      const hit = exit(start, direction);
      // The station defines the ray. The sloped facet defines the contact plane.
      // Trimesh b185452cfbb1 ray/ray_triangle.py:232-290 retains the triangle
      // with each forward crossing. See tests/test_ray_upstream.py:35-54.
      const indices = mesh.indices;
      const vertex = (corner: number): Point => {
        const i = 3 * indices[3 * hit.triangle + corner]!;
        return { x: mesh.positions[i]!, y: mesh.positions[i + 1]!, z: mesh.positions[i + 2]! };
      };
      const a = vertex(0);
      const normal = unit(V.cross(V.subtract(vertex(1), a), V.subtract(vertex(2), a)));
      if (!(V.dot(normal, direction) > 0)) throw new Error(`No outward exit for ${site}.`);
      return { success: true, value: {
        bone, point: V.subtract(hit.point, origin), normal, forward: tangent(reference, normal),
      } };
    }
    const tip = site.includes("Tip");
    const normal = tip ? axis : site.startsWith("handBack") ? V.scale(down, -1) :
      site.includes("Pad") ? tangent(down, axis) : down;
    const point = exit(tip ? origin : V.prepareLerp(origin, toward)(0.5), normal).point;
    return { success: true, value: {
      bone, point: V.subtract(point, origin), normal,
      forward: tangent(tip ? down : axis, normal),
    } };
  } catch (error) {
    return materialSiteFailure(bone, error);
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
