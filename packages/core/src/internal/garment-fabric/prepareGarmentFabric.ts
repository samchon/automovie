import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { prepareSoftBodyDihedralAngle } from "../soft-body-bending/prepareSoftBodyDihedralAngle";
import { prepareSoftBodyDihedralGradient } from "../soft-body-bending/prepareSoftBodyDihedralGradient";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricElement } from "./IFabricElement";
import type { IFabricSide } from "./IFabricSide";
import { fabricCantilever } from "./fabricCantilever";
import { measureFabric } from "./measureFabric";
import { stepFabricCoupon } from "./stepFabricCoupon";
import { validateGarmentFabric } from "./validateGarmentFabric";

export function prepareGarmentFabric(
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  fabric: IAutoMovieGarmentFabric,
): Fabric.Result<Fabric.IPrepared> {
  const errors: IAutoMovieGeometryError[] = validateGarmentFabric(fabric);
  function reject(path: string, reason: string, value: unknown): void {
    errors.push(...refuseGeometry("measurement", reason, { path, value }).errors);
  }
  const grains: Map<string, IAutoMovieVector2> = new Map();
  for (const { id, grain } of pattern.panels) {
    const norm: number = Math.hypot(grain.x, grain.y);
    if (!id || grains.has(id) || !(norm > 0 && Number.isFinite(norm)))
      reject(`panels[${id}].grain`, "Invalid panel or grain direction", grain);
    else grains.set(id, { x: grain.x / norm, y: grain.y / norm });
  }
  const { flat, indices, particles, panels } = topology;
  const count: number = topology.masses.length;
  if (!indices.length || indices.length % 3 || flat.length !== particles.length ||
      flat.length !== panels.length)
    reject("topology", "Incomplete triangle charts", indices.length);
  const elements: IFabricElement[] = [];
  const bends: IFabricBend[] = [];
  const sides: Map<string, IFabricSide> = new Map();
  let mass: number = 0;
  for (let i: number = 0; i + 2 < indices.length; i += 3) {
    const path: string = `indices[${i}]`;
    const draw: number[] = indices.slice(i, i + 3);
    const [a, b, c] = draw.map((j: number) => flat[j]);
    const id: string = panels[draw[0]!]!;
    const grain: IAutoMovieVector2 | undefined = grains.get(id);
    const vertices: [number, number, number] = [
      particles[draw[0]!]!, particles[draw[1]!]!, particles[draw[2]!]!,
    ];
    if (!a || !b || !c || !grain || draw.some((j: number): boolean => panels[j] !== id) ||
        new Set(vertices).size !== 3 ||
        vertices.some((j: number): boolean => !(Number.isInteger(j) && j >= 0 && j < count))) {
      reject(path, "Invalid chart or particle triangle", draw);
      continue;
    }
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const u: number = c.x - a.x;
    const v: number = c.y - a.y;
    const det: number = x * v - y * u;
    // The signed determinant must dominate its product and subtraction errors.
    if (!(det > 8 * Number.EPSILON * (Math.abs(x * v) + Math.abs(y * u)) &&
          Number.isFinite(det))) {
      reject(path, "Singular or inverted flat metric", draw);
      continue;
    }
    // Dm^-1 times each grain axis gives the two coefficients of F = Ds Dm^-1.
    const warp: [number, number] = [(v * grain.x - u * grain.y) / det,
      (x * grain.y - y * grain.x) / det];
    const weft: [number, number] = [(-v * grain.y - u * grain.x) / det,
      (x * grain.x + y * grain.y) / det];
    const area: number = det / 2;
    if (![...warp, ...weft].every(Number.isFinite) || !(area > 0)) {
      reject(path, "Unrepresentable shape gradients", draw);
      continue;
    }
    elements.push({ vertices, area, warp, weft });
    mass += area * fabric.density;
    for (let k: number = 0; k < 3; ++k) {
      const j: number = (k + 1) % 3;
      const p: number = vertices[k]!;
      const q: number = vertices[j]!;
      const opposite: number = vertices[(k + 2) % 3]!;
      const from: IAutoMovieVector2 = flat[draw[k]!]!;
      const to: IAutoMovieVector2 = flat[draw[j]!]!;
      const length: number = Math.hypot(to.x - from.x, to.y - from.y);
      const other: IFabricSide | undefined = sides.get(`${q}:${p}`);
      if (sides.has(`${p}:${q}`) || other?.opposite === opposite) {
        reject(path, "Repeated directed side or duplicate triangle", draw);
        continue;
      }
      sides.set(`${p}:${q}`, { opposite, length, area });
      if (!other) continue;
      // Discrete Shells (Grinspun et al., 2003). Use the mean seam length
      // for eased banks and dual width (A1 + A2) / length so that a regular
      // strip under cylindrical curvature integrates B * curvature² / 2.
      const common: number = (length + other.length) / 2;
      const stiffness: number = fabric.bending * common ** 2 / (area + other.area);
      if (!(stiffness > 0 && Number.isFinite(stiffness)))
        reject(path, "Unrepresentable bending weight", stiffness);
      bends.push({
        vertices: [p, q, opposite, other.opposite], stiffness,
        angle: prepareSoftBodyDihedralAngle(p, q, opposite, other.opposite),
        gradient: prepareSoftBodyDihedralGradient(p, q, opposite, other.opposite),
      });
    }
  }
  if (errors.length) return { success: false, errors, value: null };
  if (!(mass > 0 && Number.isFinite(mass))) return refuseGeometry("measurement", "Invalid fabric mass");
  const material: IAutoMovieGarmentFabric = { ...fabric };
  return { success: true, value: {
    fabric: material, mass,
    measure: (positions: readonly IAutoMovieVector3[], normals: readonly IAutoMovieVector3[]): Fabric.Result<Fabric.IMeasurement> =>
      measureFabric(material, count, elements, bends, positions, normals),
    step: (step: Fabric.IStep): Fabric.Result<Fabric.IResponse> => stepFabricCoupon(material, step),
    cantilever: (length: number, acceleration: number): Fabric.Result<number> =>
      fabricCantilever(material, length, acceleration),
  } };
}
