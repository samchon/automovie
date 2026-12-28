import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieHumanTusk,
} from "@automovie/interface";

import type { IHumanSkinPiece } from "../../skin-rig/IHumanSkinPiece";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { checkHumanTuskSpace } from "./checkHumanTuskSpace";
import { meshHumanCrowns } from "./meshHumanCrowns";
import { reflectHumanTooth } from "./reflectHumanTooth";
import { sketchHumanGum } from "./sketchHumanGum";
import { sketchHumanTongue } from "./sketchHumanTongue";
import { sketchHumanTusk } from "./sketchHumanTusk";

/**
 * Build the teeth, the gums and the tongue behind the lips as closed meshes in
 * metres, +X forward, +Y up and +Z right.
 *
 * Each tooth is meshed alone, because neighbours stand closer together than a
 * mesh cell. All teeth of a kind share one mesh (`meshHumanCrowns`). A left tooth is
 * laid as its reflection, so a pair reflects each other to the point.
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
    readonly surface?: Parameters<typeof checkHumanTuskSpace>[2];
    readonly notes: IAutoMovieConstructionDiagnostic[];
  },
): IHumanMouthPiece[] {
  const replacements = design && new Map<string, IAutoMovieHumanTusk>(
    design.tusks.map((tusk) => [tusk.root, tusk]),
  );
  const selected: Parameters<typeof checkHumanTuskSpace>[0][number][] = [];
  const share: number = humanMouthAccuracy(accuracy);
  // A replacement and an empty socket both leave the other teeth on the same grid.
  const meshOf: ReturnType<typeof meshHumanCrowns> = meshHumanCrowns(
    teeth,
    share,
  );
  const jaw = (name: "upper" | "lower"): IHumanMouthPiece[] => {
    const row: IAutoMovieHumanToothPlacement[] = teeth.filter(
      (tooth): boolean => tooth.jaw === name,
    );
    const joint: string = name === "upper" ? "head" : "jaw";
    const crowns: IHumanMouthPiece = {
      name: `mouth.teeth.${name}`,
      joint,
      material: "human.enamel",
      positions: [],
      indices: [],
    };
    // Keep just the spans already written to the jaw. Each opposite
    // crown can reuse its partner without retaining a second mesh.
    const placed = new Map<string, {
      tooth: IAutoMovieHumanToothPlacement;
      left: boolean;
      first: number;
      end: number;
      indices: Uint32Array;
    }>();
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
      const right = left ? reflectHumanTooth(tooth) : tooth;
      const pair = placed.get(right.name);
      if (pair && pair.left !== left && samePlacement(pair.tooth, right)) {
        const { positions } = crowns;
        const base = positions.length / 3;
        for (let i = pair.first; i < pair.end; i += 3)
          positions.push(positions[i]!, positions[i + 1]!, -positions[i + 2]!);
        appendFaces(crowns.indices, base, pair.indices, left);
        placed.delete(right.name);
      } else {
        const mesh = meshOf(right);
        const first = crowns.positions.length;
        append(crowns, mesh, left);
        placed.set(right.name, { tooth: right, left, first, end: crowns.positions.length, indices: mesh.indices });
      }
    }
    return [
      crowns,
      loft(
        { name: `mouth.gum.${name}`, joint, material: "human.gingiva" },
        sketchHumanGum(row, gum, share),
      ),
    ];
  };
  const pieces = [
    ...jaw("upper"),
    ...jaw("lower"),
    loft(
      {
        name: "mouth.tongue",
        joint: "jaw",
        material: "human.tongue",
        chain: "tongue",
      },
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
    if (selected.length)
      checkHumanTuskSpace(selected, pieces, design.surface, design.notes);
  }
  return pieces;
}

/** Compare the inputs of the crown loft in the same right-hand frame. */
function samePlacement(a: IAutoMovieHumanToothPlacement, b: IAutoMovieHumanToothPlacement): boolean {
  const x = a.crown;
  const y = b.crown;
  return x.kind === y.kind && x.width === y.width && x.height === y.height &&
    x.depth === y.depth && x.neck === y.neck && x.wear === y.wear && x.recession === y.recession &&
    samePoint(a.neck, b.neck) && samePoint(a.axis, b.axis) && samePoint(a.out, b.out) && samePoint(a.along, b.along);
}

function samePoint(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean {
  return Object.is(a[0], b[0]) && Object.is(a[1], b[1]) && Object.is(a[2], b[2]);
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
  appendFaces(piece.indices, base, indices, reflected);
}

function appendFaces(target: number[], base: number, indices: Uint32Array, reflected: boolean): void {
  const [b, c]: [number, number] = reflected ? [2, 1] : [1, 2];
  for (let i: number = 0; i < indices.length; i += 3) {
    target.push(
      base + indices[i]!,
      base + indices[i + b]!,
      base + indices[i + c]!,
    );
  }
}
