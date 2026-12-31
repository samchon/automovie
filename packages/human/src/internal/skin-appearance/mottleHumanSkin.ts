import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { noiseHumanIris } from "./noiseHumanIris";

/**
 * Unevenness of the skin's colour at a rest point, from about minus to plus one
 * half with a mean of zero.
 *
 * Skin varies in patches of a few centimetres, broken up by smaller ones. Three
 * smooth fields of falling strength stand for them. They fill space, so the
 * pattern crosses from the face to the neck and from one finger to the next
 * without a seam.
 *
 * ESTIMATE: sizes and shares. The smallest patch still spans two vertices of the
 * hands and the face.
 *
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param seed Pattern, an unsigned 32-bit integer.
 */
export function mottleHumanSkin(
  x: number,
  y: number,
  z: number,
  seed: number,
): number {
  let sum: number = 0;
  for (let i: number = 0; i < FIELDS.length; ++i) {
    const [size, share]: readonly [number, number] = FIELDS[i]!;
    const depth: number = z / size;
    const layer: number = Math.floor(depth);
    const t: number = depth - layer;
    const s: number = AutoMovieGeometryUnitStepOperations.smoothstep(t);
    const own: number = seed + 7919 * i;
    sum += share * (
      (1 - s) * noiseHumanIris(x / size, y / size, own + LAYER * layer) +
      s * noiseHumanIris(x / size, y / size, own + LAYER * (layer + 1)) - 0.5
    );
  }
  return sum;
}

/** Size of a patch in metres and its share of the whole. */
const FIELDS: readonly (readonly [number, number])[] = [
  [0.043, 0.45],
  [0.017, 0.33],
  [0.0071, 0.22],
];

/** Own: step of the stream between two layers of the field. */
const LAYER: number = 104729;
