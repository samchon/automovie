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

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import type { IVesselCut } from "../vessel-contents/IVesselCut";
import { closedMoments } from "../vessel-contents/closedMoments";
import type { ModelIssues } from "./ModelIssues";
import { prepareFillRoom } from "./prepareFillRoom";

type Room = Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">;

/**
 * Weigh what lies in each room of a model whose contents have a density or mass,
 * over the share that is full.
 *
 * No fluid is solved. The contents lie below a level plane while the model stands as it
 * was declared, and keep that place in it while it tilts.
 */
export function modelFills(
  { parts, outputs = [] }: {
    readonly parts: readonly Room[];
    readonly outputs?: IAutoMovieModel["outputs"];
  },
  issues: ModelIssues,
): IAutoMovieModelProducts["fills"] {
  const byPart: Map<string, IFill[]> = new Map();
  let physical: boolean = false;
  for (const [index, { channel, factor, to }] of outputs.entries()) {
    if (to.type !== "fill") continue;
    let list: IFill[] | undefined = byPart.get(to.part);
    if (!list) byPart.set(to.part, list = []);
    if (to.mass !== undefined || to.density !== undefined) physical = true;
    list.push({ index, channel, factor, to });
  }
  if (!physical) return [];
  const partsById: Map<string, Room> = new Map();
  for (const part of parts) {
    const partId: string = part.id;
    if (!partsById.has(partId)) partsById.set(partId, part);
  }
  return [...byPart].flatMap((
    [id, stated],
  ): IAutoMovieModelProducts["fills"] => {
    const weighed = stated.find(({ to }) => to.density !== undefined || to.mass !== undefined);
    if (!weighed) return [];
    const before: number = issues.errors.length;
    const share: number = stated[0]!.to.share;
    let repose: number | undefined;
    let density: number | undefined;
    let mass: number | undefined;
    for (const { index, to } of stated) {
      const tell = (field: "share" | "repose" | "density" | "mass", reason: string): void =>
        issues.tell("model.output", "range", ["outputs", index, "to", field],
          `What lies in ${id} ${reason}`, to[field]!);
      if (to.share >= 0 && to.share <= 1) {
        if (to.share !== share)
          tell("share", "states conflicting resting shares across its channels.");
      } else
        tell("share", "needs a resting share between 0 and 1 to weigh its contents.");
      if (to.repose !== undefined) {
        if (to.repose >= 0 && to.repose <= 90) {
          if (repose !== undefined && to.repose !== repose)
            tell("repose", "states conflicting angles of repose across its channels.");
        } else
          tell("repose", "needs an angle of repose between 0 and 90 degrees.");
        repose ??= to.repose;
      }
      if (to.density !== undefined) {
        // Density must be nonnegative and bounded.
        if (to.density >= 0 && to.density < Infinity) {
          if (density !== undefined && to.density !== density)
            tell("density", "states conflicting densities across its channels.");
        } else
          tell("density", "weighs nothing here, because it needs a closed room and a density of at least 0.");
        if (mass !== undefined) tell("density", "cannot state both density and mass.");
        density ??= to.density;
      }
      if (to.mass !== undefined) {
        // Mass must be nonnegative and bounded.
        if (to.mass >= 0 && to.mass < Infinity) {
          if (mass !== undefined && to.mass !== mass)
            tell("mass", "states conflicting masses across its channels.");
        } else
          tell("mass", "weighs nothing here, because it needs a closed room and a mass of at least 0.");
        if (density !== undefined) tell("mass", "cannot state both density and mass.");
        mass ??= to.mass;
      }
    }
    if (issues.errors.length !== before) return [];
    const amount = mass ?? density;
    if (amount === undefined) return [];
    const field = mass !== undefined ? "mass" : "density";
    const path = ["outputs", weighed.index, "to", field];
    const part = partsById.get(id);
    const prepared = part && prepareFillRoom(part);
    if (!prepared) {
      issues.tell("model.output", "range", path,
        `What lies in ${id} weighs nothing here, because it needs a closed room and a ${field} of at least 0.`,
        amount);
      return [];
    }
    if (mass !== undefined && share === 0) {
      if (mass !== 0)
        issues.tell("model.output", "range", ["outputs", stated[0]!.index, "to", "share"],
          `What lies in ${id} needs a positive resting share to weigh ${mass} kg.`, share);
      return [];
    }
    const { room, up, translation, rotation } = prepared;
    const fullMass: number = mass !== undefined ? mass / share : room.volume * amount;
    // Dividing mass by share or scaling volume can overflow binary64.
    if (fullMass >= 0 && fullMass < Infinity) {
      // Bounded full mass.
    } else {
      issues.tell("model.output", "range", path,
        `What lies in ${id} cannot derive a finite full mass.`, amount);
      return [];
    }
    const place = preparePoint({ position: translation, rotation });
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
  readonly index: number;
  readonly to: IAutoMovieModelOutputFill;
}
