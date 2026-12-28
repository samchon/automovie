import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModel,
  IAutoMovieModelOutput,
  IAutoMovieModelOutputFill,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import type { IVesselCut } from "../vessel-contents/IVesselCut";
import { closedMoments } from "../vessel-contents/closedMoments";
import { fillVessel } from "../vessel-contents/fillVessel";
import { isClosedOrientedMesh } from "../vessel-contents/isClosedOrientedMesh";
import type { ModelIssues } from "./ModelIssues";

/**
 * Weigh what lies in each room of a model whose contents have a density or mass,
 * over the share that is full.
 *
 * No fluid is solved. The contents lie below a level plane while the model stands as it
 * was declared, and keep that place in it while it tilts.
 */
export function modelFills(
  { parts, outputs = [] }: Pick<IAutoMovieModel, "parts" | "outputs">,
  issues: ModelIssues,
): IAutoMovieModelProducts["fills"] {
  const byPart: Map<string, IFill[]> = new Map();
  for (const { channel, factor, to } of outputs) {
    if (to.type !== "fill") continue;
    let list: IFill[] | undefined = byPart.get(to.part);
    if (!list) byPart.set(to.part, list = []);
    list.push({ channel, factor, to });
  }
  if (byPart.size === 0) return [];
  const partsById: Map<string, IAutoMovieModelPart> = new Map();
  for (const part of parts) {
    const partId: string = part.id;
    if (!partsById.has(partId)) partsById.set(partId, part);
  }
  return [...byPart].flatMap((
    [id, stated],
  ): IAutoMovieModelProducts["fills"] => {
    // The channels of one room share what it holds; reject contradictory declarations regardless of order.
    const densities: readonly number[] = stated
      .map(({ to }) => to.density)
      .filter((value): value is number => value !== undefined);
    const masses: readonly number[] = stated
      .map(({ to }) => to.mass)
      .filter((value): value is number => value !== undefined);
    if (densities.length === 0 && masses.length === 0) return [];
    if (densities.length > 0 && masses.length > 0) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} cannot state both density and mass.`, masses[0]);
      return [];
    }
    const share: number = stated[0]!.to.share;
    for (const { to } of stated) {
      if (to.share < 0 || to.share > 1) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} needs a resting share between 0 and 1 to weigh its contents.`, to.share);
        return [];
      }
    }
    if (stated.some(({ to }) => to.share !== share)) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} states conflicting resting shares across its channels.`, share);
      return [];
    }
    const reposes: readonly number[] = stated
      .map(({ to }) => to.repose)
      .filter((value): value is number => value !== undefined);
    const badRepose: number | undefined = reposes.find(
      (value) => value < 0 || value > 90,
    );
    if (badRepose !== undefined) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} needs an angle of repose between 0 and 90 degrees.`, badRepose);
      return [];
    }
    if (reposes.length > 1 && reposes.some((value) => value !== reposes[0])) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} states conflicting angles of repose across its channels.`, reposes[0]);
      return [];
    }
    const repose: number | undefined = reposes[0];
    const badDensity: number | undefined = densities.find((value) => value < 0);
    if (badDensity !== undefined) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} weighs nothing here, because it needs a closed room and a density of at least 0.`, badDensity);
      return [];
    }
    if (
      densities.length > 1 && densities.some((value) => value !== densities[0])
    ) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} states conflicting densities across its channels.`, densities[0]);
      return [];
    }
    const badMass: number | undefined = masses.find((value) => value < 0);
    if (badMass !== undefined) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} weighs nothing here, because it needs a closed room and a mass of at least 0.`, badMass);
      return [];
    }
    if (masses.length > 1 && masses.some((value) => value !== masses[0])) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} states conflicting masses across its channels.`, masses[0]);
      return [];
    }
    const density: number | undefined = densities[0];
    const mass: number | undefined = masses[0];
    const { geometry, transform }: IAutoMovieModelPart = partsById.get(id)!;
    const mesh = geometry.type === "primitive"
      ? tessellateToMesh(geometry.shape)
      : geometry.type === "mesh" ? geometry.mesh : null;
    const indices = mesh
      ? (mesh.indices ??
        Uint32Array.from({ length: mesh.positions.length / 3 }, (_, point) => point))
      : null;
    const isClosed: boolean =
      mesh !== null && indices !== null && isClosedOrientedMesh(mesh.positions, indices);
    const room = isClosed ? fillVessel({ positions: mesh!.positions, indices: indices! }) : null;
    let fullMass: number;
    if (mass !== undefined) {
      if (!room || room.volume <= 0 || room.volume === Infinity) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} weighs nothing here, because it needs a closed room and a mass of at least 0.`, mass);
        return [];
      }
      if (share === 0) {
        if (mass === 0) return [];
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} needs a positive resting share to weigh ${mass} kg.`, mass);
        return [];
      }
      fullMass = mass / share;
    } else {
      if (!room || room.volume <= 0 || room.volume === Infinity) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} weighs nothing here, because it needs a closed room and a density of at least 0.`, density!);
        return [];
      }
      fullMass = room.volume * density!;
    }
    // Filling the room by mass or density can overflow.
    if (fullMass === Infinity) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} cannot derive a finite full mass.`, mass !== undefined ? mass : density!);
      return [];
    }
    const { translation, rotation } = transform ?? identity();
    const place = preparePoint({ position: translation, rotation });
    const up: IAutoMovieVector3 = rotateVector(inverse(rotation), { x: 0, y: 1, z: 0 });
    const surfaceOf: ReturnType<typeof room.surfaces> = room.surfaces(
      repose === undefined ? { up } : { up, repose },
    );
    return [{
      part: id,
      share,
      channels: stated.map(({ channel, factor }) => ({ id: channel, factor })),
      rows: Array.from({ length: STEPS + 1 }, (_, step) => {
        const full: number = step / STEPS;
        return {
          share: full,
          mass: weigh(full * fullMass, step === 0
            ? []
            : closed(room.cut(surfaceOf(full))), rotation, place),
        };
      }),
    }];
  });
}

/** Steps of the table over the share. In a straight vessel the centre errs by at most a 16th of its height, and that where it is almost empty. */
const STEPS: number = 8;

/** The mass of what lies below a surface, in the frame of the model. */
function weigh(
  mass: number,
  triangles: readonly number[],
  rotation: IAutoMovieQuaternion,
  place: (point: IAutoMovieVector3) => IAutoMovieVector3,
): IAutoMovieCombinePhysicalMassProperties.IPart {
  const { centroid, unit, inertiaRotation }: ReturnType<typeof closedMoments> = closedMoments(
    triangles,
  );
  return {
    mass,
    centerOfMass: place(centroid),
    inertia: scale(unit, mass),
    inertiaRotation: multiply(rotation, inertiaRotation),
  };
}

function closed({ walls, lid }: IVesselCut): readonly number[] {
  return [...walls, ...lid];
}

/** One channel of one room. */
interface IFill extends Pick<IAutoMovieModelOutput, "channel" | "factor"> {
  readonly to: IAutoMovieModelOutputFill;
}
