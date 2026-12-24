import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { sketchHumanGum } from "./sketchHumanGum";
import { sketchHumanTongue } from "./sketchHumanTongue";
import { sketchHumanTooth } from "./sketchHumanTooth";

/**
 * Build the teeth, the gums and the tongue behind the lips as closed meshes in
 * metres, +X forward, +Y up and +Z right.
 *
 * Each tooth is meshed alone, because neighbours stand closer together than a
 * mesh cell. The left teeth reflect the right ones.
 */
export function buildHumanMouthPieces(
  { teeth, tongue }: Pick<IAutoMovieHumanOralAnatomy, "teeth" | "tongue">,
): IHumanMouthPiece[] {
  const jaw = (name: "upper" | "lower"): IHumanMouthPiece[] => {
    const right: IAutoMovieHumanToothPlacement[] =
      teeth.filter((tooth): boolean => tooth.jaw === name && tooth.neck[2] > 0);
    const crowns: IHumanMouthPiece = {
      name: `mouth.teeth.${name}`,
      positions: [],
      indices: [],
    };
    for (const tooth of right) {
      const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh(
        sketchHumanTooth(tooth),
      );
      append(crowns, mesh, false);
      append(crowns, mesh, true);
    }
    return [crowns, loft(`mouth.gum.${name}`, sketchHumanGum(right))];
  };
  return [
    ...jaw("upper"),
    ...jaw("lower"),
    loft("mouth.tongue", sketchHumanTongue(tongue)),
  ];
}

interface IHumanMouthPiece {
  name: string;
  positions: number[];
  indices: number[];
}

function loft(
  name: string,
  sketch: AutoMovieGeometryLoftAssembly.ISketch,
): IHumanMouthPiece {
  const piece: IHumanMouthPiece = { name, positions: [], indices: [] };
  append(
    piece,
    AutoMovieGeometryLoftAssembly.mesh({
      type: "part",
      name,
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
