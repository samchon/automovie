import {
  AutoMovieGeometrySkinKeys,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieVector2,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";
import assert from "node:assert/strict";

const SIDES: number = 16;
const RINGS: number = 17;

/** Half a centimetre over the tube of 0.2 m. */
const RADIUS: number = 0.205;

/**
 * Put a sleeve of 1 m over the middle of the tube of `foldTube`. The cloth solver of Physics
 * settles it on the solved skin of each pose.
 *
 * @returns The model with the sleeve, and its skins, of which the last one is the sleeve.
 */
export function dressTube(
  bare: IAutoMovieModel,
): { readonly model: IAutoMovieModel; readonly prepared: AutoMovieGeometrySkinKeys.IModel } {
  const [tube] = bare.parts;
  assert.ok(tube?.geometry.type === "mesh");
  const skin: IAutoMovieMesh = tube.geometry.mesh;
  const chord: number = 2 * RADIUS * Math.sin(Math.PI / SIDES);
  const positions: number[] = [];
  const indices: number[] = [];
  const flat: IAutoMovieVector2[] = [];
  for (let ring: number = 0; ring < RINGS; ++ring)
    for (let side: number = 0; side < SIDES; ++side) {
      const angle: number = (2 * Math.PI * side) / SIDES;
      positions.push(RADIUS * Math.cos(angle), 0.5 + ring / (RINGS - 1), RADIUS * Math.sin(angle));
      if (ring === RINGS - 1) continue;
      for (const [along, round] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]] as const) {
        indices.push((ring + along) * SIDES + ((side + round) % SIDES));
        flat.push({ x: (ring + along) / (RINGS - 1), y: (side + round) * chord });
      }
    }
  const rest: Float64Array = Float64Array.from(positions);
  const carrier = AutoMoviePhysicsGarment.prepareCarrying({
    positions: Float64Array.from(skin.positions), indices: Array.from(skin.indices!),
  });
  assert.ok(carrier.success);
  const bound = carrier.value.bind({
    fabric: {
      id: "knit", thickness: 0.001, density: 0.2, warp: 80, weft: 40, shear: 5, bending: 0.002, damping: 0, friction: 0.5,
    },
    positions: rest, indices, flat, stretch: 0.5, held: [], ties: [], clearance: 0.001, under: [],
  });
  assert.ok(bound.success);
  const sleeve: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(skin)(
    { positions, normals: null, uvs: null, indices, skin: null },
  );
  const model: IAutoMovieModel = {
    ...bare,
    parts: [tube, { ...tube, id: "layer.sleeve", name: "sleeve", geometry: { type: "mesh", mesh: sleeve } }],
  };
  return {
    model,
    prepared: AutoMovieGeometrySkinKeys.dressModel(model, AutoMovieGeometrySkinKeys.prepareModel(model), {
      wearer: { skin: tube.id, obstacles: [] },
      layers: [{ name: "sleeve", color: { r: 1, g: 1, b: 1, a: 1, hex: null }, positions: rest, indices }],
      update: (posed, [cloth]) => {
        const findings: string[] = [];
        cloth!.set(bound.value(
          posed, [],
          (face) => findings.push(`Unoriented face ${face}`),
          (face, other) => findings.push(`Intersection of ${face} and ${other}`),
          (movement, tolerance) => findings.push(`Movement ${movement} m exceeds ${tolerance} m`),
        ));
        return { success: findings.length === 0, findings, regions: [] };
      },
    }),
  };
}
