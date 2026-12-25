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
import type { ModelIssues } from "./ModelIssues";

/** Steps of the table over the share. In a straight vessel the centre errs by at most a 16th of its height, and that where it is almost empty. */
const STEPS: number = 8;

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
  for (const { channel, factor, to } of outputs)
    if (to.type === "fill")
      byPart.set(to.part, [...(byPart.get(to.part) ?? []), { channel, factor, to }]);
  return [...byPart].flatMap(([id, stated]): IAutoMovieModelProducts["fills"] => {
    // The channels of one room share what it holds.
    const density: number | undefined = stated.find(
      ({ to }) => to.density !== undefined,
    )?.to.density;
    const mass: number | undefined = stated.find(
      ({ to }) => to.mass !== undefined,
    )?.to.mass;
    if (density === undefined && mass === undefined) return [];
    if (density !== undefined && mass !== undefined) {
      issues.tell("model.output", "range", ["outputs"],
        `What lies in ${id} cannot state both density and mass.`, mass);
      return [];
    }
    const { geometry, transform }: IAutoMovieModelPart = parts.find((part) => part.id === id)!;
    const mesh = geometry.type === "primitive"
      ? tessellateToMesh(geometry.shape)
      : geometry.type === "mesh" ? geometry.mesh : null;
    const room = mesh && fillVessel({
      positions: mesh.positions,
      indices: mesh.indices ??
        Uint32Array.from({ length: mesh.positions.length / 3 }, (_, point) => point),
    });
    const { share, repose }: IAutoMovieModelOutputFill = stated[0]!.to;
    let fullMass: number;
    if (mass !== undefined) {
      if (!room || !(room.volume > 0) || !Number.isFinite(mass) || mass < 0) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} weighs nothing here, because it needs a closed room and a mass of at least 0.`, mass);
        return [];
      }
      if (!Number.isFinite(share) || share < 0 || share > 1 + 1e-9) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} needs a resting share between 0 and 1 to weigh its contents.`, share);
        return [];
      }
      if (share === 0) {
        if (mass === 0) return [];
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} needs a positive resting share to weigh ${mass} kg.`, mass);
        return [];
      }
      fullMass = mass / Math.min(1, share);
      if (!Number.isFinite(fullMass)) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} cannot derive a finite full mass from share ${share}.`, mass);
        return [];
      }
    } else {
      if (!room || !(room.volume > 0) || !Number.isFinite(density!) || density! < 0) {
        issues.tell("model.output", "range", ["outputs"],
          `What lies in ${id} weighs nothing here, because it needs a closed room and a density of at least 0.`, density!);
        return [];
      }
      fullMass = room.volume * density!;
    }
    const { translation, rotation } = transform ?? identity();
    const place = preparePoint({ position: translation, rotation });
    const up: IAutoMovieVector3 = rotateVector(inverse(rotation), { x: 0, y: 1, z: 0 });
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
            : closed(room.cut(room.surface({ up, share: full, ...(repose === undefined ? {} : { repose }) }))), rotation, place),
        };
      }),
    }];
  });
}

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
