import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieModel,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { stageOne } from "./stageOne";

const SIDES: number = 16;
const RINGS: number = 17;
const RADIUS: number = 0.2;

/**
 * Create a tube of 2 m whose halves touch when it folds in its middle, with the motion that
 * folds it to 140 degrees and opens it again.
 *
 * @param names Ids of the lower and the upper link.
 * @param seconds How long it folds, and then opens.
 */
export function foldTube(
  [lower, upper]: readonly [string, string] = ["lower", "upper"],
  seconds: number = 1,
): { readonly model: IAutoMovieModel; readonly motion: IAutoMovieStagedMotion } {
  const positions: number[] = [];
  const normals: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  const vertexRegions: number[] = [];
  for (let ring: number = 0; ring < RINGS; ++ring) {
    const y: number = (2 * ring) / (RINGS - 1);
    const t: number = Math.min(1, Math.max(0, (y - 0.75) / 0.5));
    const child: number = t * t * (3 - 2 * t);
    for (let side: number = 0; side < SIDES; ++side) {
      const angle: number = (2 * Math.PI * side) / SIDES;
      positions.push(RADIUS * Math.cos(angle), y, RADIUS * Math.sin(angle));
      normals.push(Math.cos(angle), 0, Math.sin(angle));
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - child, child, 0, 0);
      vertexRegions.push(ring < 8 ? 0 : ring > 8 ? 1 : -1);
      if (ring === RINGS - 1) continue;
      const a: number = ring * SIDES + side;
      const b: number = ring * SIDES + ((side + 1) % SIDES);
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  const joints: IAutoMovieRig["joints"] = [{
    id: "fold", parent: lower, child: upper,
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }];
  const turn: number = 140 / seconds;
  return {
    model: {
      id: "tube", name: "tube", origin: "generated", skeleton: null, materials: [], asset: null, body: null,
      rig: {
        rig: {
          type: "rig", id: "tube", location: { file: "rigs.ts", line: 1, column: 1 }, joints,
          links: [lower, upper].map((id) => ({ id, mass: null, solids: [] })),
        },
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      parts: [{
        id: "tube", name: "tube", material: null, attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: {
          positions, normals, uvs: null, indices,
          skin: { joints: [lower, upper], boneIndices, weights, method: "dual-quaternion" },
          contact: {
            regions: [0, 1].map((region): IAutoMovieImplicitRegion => {
              const field: IAutoMovieImplicitRegion | null = AutoMovieGeometryImplicitSkinning.fitRegion(
                positions, normals, vertexRegions.flatMap((of, i): number[] => of === region ? [i] : []),
                [0, region, 0, 0, region + 1, 0], [region === 1, region === 0], 40,
              );
              assert.ok(field);
              return field;
            }),
            vertexRegions, carriers: [lower, upper], pairs: [[0, 1]], clearance: 0.00025,
          },
        } },
      }],
    },
    motion: stageOne({ links: [lower, upper], joints }, [{ times: [0, seconds, 2 * seconds], coefficients: [0, turn, 0, 0, 140, -turn, 0, 0] }]),
  };
}
