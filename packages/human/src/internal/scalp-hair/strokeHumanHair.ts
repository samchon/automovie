import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { faceHumanHair } from "./faceHumanHair";

/**
 * Draw fine strokes of single hairs over the strips that carry them.
 *
 * A strip has a smooth face and a straight edge, and the strokes break both. Every hair
 * can give one, along the piece of it that lies most open, at the rim of its lock, at
 * the part, the temple or the cheek. A quarter of them run over the whole hair and keep
 * the outline. Roots, middles, tips and whole hairs share the vertices, and a lock that
 * has given one waits for the others.
 *
 * A stroke is a ribbon that shows only its outer side, since one seen through the crown
 * would lie as a dark hair over the light ones. Its place along the picture of
 * `drawHumanHairStroke` says how far it has faded in or out.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the detail strands of its
 *   portrait, choice, reduction and form, and the part of the way over which their roots
 *   fade at the outline. The light at a place comes from the share of the sky and not from a
 *   bake of 66 views
 *
 * @param strands Hair of the cut.
 * @param sky Share of the sky's light at every point.
 * @param colours Colour of every point, three factors each.
 * @param cards Strips over the hair that may give strokes.
 * @param centre Middle of the head, figure metres.
 * @param vertices Vertices of all strokes, at most.
 */
