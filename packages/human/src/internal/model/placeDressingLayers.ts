import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshReduction,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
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

import { garmentLeftAxis } from "../garment-wearer/garmentLeftAxis";
import { garmentWearerRows } from "../garment-wearer/garmentWearerRows";
import { prepareGarmentSection } from "../garment-wearer/prepareGarmentSection";
import { bounds } from "./bounds";
import { branchClearance } from "./branchClearance";
import { garmentBranchMargins } from "./garmentBranchMargins";
import { heldOpeningBudget } from "./heldOpeningBudget";
import { humanFinding } from "./humanFinding";
import { readWearerDeviation } from "./readWearerDeviation";
import { requiresGarmentDrape } from "./requiresGarmentDrape";
import { separated } from "./separated";

/**
 * Place rigid charts directly and settle held or sewn panels with the shell solver.
 *
 * A rigid chart preserves both yarn lengths. A seam whose endpoints still
 * disagree requires a drape solution and cannot be averaged into contact.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a panel placed
 *   as a rigid chart
 *
 * What is wrong with a layer is told beside the layers that could be placed. A layer that has no place is left out by
 * itself, and the next one lies on those that are there. A garment that the solver could not bring to rest, or that does
 * not fit, is worn as well as it can be. A wearer whose left side is not known wears nothing.
 *
 * @param layers The supports of the cuts, innermost first. Each may state its `index` in the dressing, which the findings
 *   name. Absent: its place in this list.
 * @param deviation Largest metres by which the coarser skin that bears a sewn garment may leave the drawn one. A value
 *   that is no distance is told, and the usual one is taken.
 */
