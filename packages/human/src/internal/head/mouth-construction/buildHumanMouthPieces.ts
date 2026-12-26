import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieHumanTusk,
} from "@automovie/interface";

import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import type { IHumanSkinPiece } from "../../skin-rig/IHumanSkinPiece";
import { checkHumanTuskSpace } from "./checkHumanTuskSpace";
import { reflectHumanTooth } from "./reflectHumanTooth";
import { sketchHumanGum } from "./sketchHumanGum";
import { sketchHumanTongue } from "./sketchHumanTongue";
import { sketchHumanTooth } from "./sketchHumanTooth";
import { sketchHumanTusk } from "./sketchHumanTusk";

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
  design?: {
    readonly tusks: readonly IAutoMovieHumanTusk[];
    readonly surface?: IHumanSurface;
    readonly notes: IAutoMovieConstructionDiagnostic[];
  },
): IHumanMouthPiece[] {
  const replacements = design && new Map<string, IAutoMovieHumanTusk>(
    design.tusks.map((tusk) => [tusk.root, tusk]),
  );
  const selected: Parameters<typeof checkHumanTuskSpace>[0][number][] = [];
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
      const tusk = replacements?.get(tooth.name);
      if (tusk && design) {
        replacements!.delete(tooth.name);
        // Build in the actual frame of the root. Ordinary reflected pairs
        // may still share their meshes, even beside a unilateral replacement.
        const drawing = sketchHumanTusk(tooth, tusk, share, design.notes);
        if (drawing) {
          const start: number = crowns.indices.length;
          append(crowns, drawing, false);
          selected.push({ tusk, crowns, start, end: crowns.indices.length });
          continue;
        }
      }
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
  const pieces = [
    ...jaw("upper"),
    ...jaw("lower"),
    loft(
      { name: "mouth.tongue", joint: "jaw", material: "human.tongue", chain: "tongue" },
      sketchHumanTongue(tongue, share),
    ),
  ];
  if (design && replacements) {
    for (const { root, exposedLength } of replacements.values())
      design.notes.push({
        node: "mouth.teeth." + root,
        contract: "a present tooth at the selected root",
        detail: `No root for the requested ${exposedLength} mm crown. The gap remains.`,
      });
    if (selected.length) checkHumanTuskSpace(selected, pieces, design.surface, design.notes);
  }
  return pieces;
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
    }),
    false,
  );
  return piece;
}

/** Add a mesh in millimetres, or its reflection across the midline. */
function append(
  piece: IHumanMouthPiece, { positions, indices }: Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "indices">, reflected: boolean,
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
