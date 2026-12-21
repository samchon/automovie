import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_CARD } from "../hair-material/HUMAN_HAIR_CARD";
import { listHumanCardStrands } from "../hair-material/listHumanCardStrands";
import { HUMAN_HAIR_FOLD } from "./HUMAN_HAIR_FOLD";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { transportHumanHairSide } from "./transportHumanHairSide";

/**
 * Lay one flat card along each guide, facing out of the skin at its root.
 *
 * Ported from any-hair's native/src/card_geometry.cpp at 9279ff132f
 * (Apache-2.0, Copyright 2026 DSH Studio) for a body card of two columns.
 * `build_strip` opens the card from 0.80 of its width over the first 0.23 of its
 * length and closes it to 0.34 from 0.54 on, `finish_strip` places the part of
 * the tile it shows, and `make_sections` takes the root's surface normal across
 * the mean of the two directions at each point and carries it along the hair. It
 * also refuses a card whose guide doubles back at a point, so a curl that
 * catches on an ear gets no card.
 *
 * A level bob clips the tile before its first strand starts fading out.
 * The comb checks the strip against indexed skin after laying it out.
 *
 * @param strands Guides in figure metres.
 * @param width Full width of a card, metres.
 * @param hem Hem of a straight bob in figure metres.
 * @param indexed Whether these cards will meet triangulated skin.
 * @param volumeCentre Optional cranial centre for volumetric normal transfer
 *   and 40-bucket inner-to-outer height layering
 *   (`SamG-Coder/HumanGenProc@63a1591eea`, `pages/head_hair.rs:236-243,474-478`, MIT).
 */
