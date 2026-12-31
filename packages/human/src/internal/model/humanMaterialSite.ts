import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanSurfaceStation } from "../humanoid-surfaces/humanSurfaceStation";
import { regionSurfaceRay } from "../humanoid-surfaces/regionSurfaceRay";
import { HUMAN_MATERIAL_SITES } from "./HUMAN_MATERIAL_SITES";
import type { HumanMaterialSiteSpec } from "./HumanMaterialSiteSpec";
import { materialSiteFailure } from "./materialSiteFailure";
import type { materialSiteMesh } from "./materialSiteMesh";
import { palmSupport } from "./palmSupport";

type Site = IAutoMovieCompilerModel.ISite["site"];
type Point = IAutoMovieVector3;
type Frame = IAutoMovieModelProducts.ISite;
type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

const down: Point = { x: 0, y: -1, z: 0 };
const forward: Point = { x: 0, y: 0, z: 1 };
/**
 * Read the outer exit, even when the ray crosses more than one convex band.
 *
 * @reference [trimesh](https://github.com/mikedh/trimesh): the triangle kept with a
 * ray's hit
 */
export function humanMaterialSite(
  site: Site,
  surface: ReturnType<typeof materialSiteMesh>,
): Result<Frame> {
  if (!surface.success) return surface;
  if ("point" in surface.value)
    return { success: true, value: { ...surface.value, normal: { ...down }, forward: { ...forward } } };
  const { bone, origin, toward, mesh } = surface.value;
  try {
    const spec: HumanMaterialSiteSpec | undefined = HUMAN_MATERIAL_SITES[site];
    if (!spec) throw new Error(`Unknown material site ${site}.`);
    const axis = unit(AutoMovieGeometryVector3.subtract(toward, origin));
    if (spec.kind === "knuckle") {
      // Continue the third metacarpal through the measured knuckle.
      const radius = surface.value.knuckleRadius;
      if (!radius) throw new Error("Missing middle knuckle radius.");
      return {
        success: true,
        value: {
          bone,
          point: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.subtract(toward, origin), axis, radius),
          normal: axis,
          forward: tangent(down, axis),
        },
      };
    }
    if (spec.kind === "rearMidpoint") {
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
    if (spec.kind === "grip") {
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
        y: bottom + distance - spec.clearance,
        z: toward.z,
      };
      return {
        success: true,
        value: {
          bone,
          point: AutoMovieGeometryVector3.subtract(point, origin),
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
        point: AutoMovieGeometryVector3.addScaled(start, direction, hit.distance),
        triangle: hit.triangle,
      };
    }
    if (spec.kind === "region" || spec.kind === "palm") {
      if (!mesh.indices) throw new Error("Missing indexed material surface.");
      let start: Point = AutoMovieGeometryVector3.prepareLerp(origin, toward)(0.5);
      let ray: { origin: Point; direction: Point } = {
        origin: start,
        direction: down,
      };
      if (spec.kind === "region") {
        const { region } = spec;
        const { station } = region;
        const end: Point | undefined = surface.value.ends[station.toward];
        if (station.bone !== bone || !end)
          throw new Error(`Missing ${station.bone}-to-${station.toward} station for ${site}.`);
        const { height, depth } = surface.value;
        start = station.toward === "centre" ? end : humanSurfaceStation(
          station, origin, end,
          station.type === "level" && height
            ? height.floor + station.level * (height.crown - height.floor)
            : undefined,
          depth,
        );
        ray = regionSurfaceRay(
          { ...region, direction: unit(region.direction) },
          start,
          (o, d) => exit(o, d).point,
        );
      }
      const reference: Point = Math.abs(AutoMovieGeometryVector3.dot(axis, ray.direction)) > axial
        ? forward
        : axis;
      const hit = exit(ray.origin, ray.direction);
      // The station defines the ray. The sloped facet defines the contact plane. The
      // triangle is retained with each forward crossing, as Trimesh does.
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
        AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(vertex(1), a), AutoMovieGeometryVector3.subtract(vertex(2), a)),
      );
      if (!(AutoMovieGeometryVector3.dot(normal, ray.direction) >
        0))
        throw new Error(`No outward exit for ${site}.`);
      const thumb = surface.value.thumb;
      if (
        thumb &&
        AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(thumb.centre, hit.point), normal) + thumb.radius > 0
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
            point: AutoMovieGeometryVector3.subtract(bearing.point, origin),
            normal: bearing.normal,
            forward: tangent(reference, bearing.normal),
          },
        };
      }
      return {
        success: true,
        value: {
          bone,
          point: AutoMovieGeometryVector3.subtract(hit.point, origin),
          normal,
          forward: tangent(reference, normal),
        },
      };
    }
    if (spec.kind === "digit") {
      const tip: boolean = spec.tip;
      const normal = tip ? axis : tangent(down, axis);
      const point = exit(
        tip ? origin : AutoMovieGeometryVector3.prepareLerp(origin, toward)(0.5),
        normal,
      ).point;
      return {
        success: true,
        value: {
          bone,
          point: AutoMovieGeometryVector3.subtract(point, origin),
          normal,
          forward: tangent(tip ? down : axis, normal),
        },
      };
    }
    throw new Error(`Unsupported material site rule for ${site}.`);
  } catch (error) {
    return materialSiteFailure(bone, error);
  }
}

/**
 * Cosine between a ray and the bone above which the bone points out of the surface and tells no
 * direction along it, as at the crown and on top of the shoulders. Such a site looks ahead.
 */
const axial: number = 0.9;

function tangent(axis: Point, normal: Point): Point {
  return unit(AutoMovieGeometryVector3.addScaled(axis, normal, -AutoMovieGeometryVector3.dot(axis, normal)));
}

function unit(v: Point): Point {
  const length = AutoMovieGeometryVector3.length(v);
  // Detects degenerate or overflowing material axis length.
  if (length <= 0 || length === Infinity)
    throw new Error("Degenerate material axis.");
  return AutoMovieGeometryVector3.scale(v, 1 / length);
}