export function placeDressingLayers(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly (Pick<IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
    "id" | "at" | "clearance" | "fabric" | "stretch" | "fastened" | "gravity" | "moves"> & { readonly index?: number })[],
  cuts: readonly IAutoMovieGarmentCut[],
  centers: Readonly<Record<string, IAutoMovieVector3>>,
  vertices?: readonly number[],
  solver?: IAutoMovieGarmentSolver,
  stance: IAutoMovieModelProducts.ILayer["stance"] = [],
  deviation?: number,
): IAutoMovieResult<
  IAutoMovieModelProducts["layers"],
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModelProducts["layers"]
> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const placed: IAutoMovieModelProducts.ILayer[] = [];
  const thicknesses: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>[] = [];
  const surfaces: IAutoMovieGarmentSolver.ISurface[] = [];
  /** A drawing has copies along its seams. An obstacle has one row per
   * sewn particle, in the same triangle order as the local thicknesses. */
  function obstacle(i: number, outer: number): IAutoMovieGarmentSolver.IObstacle {
    const thickness: ReturnType<typeof AutoMovieGeometryGarment.measureThickness> = thicknesses[i]!;
    let surface: IAutoMovieGarmentSolver.ISurface | undefined = surfaces[i];
    if (!surface) {
      const lower: IAutoMovieModelProducts.ILayer = placed[i]!;
      const { masses, particles, indices }: IAutoMovieGarmentTopology = lower.cut.topology!;
      const drawn: ArrayLike<number> = lower.surface.mesh.positions;
      const positions: Float64Array = new Float64Array(3 * masses.length);
      for (const [row, particle] of particles.entries())
        for (let axis = 0; axis < 3; ++axis)
          positions[3 * particle + axis] = drawn[3 * row + axis]!;
      surface = {
        positions, indices: indices.map((row) => particles[row]!), thickness, incidence: "indices",
      };
      surfaces[i] = surface;
    }
    return { ...surface, clearance: AutoMovieGeometryMath.midpoint(thickness.base, outer) };
  }
  const axis = garmentLeftAxis(wearer);
  if (!axis.success) return {
    success: false, value: [],
    errors: [humanFinding("human.layers", "range", ["wearer", "pairs"], "a directed pair of joints", axis.errors[0]!.reason)],
  };
  const { value: leaves, warnings: unread } = readWearerDeviation("human.layers", deviation);
  warnings.push(...unread);
  const left: IAutoMovieVector3 = axis.value;
  const body: IAutoMovieSoftBounds = bounds(wearer.positions);
  const inspect = wearer.obstacles?.length ? branchClearance(wearer.obstacles) : undefined;
  let section: ReturnType<typeof prepareGarmentSection> | undefined;
  let bearing: ReturnType<typeof bear> | undefined;
  for (const [index, layer] of layers.entries()) {
    const cut: IAutoMovieGarmentCut = cuts[index]!;
    const topology: IAutoMovieGarmentTopology | null = cut.topology;
    function describe(
      kind: IAutoMovieModelReader.Finding,
      reason: string,
    ): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> {
      return humanFinding(
        "human.layers",
        kind,
        ["layers", layer.index ?? index],
        "a separated, fully registered rest placement",
        reason,
      );
    }
    function refuse(kind: IAutoMovieModelReader.Finding, reason: string): void {
      errors.push(describe(kind, reason));
    }
    if (!topology || !topology.indices.length) {
      refuse("closure", "Missing sewn triangles.");
      continue;
    }
    let origin: IAutoMovieVector3;
    if ("type" in layer.at) {
      const points: Readonly<Record<string, IAutoMovieVector3 | undefined>> =
        layer.at.type === "section"
          ? centers
          : layer.at.type === "joint"
            ? wearer.joints
            : {};
      const base: IAutoMovieVector3 | undefined = Object.hasOwn(
        points,
        layer.at.name,
      )
        ? points[layer.at.name]
        : undefined;
      if (!base) {
        refuse("reference", `Missing support landmark ${layer.at.name}.`);
        continue;
      }
      origin =
        layer.at.offset ? AutoMovieGeometryVector3.add(base, layer.at.offset) : base;
    } else origin = layer.at;
    const initialErrors: number = errors.length;
    if (cut.holds.length) {
      // One origin places the garment, so it gives the level of one opening.
      if (cut.holds.length !== 1) {
        refuse(
          "unsupported",
          "Missing a registered support plane for each held opening.",
        );
        continue;
      }
      // The pieces stand about the centre of the held opening.
      const { level } = cut.holds[0]!;
      if (level !== undefined) origin = { ...origin, y: origin.y + level };
      if (!section) {
        const selected: Set<number> | undefined = vertices && new Set(vertices);
        section = prepareGarmentSection(selected
          ? { ...wearer, accepts: (vertex: number): boolean => selected.has(vertex) } : wearer);
      }
      const support = section(origin);
      for (const hold of cut.holds) {
        if (!support.success) {
          refuse("closure", `${hold.opening}: ${support.errors[0]!.reason}`);
          continue;
        }
        const budget: ReturnType<typeof heldOpeningBudget> = heldOpeningBudget(
          topology,
          hold.opening,
          support.value.points,
          layer.stretch,
        );
        if (!budget)
          refuse("uncertain", `${hold.opening}: cannot identify a single complete material rim.`);
        else if (budget.maximum < budget.minimum)
          refuse("range", `${hold.opening}: extended rim at most ${budget.maximum} m, support requires at least ${budget.minimum} m.`);
      }
      // The solver hangs the garment at its level all the same.
      if (errors.length !== initialErrors && !solver) continue;
    }
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const particles: Map<number, IAutoMovieVector3> = new Map();
    const rotations: Map<string, IAutoMovieQuaternion> = new Map();
    function orient(value: IAutoMovieVector3): IAutoMovieVector3 {
      return {
        x: left.x * value.x - left.z * value.z,
        y: value.y,
        z: left.z * value.x + left.x * value.z,
      };
    }
    const drape: boolean = requiresGarmentDrape(cut, topology);
    const thickness: ReturnType<typeof AutoMovieGeometryGarment.measureThickness> =
      AutoMovieGeometryGarment.measureThickness(topology, cut.pattern, layer.fabric.thickness);
    // Detects overflow of the full thickness when the plies are joined.
    if (thickness.maximum === Infinity) {
      refuse("range", "The thickness of a stack of cloth is outside the representable range.");
      continue;
    }
    const worn = {
      fabric: layer.fabric,
      clearance: layer.clearance,
      stretch: layer.stretch,
      ...(layer.fastened && { fastened: layer.fastened }),
    };
    if (drape) {
      if (!solver) {
        refuse(
          "unsupported",
          "The dressing service requires a sewn shell solver.",
        );
        continue;
      }
      bearing ??= bear(wearer, leaves);
      const solved = solver.wear(
        cut,
        {
          wearer: bearing,
          at: origin,
          ...worn,
          ...(layer.gravity && { gravity: layer.gravity }),
          ...(layer.moves && { moves: layer.moves }),
          clearance: layer.clearance + leaves,
          ...(leaves > 0 && { deviation: leaves }),
        },
        left,
        placed.map((_, i) => obstacle(i, thickness.base)),
      );
      if (!solved.success)
        for (const { axis, reason } of solved.errors)
          refuse("uncertain", axis + ": " + reason);
      for (const { axis, reason } of solved.warnings ?? [])
        warnings.push({ ...describe("uncertain", axis + ": " + reason), severity: "warning" });
      if (!solved.value) continue;
      const xyz: Float64Array = solved.value.positions;
      for (const [row, id] of topology.particles.entries()) {
        const x: number = xyz[3 * id]!;
        const y: number = xyz[3 * id + 1]!;
        const z: number = xyz[3 * id + 2]!;
        positions.push(x, y, z);
        uvs.push(topology.flat[row]!.x, topology.flat[row]!.y);
      }
    } else for (const [row, chart] of topology.panels.entries()) {
      const placement: IAutoMovieGarmentCut.IPlacement | undefined = Object.hasOwn(
        cut.placements,
        chart,
      )
        ? cut.placements[chart]
        : undefined;
      if (!placement) {
        refuse("reference", `Missing placement for ${chart}.`);
        break;
      }
      let rotation: IAutoMovieQuaternion | undefined = rotations.get(chart);
      if (!rotation) {
        const { x, y, z } = placement.turn;
        const yaw: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(y);
        // Quaternion products act from the right, first yaw, then pitch and roll.
        rotation = AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(z),
          x === undefined || x === 0 ? yaw : AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(x),
            yaw,
          ),
        );
        rotations.set(chart, rotation);
      }
      const point: IAutoMovieVector2 = topology.flat[row]!;
      const delta: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        rotation,
        {
          x: point.x - placement.pivot.x,
          y: point.y - placement.pivot.y,
          z: 0,
        },
      );
      const p: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        origin,
        orient(AutoMovieGeometryVector3.add(placement.translation, delta)),
      );
      const id: number = topology.particles[row]!;
      const prior: IAutoMovieVector3 | undefined = particles.get(id);
      // Detects overflow of this operation's own placement arithmetic.
      if (AutoMovieGeometryMath.hypot(p.x, p.y, p.z) === Infinity) {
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
      const n: IAutoMovieVector3 = orient(
        AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }),
      );
      normals.push(n.x, n.y, n.z);
    }
    if (positions.length !== topology.flat.length * 3) continue;
    const box: IAutoMovieSoftBounds = bounds(positions);
    if (inspect)
      for (const reason of inspect({
        positions, indices: [...topology.indices], normals: null, uvs: null, skin: null,
      }, box, garmentBranchMargins(layer.clearance, thickness)))
        refuse("range", reason);
    if (!drape) {
      const under: IAutoMovieGarmentSolver.IObstacle[] = [];
      for (const [i, other] of placed.entries()) {
        const lower = thicknesses[i]!;
        if (separated(box, other.surface.bounds!, AutoMovieGeometryMath.midpoint(lower.maximum, thickness.maximum)))
          continue;
        under.push(obstacle(i, thickness.base));
      }
      if (under.length || !separated(box, body, Math.max(layer.clearance, thickness.maximum / 2))) {
        if (!solver) {
          refuse("uncertain", "Rest bounds do not certify the required surface clearance.");
          continue;
        }
        const clear = solver.prepareClearance({
          support: { wearer, fabric: layer.fabric, clearance: layer.clearance }, under, thickness,
          indices: topology.indices.map((row) => topology.particles[row]!), count: topology.masses.length,
        });
        const pose = new Float64Array(3 * topology.masses.length);
        for (const [particle, { x, y, z }] of particles) pose.set([x, y, z], 3 * particle);
        const conflicts = clear.success ? clear.value(pose) : clear.errors;
        if (conflicts)
          for (const { reason } of conflicts)
            refuse("uncertain", `The surface clearance check for layer ${layer.id} failed. ${reason}`);
      }
    }
    thicknesses.push(thickness);
    placed.push({
      id: layer.id,
      origin: { ...origin },
      cut,
      stance,
      support: worn,
      surface: {
        domain: layer.id,
        step: 0,
        bounds: box,
        mesh: {
          positions,
          normals: drape ? null : normals,
          uvs,
          indices: [...topology.indices],
          skin: null,
          physicalVertices: {
            sources: topology.masses.map(
              (_mass: number, id: number): IAutoMovieMeshPhysicalSource => ({
                domain: layer.id,
                id,
              }),
            ),
            vertices: [...topology.particles],
          },
        },
      },
    });
  }
  const beside = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value: placed, errors, ...beside }
    : { success: true, value: placed, ...beside };
}

/** The part of the skin that bears cloth: the fewest of its vertices that keep its shape within the deviation. */
function bear(
  wearer: IAutoMovieModelProducts["wearer"],
  deviation: number,
): Pick<IAutoMovieModelProducts["wearer"], "positions" | "indices" | "joints" | "rings"> {
  const { positions, indices, joints, rings } = wearer;
  // Resolve seams before reduction so the edge fans survive compaction.
  const shared: Uint32Array | undefined = garmentWearerRows(wearer);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(
    positions,
    shared ? Uint32Array.from(indices, (row) => shared[row]!) : indices,
    deviation,
  );
  return {
    positions: vertices.flatMap((v) => [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ]),
    indices: faces,
    joints,
    ...(rings && { rings }),
  };
}
