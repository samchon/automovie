import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import type { IHumanSkinPiece } from "../../skin-rig/IHumanSkinPiece";
import { reflectHumanTooth } from "./reflectHumanTooth";
import { sketchHumanGum } from "./sketchHumanGum";
import { sketchHumanTongue } from "./sketchHumanTongue";
import { sketchHumanTooth } from "./sketchHumanTooth";

/**
 * Build the teeth, the gums and the tongue behind the lips as closed meshes in
 * metres, +X forward, +Y up and +Z right.
 *
 * Each tooth is meshed alone, because neighbours stand closer together than a
 * mesh cell. A left tooth is meshed as its reflection, so the two of a pair that
 * reflect each other share one mesh.
 *
 * The skull carries the upper teeth and gum, and the jaw the lower ones and the tongue.
 *
 * @param mouth The teeth, the gums and the tongue.
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 */
export function buildHumanMouthPieces(
  { teeth, gum, tongue }: Pick<IAutoMovieHumanOralAnatomy, "teeth" | "gum" | "tongue">,
  accuracy: number,
): IHumanMouthPiece[] {
  const share: number = humanMouthAccuracy(accuracy);
  const jaw = (name: "upper" | "lower"): IHumanMouthPiece[] => {
    const row: IAutoMovieHumanToothPlacement[] = teeth.filter((tooth): boolean => tooth.jaw === name);
    const meshes: Map<string, AutoMovieGeometryLoftAssembly.IMesh> = new Map();
    const joint: string = name === "upper" ? "head" : "jaw";
    const crowns: IHumanMouthPiece = {
      name: `mouth.teeth.${name}`,
      joint,
      material: "human.enamel",
      positions: [],
      indices: [],
    };
    for (const tooth of row) {
      if (tooth.crown.missing) continue;
      const left: boolean = tooth.side === "left";
      const placed: IAutoMovieHumanToothPlacement = left ? reflectHumanTooth(tooth) : tooth;
      const { crown, neck, axis, along, out } = placed;
      const key: string = JSON.stringify([crown, neck, axis, along, out]);
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = meshes.get(key) ??
        AutoMovieGeometryLoftAssembly.mesh(sketchHumanTooth(placed, share));
      meshes.set(key, mesh);
      append(crowns, mesh, left);
    }
    return [
      crowns,
      loft({ name: `mouth.gum.${name}`, joint, material: "human.gingiva" }, sketchHumanGum(row, gum, share)),
    ];
  };
  return [
    ...jaw("upper"),
    ...jaw("lower"),
    loft(
      { name: "mouth.tongue", joint: "jaw", material: "human.tongue", chain: "tongue" },
      sketchHumanTongue(tongue, share),
    ),
  ];
}

interface IHumanMouthPiece extends IHumanSkinPiece {
  positions: number[];
  indices: number[];
}

function loft(
  carried: Omit<IHumanSkinPiece, "positions" | "indices">,
  sketch: AutoMovieGeometryLoftAssembly.ISketch,
): IHumanMouthPiece {
  const piece: IHumanMouthPiece = { ...carried, positions: [], indices: [] };
  append(
    piece,
    AutoMovieGeometryLoftAssembly.mesh({
      type: "part",
      name: carried.name,
      sketch,
      mirrored: false,
    }),
    false,
  );
  return piece;
}

/** Add a mesh in millimetres, or its reflection across the midline. */
function append(
  piece: IHumanMouthPiece, { positions, indices }: AutoMovieGeometryLoftAssembly.IMesh, reflected: boolean,
): void {
  const base: number = piece.positions.length / 3;
  for (let i: number = 0; i < positions.length; i += 3)
    piece.positions.push(
      positions[i]! / 1000, positions[i + 1]! / 1000, (reflected ? -1 : 1) * positions[i + 2]! / 1000,
    );
  for (let i: number = 0; i < indices.length; i += 3) {
    const [b, c]: [number, number] = reflected ? [2, 1] : [1, 2];
    piece.indices.push(
      base + indices[i]!,
      base + indices[i + b]!,
      base + indices[i + c]!,
    );
  }
}
