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
 * (Apache-2.0, Copyright 2026 baitouwuya) for a body card of two columns.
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
 * @param width Full width of a card, metres, one for all or one per guide.
 * @param hem Hem of a straight bob in figure metres.
 * @param indexed Whether these cards will meet triangulated skin.
 * @param volumeCentre Optional cranial centre for volumetric normal transfer
 *   and 40-bucket inner-to-outer height layering
 *   (`SamG-Coder/HumanGenProc@63a1591eea`, `pages/head_hair.rs:236-243,474-478`, MIT).
 */
export function emitHumanHairCards(
  strands: IHumanHairStrands,
  width: number | Float64Array,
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
  const vEnd: number = hem === null ? 1 : HEM;
  const uLeft: number = texel(0.03, HUMAN_HAIR_CARD.width);
  const uRight: number = texel(0.97, HUMAN_HAIR_CARD.width);
  const arcs: number[] = [];
  for (let guide: number = 0; guide + 1 < starts.length; ++guide) {
    const first: number = starts[guide]!;
    const count: number = starts[guide + 1]! - first;
    arcs.length = count;
    arcs[0] = 0;
    const steps: AutoMovieVector3Tuple[] = [];
    for (let k: number = 1; k < count; ++k) {
      const i1: number = 3 * (first + k);
      const i0: number = i1 - 3;
      const sx: number = points[i1]! - points[i0]!;
      const sy: number = points[i1 + 1]! - points[i0 + 1]!;
      const sz: number = points[i1 + 2]! - points[i0 + 2]!;
      const len: number = Math.hypot(sx, sy, sz);
      arcs[k] = arcs[k - 1]! + len;
      steps.push(direct([sx, sy, sz]));
    }
    let folded: boolean = false;
    for (let k: number = 1; k < steps.length; ++k) {
      if (Vector.dot(steps[k - 1]!, steps[k]!) <= HUMAN_HAIR_FOLD) {
        folded = true;
        break;
      }
    }
    if (folded) continue;
    const base: number = positions.length / 3;
    let along: AutoMovieVector3Tuple = steps[0]!;
    const normal: AutoMovieVector3Tuple = [
      roots[3 * guide]!, roots[3 * guide + 1]!, roots[3 * guide + 2]!,
    ];
    let facing: AutoMovieVector3Tuple = normal;
    const f3: number = 3 * first;
    const rootRadius: number = volumeCentre === undefined
      ? 0
      : Math.hypot(
          points[f3]! - volumeCentre[0],
          points[f3 + 1]! - volumeCentre[1],
          points[f3 + 2]! - volumeCentre[2],
        );
    const totalArc: number = arcs[count - 1]!;
    const nominal: number = typeof width === "number" ? width : width[guide]!;
    const feather: number = Math.min(FEATHER, 0.25 * totalArc);
    let previousHeight: number = 0;
    for (let k: number = 0; k < count; ++k) {
      const p3: number = 3 * (first + k);
      const point: AutoMovieVector3Tuple = [points[p3]!, points[p3 + 1]!, points[p3 + 2]!];
      // Keep the guide rooted on the skin while leaving enough outward margin
      // that float32 rounding of all three coordinates stays outside the facet.
      if (indexed && k === 0) {
        const room: number = 2 * Math.hypot(point[0], point[1], point[2]) / (1 << 23);
        point[0] += room * normal[0];
        point[1] += room * normal[1];
        point[2] += room * normal[2];
      }
      const prevStep: AutoMovieVector3Tuple = steps[Math.max(0, k - 1)]!;
      const nextStep: AutoMovieVector3Tuple = steps[Math.min(count - 2, k)]!;
      const next: AutoMovieVector3Tuple = direct([
        prevStep[0] + nextStep[0],
        prevStep[1] + nextStep[1],
        prevStep[2] + nextStep[2],
      ]);
      if (k > 0) facing = admit(transportHumanHairSide(facing, along, next));
      along = next;
      // A normal launch has no preferred side. Use an orthogonal axis
      // only for that singular case.
      let lateral: AutoMovieVector3Tuple = Vector.unit(Vector.cross(along, facing)) ??
        direct(Vector.cross(along, Math.abs(along[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0]));
      facing = Vector.cross(lateral, along);
      const v: number = arcs[k]! / totalArc;
      const across: number = nominal *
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
        const rx: number = point[0] - volumeCentre[0];
        const ry: number = point[1] - volumeCentre[1];
        const rz: number = point[2] - volumeCentre[2];
        const distance: number = Math.hypot(rx, ry, rz);
        height = Math.max(0, distance - rootRadius);
        const outward: AutoMovieVector3Tuple = distance > 0
          ? [rx / distance, ry / distance, rz / distance]
          : facing;
        const flip: number =
          facing[0] * outward[0] + facing[1] * outward[1] + facing[2] * outward[2] < 0
            ? -1
            : 1;
        shaded =
          Vector.unit([
            0.35 * flip * facing[0] + 0.65 * outward[0],
            0.35 * flip * facing[1] + 0.65 * outward[1],
            0.35 * flip * facing[2] + 0.65 * outward[2],
          ]) ?? outward;
      }
      const halfAcross: number = 0.5 * across;
      const dx: number = halfAcross * lateral[0];
      const dy: number = halfAcross * lateral[1];
      const dz: number = halfAcross * lateral[2];
      positions.push(
        point[0] - dx, point[1] - dy, point[2] - dz,
        point[0] + dx, point[1] + dy, point[2] + dz,
      );
      normals.push(
        shaded[0], shaded[1], shaded[2],
        shaded[0], shaded[1], shaded[2],
      );
      const vTex: number = texel(
        arcs[k]! < feather
          ? ROOT + (GROWN - ROOT) * arcs[k]! / feather
          : GROWN + (vEnd - GROWN) * (arcs[k]! - feather) / (totalArc - feather),
        HUMAN_HAIR_CARD.height,
      );
      uvs.push(uLeft, vTex, uRight, vTex);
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
  // Detect overflow in emitted card vertex coordinates.
  for (let i: number = 0; i < positions.length; ++i)
    if (Math.abs(positions[i]!) === Infinity)
      throw new RangeError("A hair card left the representable range.");
  return { positions, normals, uvs, indices, skin: null };
}

// Retain the last third of the staggered starts for a feathered hairline.
const FIBRES: ReturnType<typeof listHumanCardStrands> = listHumanCardStrands();
const GROWN: number = Math.max(...FIBRES.map(({ root }): number => root));
const ROOT: number = (2 / 3) * GROWN;

/**
 * ESTIMATE: hair over which the staggered starts spread, metres. A share of the
 * length would leave short hair with a cut root edge.
 */
const FEATHER: number = 0.004;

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
