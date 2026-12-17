import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { garmentContact } from "../garment-contact/garmentContact";
import { prepareStationaryGarmentSkin } from "../garment-contact/prepareStationaryGarmentSkin";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import type { IGarmentLevel } from "../garment-newton/IGarmentLevel";
import { minimizeGarment } from "../garment-newton/minimizeGarment";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import type { IOpenGarment } from "./IOpenGarment";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { levelGarment } from "./levelGarment";
import { openGarmentSeams } from "./openGarmentSeams";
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
 * `garment.py`: stand the flat pieces about the body and let the seams pull them
 * around it before the weight acts. Codim-IPC's solver replaces its integrator,
 * so the cloth cannot pass through the body or itself.
 *
 * That solver needs a start without contact. GarmentCode joins the stitched
 * vertices while the pieces are still flat, which can draw the cloth through a
 * limb. Codim-IPC 9c6cbe3a, `Projects/FEMShell/5_garments.py`, keeps the pieces
 * apart and closes the seams by stitches instead. The vertices join once the
 * cloth rests so, and the sewn cloth then settles again.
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
  const { unresolvedFaces } = prepared.value;
  if (unresolvedFaces.length) {
    // Such a face would fold at no cost.
    reject("spacing", unresolvedFaces, "the vertices stand too far apart to bend every face");
    return { success: false, value: null, errors };
  }
  const levels: readonly IGarmentLevel[] = levelGarment(cut, topology, at.y);
  const open: IOpenGarment = openGarmentSeams(topology, fabric.density);
  const pieces = prepareGarmentFabric(open.topology, pattern, fabric);
  if (!pieces.success) return refuse(pieces.errors);
  const placed: Float64Array = placeGarment(topology, cut.placements, at);
  // Contact keeps each particle on its side of the skin, so it starts outside.
  const winding = createMeshWindingQuery({
    positions: Array.from(wearer.positions),
    indices: Array.from(wearer.indices),
    normals: null,
    uvs: null,
    skin: null,
  });
  for (let i: number = 0; i < placed.length; i += 3)
    if (winding([placed[i]!, placed[i + 1]!, placed[i + 2]!]).inside) {
      reject("at", at, "a piece starts inside the body");
      return { success: false, value: null, errors };
    }
  const drawn = rest(
    open.topology,
    pieces.value.potential(),
    placed,
    levels.flatMap(({ particle, height }) =>
      open.copies[particle]!.map((draw): IGarmentLevel => ({ particle: draw, height }))),
    open.stitches,
  );
  if (!drawn.success) return drawn;
  const worn = rest(
    topology,
    prepared.value.potential(),
    closeGarmentSeams(topology, drawn.value),
    levels,
  );
  if (!worn.success) return worn;
  const extension: number = extend(topology, worn.value);
  if (!(extension <= stretch)) {
    reject("stretch", stretch, `the cloth must stretch by ${extension} to fit`);
    return { success: false, value: null, errors };
  }
  return { success: true, value: { positions: worn.value, extension } };

  /** Largest extension per flat metre, or infinity for a collapsed face. */
  function extend(cloth: IAutoMovieGarmentTopology, pose: Float64Array): number {
    let extension: number = 0;
    const resolved: boolean = visitGarmentStrain(cloth, pattern, pose, (_, ratio) => {
      extension = Math.max(extension, ratio - 1);
    });
    return resolved ? extension : Infinity;
  }

  /** Let a cloth, sewn or still in pieces, come to rest from a start clear of everything. */
  function rest(
    cloth: IAutoMovieGarmentTopology,
    potential: Fabric.IPotential,
    start: Float64Array,
    levels: readonly IGarmentLevel[],
    stitches?: IOpenGarment["stitches"],
  ): IAutoMovieResult<Float64Array, IAutoMovieArchetypeError, null> {
    const { flat, indices: corners, particles, masses } = cloth;
    const count: number = masses.length;
    const indices: number[] = corners.map((i) => particles[i]!);
    const skin = prepareStationaryGarmentSkin(wearer.positions, wearer.indices, count);
    if (!skin.success) return refuse(skin.errors);
    const lengths: Map<number, number> = new Map();
    for (let i: number = 0; i < indices.length; ++i) {
      const j: number = i % 3 === 2 ? i - 2 : i + 1;
      const a = flat[corners[i]!]!;
      const b = flat[corners[j]!]!;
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
      ...(stitches ? { sewn: topology!.particles } : {}),
    });
    contacts.positions.set(start);
    const pose: Float64Array = contacts.positions.subarray(0, 3 * count);
    const before = clear();
    if (before) return refuse(before);
    const result = minimizeGarment({
      potential,
      contacts,
      masses,
      held: 0,
      weight: 9.80665,
      activation: ACTIVATION,
      offset: Math.max(clearance, fabric.thickness, ...under.map((one) => one.clearance)),
      acceleration: 0,
      steps: STEPS,
      levels,
      stitches,
      close: (positions): Float64Array => {
        const joined: Float64Array = closeGarmentSeams(topology!, positions);
        return Float64Array.from(positions, (_, i) =>
          joined[3 * topology!.particles[Math.floor(i / 3)]! + i % 3]!);
      },
    });
    if (!result.settled) {
      reject("at", at, `the cloth does not come to rest there within ${result.steps} steps`);
      return { success: false, value: null, errors };
    }
    if (!result.closed) {
      // The cloth lies at rest in its pieces, pulled tight over something.
      const extension: number = extend(cloth, pose);
      if (extension > stretch)
        reject("stretch", stretch, `the cloth must stretch by ${extension} before its seams meet`);
      else reject("at", at, "the body keeps the seams from meeting");
      return { success: false, value: null, errors };
    }
    // Joined copies touch each other until they are one particle.
    const after = stitches ? null : clear();
    return after ? refuse(after) : { success: true, value: pose.slice() };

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
  }
  function refuse(
    sources: readonly IAutoMovieGeometryError[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors: adoptGarmentErrors(cut.name, sources) };
  }
}
