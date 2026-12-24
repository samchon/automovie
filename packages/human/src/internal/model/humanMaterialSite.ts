import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import { regionSurfaceRay } from "../humanoid-surfaces/regionSurfaceRay";
import { materialSiteFailure } from "./materialSiteFailure";
import type { materialSiteMesh } from "./materialSiteMesh";
import { palmSupport } from "./palmSupport";
import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";

type Site = IAutoMovieCompilerModel.ISite["site"];
type Point = IAutoMovieVector3;
type Frame = IAutoMovieModelProducts.ISite;
type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

const down: Point = { x: 0, y: -1, z: 0 };
const forward: Point = { x: 0, y: 0, z: 1 };
// Grant, Habes and Steward (1992), 50 mm power-grip handle, radius in metres.
const gripRadius: number = 0.025;
const regions: Readonly<Partial<Record<Site, IAutoMovieHumanSurfaceRegions.IDefinition>>> =
  HUMANOID_SURFACE_REGION_TABLE;

/** Read the outer exit, even when the ray crosses more than one convex band. */
export function humanMaterialSite(
  site: Site,
  surface: ReturnType<typeof materialSiteMesh>,
): Result<Frame> {
  if (!surface.success) return surface;
  if ("point" in surface.value)
    return { success: true, value: { ...surface.value, normal: { ...down }, forward: { ...forward } } };
  const { bone, origin, toward, mesh } = surface.value;
  try {
    const axis = unit(V.subtract(toward, origin));
    if (site === "fistLeft" || site === "fistRight") {
      // Continue the third metacarpal through the measured knuckle.
      const radius = surface.value.knuckleRadius;
      if (!radius) throw new Error("Missing middle knuckle radius.");
      return {
        success: true,
        value: {
          bone,
          point: V.addScaled(V.subtract(toward, origin), axis, radius),
          normal: axis,
          forward: tangent(down, axis),
        },
      };
    }
    if (site === "back") {
      const positions = mesh.positions;
      let top: number = -Infinity;
      let bottom: number = Infinity;
      let rear: number = Infinity;
      for (let i = 0; i < positions.length; i += 3) {
        top = Math.max(top, positions[i + 1]!);
        bottom = Math.min(bottom, positions[i + 1]!);
        rear = Math.min(rear, positions[i + 2]!);
      }
      return {
        success: true,
        value: {
          bone,
          point: {
            x: 0,
            y: (top + bottom) * 0.5 - origin.y,
            z: rear - origin.z,
          },
          normal: { x: 0, y: 0, z: -1 },
          forward: { x: 0, y: 1, z: 0 },
        },
      };
    }
    const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
      mesh,
      "linear",
    );
    if (site === "gripLeft" || site === "gripRight") {
      // The middle knuckle can lie on the tilted end cap. Starting there
      // rounds a zero crossing behind the ray. The first hit from below
      // is the same outer palmar exit without collecting and sorting hits.
      const positions = mesh.positions;
      let bottom: number = Infinity;
      for (let i = 1; i < positions.length; i += 3)
        bottom = Math.min(bottom, positions[i]!);
      const distance: number | null = caster.nearest(
        [toward.x, bottom, toward.z],
        [0, 1, 0],
        Infinity,
      );
      if (distance === null) throw new Error(`Ray misses ${bone} for ${site}.`);
      const point: Point = {
        x: toward.x,
        y: bottom + distance - gripRadius,
        z: toward.z,
      };
      return {
        success: true,
        value: {
          bone,
          point: V.subtract(point, origin),
          normal: { ...down },
          forward: { ...forward },
        },
      };
    }
    function exit(start: Point, direction: Point) {
      const hit = caster.allHits([start.x, start.y, start.z], [direction.x, direction.y, direction.z], Infinity).at(
        -1,
      );
      if (!hit) throw new Error(`Ray misses ${bone} for ${site}.`);
      return {
        point: V.addScaled(start, direction, hit.distance),
        triangle: hit.triangle,
      };
    }
    const region = regions[site];
    if (region || site.startsWith("palm")) {
      let start: Point;
      let direction: Point;
      let reference: Point = axis;
      if (!mesh.indices) throw new Error("Missing indexed material surface.");
      if (!region) {
        start = V.prepareLerp(origin, toward)(0.5);
        direction = down;
      } else {
        const endpoint: string = bone === "head" || bone === "hips"
          ? "centre"
          : site === "shoulderLeft"
            ? "leftUpperArm"
            : site === "shoulderRight"
              ? "rightUpperArm"
              : bone === "chest"
                ? "neck"
                : bone === "leftLowerArm"
                  ? "leftHand"
                  : bone === "rightLowerArm"
                    ? "rightHand"
                    : bone === "leftLowerLeg"
                      ? "leftFoot"
                      : bone === "rightLowerLeg"
                        ? "rightFoot"
                        : bone === "leftUpperArm"
                          ? "leftLowerArm"
                          : bone === "rightUpperArm"
                            ? "rightLowerArm"
                            : bone === "neck"
                              ? "head"
                              : bone === "leftHand"
                                ? "leftMiddleProximal"
                                : bone === "rightHand"
                                  ? "rightMiddleProximal"
                                  : bone === "spine"
                                    ? "chest"
                                    : bone === "leftUpperLeg"
                                      ? "leftLowerLeg"
                                      : "rightLowerLeg";
        if (!region || region.station.bone !== bone ||
            region.station.toward !== endpoint)
          throw new Error(`Missing ${bone}-to-${endpoint} station for ${site}.`);
        let end = toward;
        if (endpoint === "leftUpperArm" || endpoint === "rightUpperArm") {
          if (!surface.value.shoulders)
            throw new Error("Missing shoulder stations.");
          end = surface.value.shoulders[endpoint];
          reference = forward;
        }
        if (region.station.type === "level") {
          const height = surface.value.height;
          if (!height)
            throw new Error("Missing stature for the costal margin.");
          const y = height.floor +
            region.station.level * (height.crown -
            height.floor);
          const share = (y - origin.y) / (end.y - origin.y);
          if (!(share >= 0 &&
            share <= 1))
            throw new Error("Costal margin outside the lumbar span.");
          start = V.prepareLerp(origin, end)(share);
        } else if (endpoint === "centre") {
          if (!surface.value.centre)
            throw new Error("Missing measured carrier centre.");
          start = surface.value.centre;
          if (site === "crown") reference = forward;
        } else start = V.prepareLerp(origin, end)(region.station.share);
        direction = unit(region.direction);
      }
      const ray = regionSurfaceRay(
        site,
        start,
        direction,
        (o, d) => exit(o, d).point,
      );
      const hit = exit(ray.origin, ray.direction);
      // The station defines the ray. The sloped facet defines the contact plane.
      // Trimesh b185452cfbb1 ray/ray_triangle.py:232-290 retains the triangle
      // with each forward crossing. See tests/test_ray_upstream.py:35-54.
      const indices = mesh.indices;
      const vertex = (corner: number): Point => {
        const i = 3 * indices[3 * hit.triangle + corner]!;
        return {
          x: mesh.positions[i]!,
          y: mesh.positions[i + 1]!,
          z: mesh.positions[i + 2]!,
        };
      };
      const a = vertex(0);
      const normal = unit(
        V.cross(V.subtract(vertex(1), a), V.subtract(vertex(2), a)),
      );
      if (!(V.dot(normal, ray.direction) >
        0))
        throw new Error(`No outward exit for ${site}.`);
      const thumb = surface.value.thumb;
      if (
        thumb &&
        V.dot(V.subtract(thumb.centre, hit.point), normal) + thumb.radius > 0
      ) {
        const bearing = palmSupport(
          mesh.positions,
          indices,
          thumb,
          axis,
          start,
          normal,
        );
        return {
          success: true,
          value: {
            bone,
            point: V.subtract(bearing.point, origin),
            normal: bearing.normal,
            forward: tangent(reference, bearing.normal),
          },
        };
      }
      return {
        success: true,
        value: {
          bone,
          point: V.subtract(hit.point, origin),
          normal,
          forward: tangent(reference, normal),
        },
      };
    }
    const tip = site.includes("Tip");
    const normal = tip ? axis : tangent(down, axis);
    const point = exit(
      tip ? origin : V.prepareLerp(origin, toward)(0.5),
      normal,
    ).point;
    return {
      success: true,
      value: {
        bone,
        point: V.subtract(point, origin),
        normal,
        forward: tangent(tip ? down : axis, normal),
      },
    };
  } catch (error) {
    return materialSiteFailure(bone, error);
  }
}

function tangent(axis: Point, normal: Point): Point {
  return unit(V.addScaled(axis, normal, -V.dot(axis, normal)));
}

function unit(v: Point): Point {
  const length = V.length(v);
  // Detects degenerate or overflowing material axis length.
  if (length <= 0 || length === Infinity)
    throw new Error("Degenerate material axis.");
  return V.scale(v, 1 / length);
}