export function strokeHumanHair(
  strands: IHumanHairStrands,
  sky: Float32Array,
  colours: Float32Array,
  cards: readonly IHumanHairLockCard[],
  centre: AutoMovieVector3Tuple,
  vertices: number,
): IAutoMovieMesh {
  const { points, positions: way }: IHumanHairStrands = strands;
  const end: number = points - 1;
  const block: number = Math.max(1, Math.ceil(end / PIECES));
  const near: number = Math.ceil(block / 2);
  const bins: readonly IStroke[][] = pick();
  const whole: boolean = bins.reduce((
    sum: number,
    { length }: IStroke[],
  ): number => sum + length, 0) * 2 * points <=
    vertices;

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const spent: number[] = [0, 0, 0, 0];
  const cursor: number[] = [0, 0, 0, 0];
  const arc: Float64Array = new Float64Array(points);
  while (positions.length / 3 + 4 <= vertices) {
    let pool: number = -1;
    for (let i: number = 0; i < 4; ++i)
      if (
        cursor[i]! < bins[i]!.length &&
        (pool < 0 ||
        spent[i]! / SHARES[i]! < spent[pool]! / SHARES[pool]!)
      )
        pool = i;
    if (pool < 0) break;
    const { hair, from, to }: IStroke = bins[pool]![cursor[pool]++]!;
    const first: number = whole ? 0 : from;
    const last: number = whole ? end : to;
    const nodes: readonly number[] = reduce(hair, first, last);
    if (
      nodes.length < 2 ||
      first > 0 && nodes.length === 2 ||
      2 * nodes.length + positions.length / 3 > vertices
    )
      continue;
    spent[pool]! += 2 * nodes.length;
    draw(hair, nodes, last);
  }
  return { positions, indices, normals, uvs, colors, skin: null };

  /** Score every hair and sort the strokes by what they show: root, middle, tip or all of it. */
  function pick(): readonly IStroke[][] {
    const out: IStroke[][] = [[], [], [], []];
    const seen: Set<number> = new Set();
    const pieces: number = Math.ceil(end / block);
    cards.forEach((
      { group: { members }, paths }: IHumanHairLockCard,
      lock: number,
    ): void => {
      members.forEach((hair: number, m: number): void => {
        if (seen.has(hair)) return;
        seen.add(hair);
        const scores: number[] = Array.from({ length: pieces }, (
          _: unknown,
          piece: number,
        ): number => {
          const j: number = Math.min(end, piece * block + near);
          const at: number = 3 * (points * hair + j);
          const ahead: number = way[at]! - centre[0] + 0.01;
          const up: number = way[at + 1]! - centre[1];
          const aside: number = Math.abs(way[at + 2]! - centre[2]);
          const rim: number = Math.min(1.4, Math.max(
            Math.abs(paths[3 * (points * m + j)]!), Math.abs(paths[3 * (points * m + j) + 1]!),
          ));
          const part: boolean = piece === 0 && up > 0.047 && aside < 0.024;
          const temple: boolean = ahead > 0.018 && Math.abs(aside - 0.076) < 0.026 && up > -0.11 && up < 0.03;
          const cheek: boolean = ahead > 0.057 && up > -0.145 && up < 0.034 && aside < 0.127;
          const focus: number = 1 + (part ? 0.42 : 0) + (temple ? 0.43 : 0) + (cheek ? 0.34 : 0) + (ahead > 0.06 ? 0.13 : 0);
          return (0.13 + Math.sqrt(sky[points * hair + j]!)) * (0.82 + 0.28 * rim) * focus;
        });
        const peak: number = Math.max(...scores);
        const best: number = scores.indexOf(peak);
        const total: number = scores.reduce((
          sum: number,
          value: number,
        ): number => sum + value, 0);
        const kind: number = chance(hair + 193) < 0.28 ? 3 : best === 0 ? 0 : best === pieces - 1 ? 2 : 1;
        let from: number = 0;
        let to: number = end;
        if (kind !== 3) {
          const start: number = best * block;
          from = Math.max(0, start - (best > 0 && scores[best - 1]! > 0.62 * peak ? block : near));
          to = Math.min(end, start + block + (best + 1 < pieces && scores[best + 1]! > 0.62 * peak ? block : near));
          if (from < 3) from = 0;
          if (end - to < 3) to = end;
        }
        out[kind]!.push({ hair, lock, from, to, score: (peak + 0.35 * total / pieces) * (0.81 + 0.38 * chance(hair + 25)) });
      });
    });
    for (const list of out) {
      list.sort(
        (a: IStroke, b: IStroke): number => b.score - a.score || a.hair - b.hair,
      );
      const given: Map<number, number> = new Map();
      for (const stroke of list) {
        const before: number = given.get(stroke.lock) ?? 0;
        stroke.score /= Math.sqrt(1 + 0.44 * before);
        given.set(stroke.lock, before + 1);
      }
      list.sort(
        (a: IStroke, b: IStroke): number => b.score - a.score || a.hair - b.hair,
      );
    }
    return out;
  }

  /**
   * Leave out the stations whose loss moves the hair by less than 0.38 mm. What is left may
   * still bend and fade: it counts by the length of the hair and not by its stations, or a
   * hair with many of them would spend the vertices of several.
   */
  function reduce(hair: number, from: number, to: number): readonly number[] {
    const base: number = 3 * points * hair;
    const nodes: number[] = [];
    for (let j: number = 0; j < points; ++j) {
      const at: number = base + 3 * j;
      const [dx, dy, dz]: [number, number, number] = j === 0
        ? [0, 0, 0]
        : [
            way[at]! - way[at - 3]!,
            way[at + 1]! - way[at - 2]!,
            way[at + 2]! - way[at - 1]!,
          ];
      arc[j] = (arc[j - 1] ?? 0) + Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (j < from || j > to) continue;
      if (
        nodes.length === 0 ||
        arc[j]! - arc[nodes[nodes.length -
        1]!]! > 0.00001
      )
        nodes.push(j);
      else if (j === end) nodes[nodes.length - 1] = j;
    }
    if (nodes.length < 2 || arc[to]! - arc[from]! < 0.0001) return [];
    const out: number[] = [nodes[0]!];
    const reach: number = Math.min(BEND, (arc[to]! - arc[from]!) / 3);
    refine(0, nodes.length - 1);
    return out;

    function refine(low: number, high: number): void {
      const [a, b]: number[] = [nodes[low]!, nodes[high]!];
      const [p, q]: number[] = [base + 3 * a!, base + 3 * b!];
      let worst: number = 0;
      let split: number = 0;
      for (let m: number = low + 1; m < high; ++m) {
        const at: number = base + 3 * nodes[m]!;
        const t: number = (arc[nodes[m]!]! - arc[a!]!) / (arc[b!]! - arc[a!]!);
        let error: number = 0;
        for (let k: number = 0; k < 3; ++k) {
          const delta: number = way[p! +
            k]! + t * (way[q! +
            k]! -
            way[p! +
            k]!) -
            way[at +
            k]!;
          error += delta * delta;
        }
        if (error > worst) {
          worst = error;
          split = m;
        }
      }
      if (
        high - low > 1 &&
        (arc[b!]! - arc[a!]! > reach ||
        worst > ERROR * ERROR)
      ) {
        if (worst <= ERROR * ERROR) split = (low + high) >> 1;
        refine(low, split);
        refine(split, high);
      } else out.push(b!);
    }
  }

  function draw(hair: number, nodes: readonly number[], last: number): void {
    const base: number = 3 * points * hair;
    const radius: number = RADIUS * (0.84 + 0.32 * chance(hair + 1297));
    const roll: number = 2 * chance(hair + 6407) - 1;
    const start: number = arc[nodes[0]!]!;
    const length: number = arc[nodes[nodes.length - 1]!]! - start;
    let before: AutoMovieVector3Tuple | null = null;
    nodes.forEach((j: number, k: number): void => {
      const at: number = base + 3 * j;
      const along: number = arc[j]! / arc[end]!;
      const [a, b]: number[] = [base + 3 * nodes[Math.max(0, k - 1)]!, base + 3 * nodes[Math.min(nodes.length - 1, k + 1)]!];
      const [tx, ty, tz]: AutoMovieVector3Tuple =
        unit(way[b!]! - way[a!]!, way[b! + 1]! - way[a! + 1]!, way[b! + 2]! - way[a! + 2]!) ?? [0, -1, 0];
      const face: AutoMovieVector3Tuple = faceHumanHair(way[at]! - centre[0], way[at + 1]! - centre[1], way[at + 2]! - centre[2]);
      // Strips that all lie flat on the head would vanish together at its outline. Toward the
      // roots they should: a hair is seen there from its side, and would stand out as a hook.
      const nx: number = face[0] + roll * 0.46 * U.smoothstepBetween(0.15, 0.42, along) *
        (1 - U.smoothstepBetween(0, 0.55, Math.abs(face[0])));
      const [, ny, nz]: AutoMovieVector3Tuple = face;
      let across: AutoMovieVector3Tuple = (square([ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx]) ??
        square(Math.abs(ty) < 0.8 ? [0, 1, 0] : [1, 0, 0]))!;
      if (before !== null) {
        const prior: AutoMovieVector3Tuple = square(before) ?? across;
        const sign: number = across[0] * prior[0] + across[1] * prior[1] + across[2] * prior[2] < 0 ? -1 : 1;
        across = square([
          sign * across[0] + 0.55 * prior[0], sign * across[1] + 0.55 * prior[1], sign * across[2] + 0.55 * prior[2],
        ]) ?? across;
      }
      before = across;
      const out: AutoMovieVector3Tuple = [
        across[1] * tz - across[2] * ty, across[2] * tx - across[0] * tz, across[0] * ty - across[1] * tx,
      ];
      const side: number = out[0] * face[0] + out[1] * face[1] + out[2] * face[2] < 0 ? -1 : 1;
      const normal: AutoMovieVector3Tuple = unit(
        face[0] + 0.28 * (side * out[0] - face[0]), face[1] + 0.28 * (side * out[1] - face[1]),
        face[2] + 0.28 * (side * out[2] - face[2]),
      ) ?? face;
      const share: number = (arc[j]! - start) / length;
      const fade: number =
        (start === 0
          ? 0.2 + 0.8 * U.smoothstepBetween(0, 0.12, along)
          : U.smoothstepBetween(0, 0.21, share)) *
        (last === end ? 1 - U.smoothstepBetween(0.73, 1, along) : 1 - U.smoothstepBetween(0.74, 1, share));
      const half: number = radius * (0.055 + 0.945 * fade);
      const row: number = positions.length / 3;
      for (const sign of [-1, 1]) {
        positions.push(way[at]! + sign * half * across[0], way[at + 1]! + sign * half * across[1], way[at + 2]! + sign * half * across[2]);
        normals.push(...normal);
        for (let c: number = 0; c < 3; ++c) colors.push(colours[at + c]!);
        uvs.push((sign + 1) / 2, fade === 1 ? 0.25 + 0.5 * share : share < 0.5 ? fade / 4 : 1 - fade / 4);
      }
      if (k > 0) indices.push(row - 2, row - 1, row, row, row - 1, row + 1);

      /** The part of a way that is square to the hair. */
      function square(
        [x, y, z]: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple | null {
        const lean: number = x * tx + y * ty + z * tz;
        return unit(x - lean * tx, y - lean * ty, z - lean * tz);
      }
    });
  }
}

/** One piece of a hair that can be drawn. */
interface IStroke {
  readonly hair: number;
  readonly lock: number;
  readonly from: number;
  readonly to: number;
  score: number;
}

function unit(x: number, y: number, z: number): AutoMovieVector3Tuple | null {
  const norm: number = Math.sqrt(x * x + y * y + z * z);
  return norm < 1e-6 ? null : [x / norm, y / norm, z / norm];
}

/** One number from zero to one for each whole number. */
function chance(value: number): number {
  let k: number = Math.imul(value + 1, 0x9e3779b1);
  k = Math.imul(k ^ (k >>> 16), 0x85ebca77);
  return ((k ^ (k >>> 13)) >>> 0) / 4294967296;
}

/** Pieces of a hair that are scored. */
const PIECES: number = 6;

/** Shares of the vertices for roots, middles, tips and whole hairs. */
const SHARES: readonly number[] = [0.24, 0.28, 0.23, 0.25];

/** Farthest that a reduced stroke leaves its hair, metres. */
const ERROR: number = 0.00038;

/** Derived: three of the 23 steps of the source's long hair, over which a stroke may run straight, metres. */
const BEND: number = 0.039;

/** Half width of a stroke, whose edges fade, metres. */
const RADIUS: number = 0.00015;
