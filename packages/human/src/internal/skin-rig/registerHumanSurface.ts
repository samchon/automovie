import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import { buildHumanMouthPieces } from "../head/mouth-construction/buildHumanMouthPieces";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { humanMalleolarLine } from "./humanMalleolarLine";
import { humanSurfaceOwners } from "./humanSurfaceOwners";
import { registerHumanEye } from "./registerHumanEye";
import { registerHumanSkinFace } from "./registerHumanSkinFace";
import { registerHumanSkinFrames } from "./registerHumanSkinFrames";
import { settleHumanOpenings } from "./settleHumanOpenings";

/**
 * Turn a finished skin into the construction that the rig binds.
 *
 * Only the owners of the vertices at the eye and mouth openings can change. The
 * surface keeps every position and triangle.
 */
export function registerHumanSurface(input: {
  readonly surface: IHumanSurface;
  /** Preset that drew the surface. */
  readonly preset: Pick<IHumanLoftPreset, "joints" | "landmarks">;
  /** Joints that the surface was built on, in the preset's frame. */
  readonly joints: IHumanLoftPreset["joints"];
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  /** Stations of the same skeleton in the posture of the surface. */
  readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  readonly sex: "female" | "male";
  /** Measured feet. Without them the survey's proportions for the sex hold. */
  readonly feet?: IAutoMovieHumanExtremityDimensions["feet"];
  readonly options: Pick<IPrepareHumanSkinOptions, "revision" | "contact" | "jaw">;
}): IRegisteredHumanConstruction.IPacked {
  const { surface, preset, joints, skeleton, bind, sex, feet, options } = input;
  const { positions, indices, charts } = surface;
  // The rig finds an owner by its name, so the parts of one owner share its number.
  const names: string[] = humanSurfaceOwners(surface.parts);
  const owners: string[] = [...new Set(names)];
  const numbers: number[] = names.map((name) => owners.indexOf(name));
  const drawn: Float64Array = new Float64Array(positions.length);
  for (let v = 0; v < surface.owners.length; ++v) {
    drawn[3 * v] = numbers[surface.owners[v]!]!;
    drawn[3 * v + 1] = charts[2 * v]!;
    drawn[3 * v + 2] = 2 * Math.PI * charts[2 * v + 1]!;
  }
  const mesh: IRegisteredHumanConstruction.IPacked["mesh"] = {
    positions, indices, owners,
    coordinates: settleHumanOpenings({ positions, indices, owners, coordinates: drawn }, [...POCKETS.keys(), "mouth.sac"]),
  };

  const { frames, leftFrames } = registerHumanSkinFrames(bind, {
    left: humanMalleolarLine(feet?.left, sex), right: humanMalleolarLine(feet?.right, sex),
  });
  const eyePieces: NonNullable<IPrepareHumanSkinOptions["eyePieces"]> = [...POCKETS].map(([pocket, name]) => {
    const [x, y, z] = (name.endsWith(".mirror") ? leftFrames : frames).get("eye")!.origin;
    const owner: number = owners.indexOf(pocket);
    const points: AutoMovieVector3Tuple[] = [];
    for (let i = 0; i < positions.length; i += 3)
      if (mesh.coordinates[i] === owner) points.push([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
    return { name, ...registerHumanEye([x / 1000, y / 1000, z / 1000], points) };
  });

  const jaw: IAutoMovieHumanSharedSkeleton.IStation | undefined =
    bind.flatMap(({ stations }) => stations).find((station) => station.joints.includes("jaw"));
  if (!jaw) throw new RangeError("Missing bind station: jaw");
  const { x, y, z } = jaw.position;
  const face: ReturnType<typeof registerHumanSkinFace> =
    registerHumanSkinFace(surface, preset, joints, [1000 * z, 1000 * y, -1000 * x], sex);
  return {
    skeleton, bind, mesh, frames,
    options: {
      ...options, ...face, leftFrames, eyePieces, diagnostics: [],
      mouthPieces: buildHumanMouthPieces(face.mouth),
    },
  };
}

/** The globe that each eye pocket holds. */
const POCKETS: ReadonlyMap<string, string> = new Map([
  ["eye.pocket.mirror", "eye.globe.mirror"],
  ["eye.pocket", "eye.globe"],
]);
