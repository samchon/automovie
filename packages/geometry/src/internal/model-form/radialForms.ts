import type {
  IAutoMovieModelShapeDome, IAutoMovieModelShapeEllipsoid, IAutoMovieModelShapeRing,
  IAutoMovieModelShapeTorus, IAutoMovieModelShapeTube, IAutoMovieProfilePoint, IAutoMovieVector3,
} from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import type { IModelForm } from "./IModelForm";
import { betweenForm } from "./betweenForm";
import { convexForm } from "./convexForm";
import { radialDirections } from "./radialDirections";

// OpenJSCAD 4375468d31b1 packages/modeling/src/primitives/ellipsoid.js:44-92
// and ellipsoid.test.js:18. Manifold 84d02588223e src/constructors.cpp:307-440.
// A sector owns both radial end planes. Never fill the empty central hole.
export function radialForms(
  shape: IAutoMovieModelShapeDome | IAutoMovieModelShapeEllipsoid | IAutoMovieModelShapeRing |
    IAutoMovieModelShapeTube | IAutoMovieModelShapeTorus,
): IModelForm[] {
  const result: IModelForm[] = [];
  const segments: number | undefined = "longitudes" in shape ? shape.longitudes : shape.segments;
  if (segments === undefined) throw new RangeError("Specify a segment count without a position refinement bound");
  const directions: IAutoMovieProfilePoint[] = radialDirections(segments, shape.arc,
    "radii" in shape && typeof shape.radii === "string" ? shape.radii : "vertex");
  const full: boolean = directions.length === segments;
  switch (shape.type) {
    case "tube": {
      if (segments < 3 || shape.stations.length < 2) throw new RangeError("A tube needs stations and three sectors");
      for (const station of shape.stations)
        if (!((station.inner ?? 0) >= 0 && station.outer >= (station.inner ?? 0)))
          throw new RangeError("Inner radius exceeds tube wall");
      for (let i: number = 1; i < shape.stations.length; ++i) {
        const a = shape.stations[i - 1]!;
        const b = shape.stations[i]!;
        if (!(a.y < b.y)) throw new RangeError("Tube station heights must increase");
        if (full && !a.inner && !b.inner) {
          const cloud: IAutoMovieVector3[] = [];
          for (const p of [a, b]) {
            if (!p.outer) cloud.push({ x: 0, y: p.y, z: 0 });
            else for (const d of directions) cloud.push(place(d, p.outer, p.y));
          }
          result.push(convexForm(cloud));
        } else sectors([
          { x: a.inner ?? 0, y: a.y }, { x: a.outer, y: a.y },
          { x: b.outer, y: b.y }, { x: b.inner ?? 0, y: b.y },
        ]);
      }
      break;
    }
    case "ring": {
      const error: string | null = planarRingFailure(shape.profile, "ring");
      if (error) throw new RangeError(error);
      let sign: number = 0;
      for (const [i, p] of shape.profile.entries()) {
        const n: number = shape.profile.length;
        const corner: number = Math.sign(planarCross(p, shape.profile[(i + 1) % n]!, shape.profile[(i + 2) % n]!));
        if (p.x < 0 || corner * sign < 0) throw new RangeError("A ring needs a convex nonnegative radial profile");
        if (corner) sign = corner;
      }
      sectors(shape.profile);
      break;
    }
    case "torus": {
      if (!(shape.radius > shape.tube && shape.tube > 0) || shape.winds?.after?.length)
        throw new RangeError("Check torus radii and the lengths already spent");
      const turns: number = shape.winds?.turns ?? 1;
      if (!Number.isSafeInteger(turns) || turns < 1 || turns * segments > 0xffffffff)
        throw new RangeError("Invalid coil count");
      const profile: IAutoMovieProfilePoint[] | undefined = shape.sides === undefined
        ? undefined : radialDirections(shape.sides);
      let spent: number = 0;
      for (let turn: number = 0; turn < turns; ++turn) {
        const y: number = turn * 2 * shape.tube;
        for (let i: number = 0; i < segments; ++i) {
          const a: IAutoMovieVector3 = place(directions[i]!, shape.radius, y);
          const b: IAutoMovieVector3 = place(directions[(i + 1) % directions.length]!, shape.radius, y);
          spent += Math.hypot(b.x - a.x, b.z - a.z);
          if (!profile) result.push(betweenForm(a, b, shape.tube, shape.round));
        }
        if (profile) sectors(profile.map((p: IAutoMovieProfilePoint): IAutoMovieProfilePoint => ({
          x: shape.radius + p.x * shape.tube, y: y + p.y * shape.tube,
        })));
      }
      if (shape.winds && spent > shape.winds.length) throw new RangeError("Coil exceeds available length");
      break;
    }
    case "ellipsoid":
    case "dome": {
      const { x, y, z } = shape.radii;
      const { from, to } = shape.type === "dome" ? shape.latitude : { from: -90, to: 90 };
      const rows: number = shape.latitudes;
      if (!(Math.min(x, y, z) > 0 && from >= -90 && to <= 90 && from < to &&
        Number.isSafeInteger(rows) && rows >= (shape.type === "dome" ? 1 : 2) &&
        (rows + 1) * directions.length * 3 <= 0xffffffff))
        throw new RangeError("Invalid ellipsoid dimensions or latitudes");
      if (shape.type === "ellipsoid" && shape.arc && !full && shape.arc.to - shape.arc.from > 180)
        throw new RangeError("A partial ellipsoid cannot be more than half a turn");
      const rowsOfPoints: IAutoMovieVector3[][] = [];
      for (let j: number = 0; j <= rows; ++j) {
        const angle: number = from + (to - from) * (j / rows);
        const radial: number = Math.abs(angle) === 90 ? 0 : Math.cos(angle * Math.PI / 180);
        const height: number = y * Math.sin(angle * Math.PI / 180);
        rowsOfPoints.push(directions.map((p: IAutoMovieProfilePoint): IAutoMovieVector3 => ({
          x: p.x * x * radial, y: height, z: p.y * z * radial,
        })));
      }
      if (shape.type === "ellipsoid") return [convexForm(rowsOfPoints.flat())];
      const half: number = (to - from) * Math.PI / (360 * rows);
      const sector: number = ((shape.arc?.to ?? 360) - (shape.arc?.from ?? 0)) * Math.PI / (360 * segments);
      const apothem: number = Math.cos(half) * Math.cos(sector);
      const outer: number = shape.touch === "face" ? 1 / apothem : 1;
      const inner: number = outer - shape.wall / (Math.min(x, y, z) * apothem);
      if (!(inner > 0 && inner < outer)) throw new RangeError("Dome wall exceeds the inner clearance");
      for (let j: number = 0; j < rows; ++j)
        for (let i: number = 0; i < segments; ++i) {
          const corners: IAutoMovieVector3[] = [];
          for (const line of [rowsOfPoints[j]!, rowsOfPoints[j + 1]!])
            for (const k of [i, (i + 1) % directions.length])
              for (const r of [outer, inner]) {
                const p: IAutoMovieVector3 = line[k]!;
                corners.push({ x: p.x * r, y: p.y * r, z: p.z * r });
              }
          result.push(convexForm(corners));
        }
      break;
    }
  }
  return result;

  function sectors(profile: readonly IAutoMovieProfilePoint[]): void {
    for (let i: number = 0; i < directions.length - (full ? 0 : 1); ++i) {
      const points: IAutoMovieVector3[] = [];
      for (const p of profile) {
        points.push(place(directions[i]!, p.x, p.y));
        if (p.x) points.push(place(directions[(i + 1) % directions.length]!, p.x, p.y));
      }
      result.push(convexForm(points));
    }
  }

  function place(d: IAutoMovieProfilePoint, radius: number, y: number): IAutoMovieVector3 {
    return { x: d.x * radius, y, z: d.y * radius };
  }
}
