import { AutoMovieCoreGarmentWearer } from "@automovie/core";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieSoftBounds,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { heldOpeningBudget } from "./heldOpeningBudget";
import { humanFinding } from "./humanFinding";

/**
 * Place rigid flat charts with the declared Y then Z turns.
 *
 * GarmentCode d44962997902 pygarment/garmentcode/panel.py:338–346.
 * A rigid chart preserves both yarn lengths. A seam whose endpoints still
 * disagree requires a drape solution and cannot be averaged into contact.
 */
export function placeDressingLayers(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly Pick<IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
    "id" | "at" | "clearance" | "fabric" | "stretch">[],
  cuts: readonly IAutoMovieGarmentCut[],
  centers: Readonly<Record<string, IAutoMovieVector3>>,
  vertices?: readonly number[],
): IAutoMovieResult<IAutoMovieModelProducts["layers"], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const placed: IAutoMovieModelProducts.ILayer[] = [];
  const axis: ReturnType<typeof AutoMovieCoreGarmentWearer.leftAxis> =
    AutoMovieCoreGarmentWearer.leftAxis(wearer.joints);
  if (!axis.success) return {
    success: false, value: null,
    errors: [humanFinding("human.layers", "range", ["wearer", "joints"], "a directed hip span", axis.errors[0]!.reason)],
  };
  const left: IAutoMovieVector3 = axis.value;
  const body: IAutoMovieSoftBounds = bounds(wearer.positions);
  const selected: Set<number> | undefined = vertices && new Set(vertices);
  for (const [index, layer] of layers.entries()) {
    const cut: IAutoMovieGarmentCut = cuts[index]!;
    const topology: IAutoMovieGarmentTopology | null = cut.topology;
    function refuse(kind: IAutoMovieModelReader.Finding, reason: string): void {
      errors.push(humanFinding("human.layers", kind, ["layers", index],
        "a separated, fully registered flat rest placement", reason));
    }
    if (!topology || !topology.indices.length) {
      refuse("closure", "Missing sewn triangles.");
      continue;
    }
    if (cut.closures.length) {
      refuse("unsupported", "The cut requires a verified closure placement.");
      continue;
    }
    let origin: IAutoMovieVector3;
    if ("type" in layer.at) {
      const points: Readonly<Record<string, IAutoMovieVector3 | undefined>> =
        layer.at.type === "section" ? centers : layer.at.type === "joint" ? wearer.joints : {};
      const base: IAutoMovieVector3 | undefined = Object.hasOwn(points, layer.at.name) ? points[layer.at.name] : undefined;
      if (!base) {
        refuse("reference", `Missing support landmark ${layer.at.name}.`);
        continue;
      }
      origin = layer.at.offset ? AutoMovieGeometryVector3.add(base, layer.at.offset) : base;
    } else origin = layer.at;
    if (cut.holds.length) {
      if (cut.holds.length !== 1 || cut.holds[0]!.opening !== "waist") {
        refuse("unsupported", "Missing a registered support plane for each held opening.");
        continue;
      }
      const support: ReturnType<typeof AutoMovieCoreGarmentWearer.section> =
        AutoMovieCoreGarmentWearer.section(selected
          ? { ...wearer, accepts: (vertex: number): boolean => selected.has(vertex) } : wearer, origin);
      for (const hold of cut.holds) {
        if (!support.success) {
          refuse("closure", `${hold.opening}: ${support.errors[0]!.reason}`);
          continue;
        }
        const budget: ReturnType<typeof heldOpeningBudget> = heldOpeningBudget(
          topology, hold.opening, support.value.points, layer.stretch,
        );
        if (!budget) refuse("uncertain", `${hold.opening}: cannot identify a single complete material rim.`);
        else if (budget.maximum < budget.minimum)
          refuse("range", `${hold.opening}: extended rim at most ${budget.maximum} m, support requires at least ${budget.minimum} m.`);
        else refuse("unsupported", `${hold.opening}: the length budget does not establish sewn particle positions or retention.`);
      }
      continue;
    }
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const particles: Map<number, IAutoMovieVector3> = new Map();
    const rotations: Map<string, IAutoMovieQuaternion> = new Map();
    function orient(value: IAutoMovieVector3): IAutoMovieVector3 {
      return { x: left.x * value.x - left.z * value.z, y: value.y, z: left.z * value.x + left.x * value.z };
    }
    for (const [row, chart] of topology.panels.entries()) {
      const placement: IAutoMovieGarmentCut.IPlacement | undefined = Object.hasOwn(cut.placements, chart)
        ? cut.placements[chart] : undefined;
      if (!placement) {
        refuse("reference", `Missing placement for ${chart}.`);
        break;
      }
      let rotation: IAutoMovieQuaternion | undefined = rotations.get(chart);
      if (!rotation) {
        rotation = AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(placement.turn.z),
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(placement.turn.y),
        );
        rotations.set(chart, rotation);
      }
      const point: IAutoMovieVector2 = topology.flat[row]!;
      const delta: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, {
        x: point.x - placement.pivot.x, y: point.y - placement.pivot.y, z: 0,
      });
      const p: IAutoMovieVector3 = AutoMovieGeometryVector3.add(origin,
        orient(AutoMovieGeometryVector3.add(placement.translation, delta)));
      const id: number = topology.particles[row]!;
      const prior: IAutoMovieVector3 | undefined = particles.get(id);
      if (!Number.isFinite(Math.hypot(p.x, p.y, p.z))) {
        refuse("range", "Nonfinite chart placement.");
        break;
      }
      if (prior && (p.x !== prior.x || p.y !== prior.y || p.z !== prior.z)) {
        refuse("closure", "The chart placements leave a sewn particle apart.");
        break;
      }
      particles.set(id, p);
      positions.push(p.x, p.y, p.z);
      uvs.push(point.x, point.y);
      const n: IAutoMovieVector3 = orient(AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }));
      normals.push(n.x, n.y, n.z);
    }
    if (positions.length !== topology.flat.length * 3) continue;
    const box: IAutoMovieSoftBounds = bounds(positions);
    if (rotations.size !== 1) {
      refuse("uncertain", "Inter-panel contact is unresolved for a folded chart.");
      continue;
    }
    if (!separated(box, body, layer.clearance) || placed.some(
      (other: IAutoMovieModelProducts.ILayer, i: number): boolean =>
        !separated(box, other.surface.bounds!, (layers[i]!.fabric.thickness + layer.fabric.thickness) / 2),
    )) {
      refuse("uncertain", "Rest bounds do not certify the required surface clearance.");
      continue;
    }
    if (placed.length !== index) continue;
    placed.push({
      id: layer.id, cut, rest: null,
      surface: {
        domain: layer.id, step: 0, bounds: box,
        mesh: {
          positions, normals, uvs, indices: [...topology.indices], skin: null,
          physicalVertices: {
            sources: topology.masses.map((_mass: number, id: number): IAutoMovieMeshPhysicalSource => ({ domain: layer.id, id })),
            vertices: [...topology.particles],
          },
        },
      },
    });
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: placed };
}

export function bounds(positions: ArrayLike<number>): IAutoMovieSoftBounds {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let i: number = 0; i < positions.length; i += 3) {
    min.x = Math.min(min.x, positions[i]!);
    min.y = Math.min(min.y, positions[i + 1]!);
    min.z = Math.min(min.z, positions[i + 2]!);
    max.x = Math.max(max.x, positions[i]!);
    max.y = Math.max(max.y, positions[i + 1]!);
    max.z = Math.max(max.z, positions[i + 2]!);
  }
  return { min, max };
}

export function separated(a: IAutoMovieSoftBounds, b: IAutoMovieSoftBounds, clearance: number): boolean {
  for (const axis of ["x", "y", "z"] as const)
    if (a.min[axis] - b.max[axis] > clearance || b.min[axis] - a.max[axis] > clearance) return true;
  return false;
}