export function emitHumanHairCards(
  strands: IHumanHairStrands,
  width: number,
  hem: number | null = null,
  indexed: boolean = false,
  volumeCentre?: AutoMovieVector3Tuple,
): IAutoMovieMesh {
  const { points, starts, normals: roots }: IHumanHairStrands = strands;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const buckets: number[][] | null = volumeCentre === undefined
    ? null
    : Array.from({ length: LAYERS }, (): number[] => []);
  const rootStart: number = hem === null ? ROOT : BOB_ROOT;
  function at(index: number): AutoMovieVector3Tuple {
    return [points[3 * index]!, points[3 * index + 1]!, points[3 * index + 2]!];
  }
  for (let guide: number = 0; guide + 1 < starts.length; ++guide) {
    const first: number = starts[guide]!;
    const count: number = starts[guide + 1]! - first;
    const arcs: number[] = [0];
    const steps: AutoMovieVector3Tuple[] = [];
    for (let k: number = 1; k < count; ++k) {
      const step: AutoMovieVector3Tuple = Vector.sub(
        at(first + k),
        at(first + k - 1),
      );
      arcs.push(arcs[k - 1]! + Vector.norm(step));
      steps.push(direct(step));
    }
    if (steps.some((step: AutoMovieVector3Tuple, k: number): boolean =>
      k > 0 && Vector.dot(steps[k - 1]!, step) <= HUMAN_HAIR_FOLD)) continue;
    const base: number = positions.length / 3;
    let along: AutoMovieVector3Tuple = steps[0]!;
    const normal: AutoMovieVector3Tuple = [
      roots[3 * guide]!, roots[3 * guide + 1]!, roots[3 * guide + 2]!,
    ];
    let facing: AutoMovieVector3Tuple = normal;
    const rootRadius: number = volumeCentre === undefined
      ? 0
      : Vector.distance(at(first), volumeCentre);
    let previousHeight: number = 0;
    for (let k: number = 0; k < count; ++k) {
      const point: AutoMovieVector3Tuple = at(first + k);
      // Keep the guide rooted on the skin while leaving enough outward margin
      // that float32 rounding of all three coordinates stays outside the facet.
      if (indexed && k === 0) {
        const room: number = 2 * Vector.norm(point) / (1 << 23);
        for (const axis of [0, 1, 2] as const) point[axis] += room * normal[axis];
      }
      const next: AutoMovieVector3Tuple = direct(
        Vector.combine([
          [1, steps[Math.max(0, k - 1)]!],
          [1, steps[Math.min(count - 2, k)]!],
        ]),
      );
      if (k > 0) facing = admit(transportHumanHairSide(facing, along, next));
      along = next;
      // A normal launch has no preferred side. Use an orthogonal axis
      // only for that singular case.
      let lateral: AutoMovieVector3Tuple = Vector.unit(Vector.cross(along, facing)) ??
        direct(Vector.cross(along, Math.abs(along[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]));
      facing = Vector.cross(lateral, along);
      const v: number = arcs[k]! / arcs[count - 1]!;
      const across: number = width *
        (0.8 + 0.2 * ramp(v / 0.23)) *
        (1 - 0.66 * ramp((v - 0.54) / 0.46));
      if (hem !== null) {
        // At double width neither corner may hang below the hem.
        const rise: number = k === count - 1 ? 0 : Math.max(0, point[1] - hem) / across;
        if (Math.abs(lateral[1]) > rise) {
          const sign: number = Math.sign(lateral[1]);
          const flat: AutoMovieVector3Tuple = Vector.unit([lateral[0], 0, lateral[2]]) ??
            direct(Vector.cross(along, [0, 1, 0]));
          lateral = Vector.scale(flat, Math.sqrt(1 - rise * rise));
          lateral[1] = sign * rise;
          facing = direct(Vector.cross(lateral, along));
        }
      }
      let shaded: AutoMovieVector3Tuple = facing;
      let height: number = 0;
      if (volumeCentre !== undefined) {
        const radial: AutoMovieVector3Tuple = Vector.sub(point, volumeCentre);
        const distance: number = Vector.norm(radial);
        height = Math.max(0, distance - rootRadius);
        const outward: AutoMovieVector3Tuple =
          Vector.unit(radial) ?? facing;
        const aligned: AutoMovieVector3Tuple =
          Vector.dot(facing, outward) < 0 ? Vector.scale(facing, -1) : facing;
        shaded =
          Vector.unit(Vector.combine([[0.35, aligned], [0.65, outward]])) ??
          outward;
      }
      for (const side of [0, 1]) {
        positions.push(
          ...Vector.combine([[1, point], [(side - 0.5) * across, lateral]]),
        );
        normals.push(...shaded);
        uvs.push(
          texel(0.03 + 0.94 * side, HUMAN_HAIR_CARD.width),
          texel(rootStart + ((hem === null ? 1 : HEM) - rootStart) * v, HUMAN_HAIR_CARD.height),
        );
      }
      if (k > 0) {
        const low: number = base + 2 * k - 2;
        if (buckets !== null) {
          const layer: number = Math.min(
            LAYERS - 1,
            Math.max(0, Math.floor((height + previousHeight) * 500)),
          );
          buckets[layer]!.push(low, low + 1, low + 3, low, low + 3, low + 2);
        } else {
          indices.push(low, low + 1, low + 3, low, low + 3, low + 2);
        }
      }
      previousHeight = height;
    }
  }
  if (buckets !== null) {
    for (const bucket of buckets)
      for (let i: number = 0; i < bucket.length; ++i)
        indices.push(bucket[i]!);
  }
  if (!positions.every(Number.isFinite))
    throw new RangeError("A hair card left the representable range.");
  return { positions, normals, uvs, indices, skin: null };
}

// Retain the last third of the staggered starts for a feathered hairline.
// A level bob starts past every staggered root fade so the centre part stays filled.
const FIBRES: ReturnType<typeof listHumanCardStrands> = listHumanCardStrands();
const MAX_ROOT: number = Math.max(...FIBRES.map(({ root }): number => root));
const ROOT: number = (2 / 3) * MAX_ROOT;
const BOB_ROOT: number = MAX_ROOT;

/** Height-layered emission buckets (`SamG-Coder/HumanGenProc@63a1591eea`, `head_hair.rs:236`, MIT). */
const LAYERS: number = 40;

/** First taper of an uncut fibre, in tile coordinates. */
const HEM: number = Math.min(...FIBRES.map(({ root, tip }): number =>
  tip - HUMAN_HAIR_CARD.fade * (tip - root)));

function direct(vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return admit(Vector.unit(vector));
}

function admit(unit: AutoMovieVector3Tuple | null): AutoMovieVector3Tuple {
  if (unit === null) throw new Error("A hair guide has no direction or side.");
  return unit;
}

/** Image coordinate of a share of the tile between its outer texel centres. */
function texel(share: number, size: number): number {
  const { gutter }: typeof HUMAN_HAIR_CARD = HUMAN_HAIR_CARD;
  return (gutter + 0.5 + share * (size - 2 * gutter - 1)) / size;
}

function ramp(value: number): number {
  const x: number = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}
