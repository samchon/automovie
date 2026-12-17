import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentSupport,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { garmentContact } from "../garment-contact/garmentContact";
import { prepareStationaryGarmentSkin } from "../garment-contact/prepareStationaryGarmentSkin";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import { minimizeGarment } from "../garment-newton/minimizeGarment";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import { levelGarment } from "./levelGarment";
import { placeGarment } from "./placeGarment";
import { visitGarmentStrain } from "./visitGarmentStrain";

/**
 * Distance in metres beyond an offset over which contact acts, the `dHat`
 * of Codim-IPC 9c6cbe3a's garment projects.
 */
const ACTIVATION: number = 1e-3;

/** The forty seconds of GarmentCode's `max_sim_steps` in the solver's steps. */
const STEPS: number = 1000;

/**
 * Sew a cut garment around its support and let it come to rest there.
 *
 * GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py` and
 * `garment.py`: stand the flat pieces about the body, join the stitched
 * vertices, then let the stretched seams pull the pieces around the body
 * before the weight acts. Codim-IPC's solver replaces its integrator, so the
 * cloth cannot pass through the body or itself.
 *
 * @param under Garments that already lie at rest below this one. arXiv
 *   2610.15582, the layered drape of GarmentCode-XL: "Once a garment settles,
 *   it is frozen and registered as a thin-shell triangle-mesh collider for the
 *   layers above it."
 */
export function wearGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSupport,
  under: readonly IGarmentObstacle[] = [],
): IAutoMovieResult<IAutoMovieGarmentFit, IAutoMovieArchetypeError, null> {
  const { topology, pattern } = cut;
  const { wearer, fabric, clearance, stretch, at } = support;
  const errors: IAutoMovieArchetypeError[] = [];
  const reject = (axis: string, value: unknown, reason: string): void => {
    errors.push(createGarmentError(cut, axis, value, reason));
  };
  if (!topology)
    reject("density", cut.density, "the pieces are cut and never sewn");
  else if (fabric.density !== cut.density)
    reject("fabric.density", fabric.density, `the garment was cut from ${cut.density} kg/m²`);
  for (const { id } of pattern.panels)
    if (!cut.placements[id])
      reject(`pieces[${id}].placement`, null, "a worn piece states where it stands");
  if (!(clearance >= fabric.thickness / 2 && clearance < Infinity))
    reject("clearance", clearance, "the cloth's middle lies half its thickness off the skin");
  if (!(stretch >= 0 && stretch < Infinity))
    reject("stretch", stretch, "a stretch limit is not negative");
  if (![at.x, at.y, at.z].every(Number.isFinite)) reject("at", at, "a place is finite");
  if (!topology || errors.length) return { success: false, value: null, errors };

  const prepared = prepareGarmentFabric(topology, pattern, fabric);
  if (!prepared.success) return refuse(prepared.errors);
  const count: number = topology.masses.length;
  const skin = prepareStationaryGarmentSkin(wearer.positions, wearer.indices, count);
  if (!skin.success) return refuse(skin.errors);
  const { unresolvedFaces } = prepared.value;
  if (unresolvedFaces.length) {
    // Such a face would fold at no cost.
    reject("spacing", unresolvedFaces, "the vertices stand too far apart to bend every face");
    return { success: false, value: null, errors };
  }

  const indices: number[] = topology.indices.map((i) => topology.particles[i]!);
  const lengths: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const j: number = i % 3 === 2 ? i - 2 : i + 1;
    const a = topology.flat[topology.indices[i]!]!;
    const b = topology.flat[topology.indices[j]!]!;
    const low: number = Math.min(indices[i]!, indices[j]!);
    const high: number = Math.max(indices[i]!, indices[j]!);
    lengths.set(low * count + high, Math.hypot(a.x - b.x, a.y - b.y));
  }
  const contacts = prepareGarmentContacts({
    count,
    held: 0,
    indices,
    obstacles: [{ positions: wearer.positions, indices: wearer.indices, clearance }, ...under],
    rest: (a, b): number => lengths.get(Math.min(a, b) * count + Math.max(a, b))!,
    thickness: fabric.thickness,
    activation: ACTIVATION,
  });
  contacts.positions.set(placeGarment(topology, cut.placements, at));
  const pose: Float64Array = contacts.positions.subarray(0, 3 * count);
  const start = clear();
  if (start) return refuse(start);
  // Contact keeps each particle on its side of the skin, so it starts outside.
  const winding = createMeshWindingQuery({
    positions: Array.from(wearer.positions),
    indices: Array.from(wearer.indices),
    normals: null,
    uvs: null,
    skin: null,
  });
  for (let i: number = 0; i < count; ++i)
    if (winding([pose[3 * i]!, pose[3 * i + 1]!, pose[3 * i + 2]!]).inside) {
      reject("at", at, "a piece starts inside the body");
      return { success: false, value: null, errors };
    }
  const result = minimizeGarment({
    potential: prepared.value.potential(),
    contacts,
    masses: topology.masses,
    held: 0,
    weight: 9.80665,
    activation: ACTIVATION,
    offset: Math.max(clearance, fabric.thickness, ...under.map((one) => one.clearance)),
    acceleration: 0,
    steps: STEPS,
    levels: levelGarment(cut, topology, at.y),
  });
  if (!result.settled) {
    reject("at", at, `the cloth does not come to rest there within ${result.steps} steps`);
    return { success: false, value: null, errors };
  }
  const end = clear();
  if (end) return refuse(end);
  let extension: number = 0;
  const resolved: boolean = visitGarmentStrain(topology, pattern, pose, (_, ratio) => {
    extension = Math.max(extension, ratio - 1);
  });
  if (!resolved || !(extension <= stretch)) {
    reject("stretch", stretch, `the cloth must stretch by ${extension} to fit`);
    return { success: false, value: null, errors };
  }
  return { success: true, value: { positions: pose.slice(), extension } };

  /** Find where the cloth touches the skin, itself or a garment below it. */
  function clear(): readonly IAutoMovieGeometryError[] | null {
    const trial = {
      cloth: { start: pose, end: pose, indices, deviation: 0 },
      selfClearance: fabric.thickness,
      clearance,
      activation: 0,
      timeTolerance: 1,
      budget: 1,
    };
    const result = skin.value!.check(trial);
    if (!result.success) return result.errors;
    for (const { positions, indices, clearance } of under) {
      const wearer = { start: positions, end: positions, indices, deviation: 0 };
      const layer = garmentContact({ ...trial, wearer, clearance }, undefined, false);
      if (!layer.success) return layer.errors;
    }
    return null;
  }
  function refuse(
    sources: readonly IAutoMovieGeometryError[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors: adoptGarmentErrors(cut.name, sources) };
  }
}
