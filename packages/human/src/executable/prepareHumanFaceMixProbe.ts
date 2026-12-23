import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
} from "@automovie/interface";

import { deriveHumanLidMargins } from "../internal/eye-rig/deriveHumanLidMargins";
import { viewPreparedMesh } from "../internal/skin-rig/archive/viewPreparedMesh";
import { readHumanMouthRimSides } from "../internal/skin-rig/readHumanMouthRimSides";
import type { IHumanFaceMixReading } from "./IHumanFaceMixReading";
import { prepareHumanRigidClearance } from "./prepareHumanRigidClearance";

/**
 * Read the gaps of the lips and the lids, the lips' clearance from the teeth and
 * the turned triangles of a mixed expression.
 *
 * Self-contact finds edges that enter each other. An expression that leaves the
 * lids ajar or folds the skin over enters nothing, so read those here.
 *
 * Each vertex of an upper edge is read against the lower edge at the lateral
 * position both have in the pose, since a closing lid also slides sideways. The
 * corners, where one edge passes the other's end, are not read. A triangle counts as turned when its area vector points against that
 * of rest and does not under any of the expressions in the mixture alone.
 *
 * @param prepared The skin whose edges and targets are read.
 * @returns The reading of posed positions in metres. `singles` are the positions
 *   under each expression alone, and `part` gives the posed positions of a mouth
 *   part by its name.
 */
export function prepareHumanFaceMixProbe(
  prepared: IAutoMovieHumanPreparedSkin,
): (
  posed: ArrayLike<number>,
  singles: readonly ArrayLike<number>[],
  part: (name: string) => ArrayLike<number>,
) => IHumanFaceMixReading {
  const mesh: IAutoMovieMesh = viewPreparedMesh(prepared.bodyMesh);
  const rest: ArrayLike<number> = mesh.positions;
  const indices: readonly number[] = mesh.indices as readonly number[];
  const { coordinates, owners } = prepared;
  const sides: Int8Array = readHumanMouthRimSides(indices, coordinates, owners, undefined, rest);
  const lips: IEdgePair = order(rest, filter(sides, 1), filter(sides, -1));
  const { margins } = deriveHumanLidMargins({ positions: rest, indices, coordinates, owners });
  // The person faces +X with their right side at +Z.
  const left: IEdgePair = order(rest, ...(margins.get(-1) ?? [[], []]));
  const right: IEdgePair = order(rest, ...(margins.get(1) ?? [[], []]));

  // Only a triangle that an expression moves can turn.
  const moved: Uint8Array = new Uint8Array(rest.length / 3);
  for (const target of prepared.bodyMesh.targets ?? [])
    for (const v of target.indices ?? []) moved[v] = 1;
  const faces: number[] = [];
  for (let t: number = 0; t < indices.length; t += 3)
    if (moved[indices[t]!] || moved[indices[t + 1]!] || moved[indices[t + 2]!]) faces.push(t);

  // The teeth and the gums are rigid, so one query of each serves every pose.
  const cavity: number = owners.indexOf(CAVITY);
  const [outer, inner]: Uint8Array[] = [false, true].map((lining: boolean): Uint8Array =>
    moved.map((value: number, v: number): number => value === 1 && (coordinates[3 * v] === cavity) === lining ? 1 : 0));
  type Clearance = ReturnType<typeof prepareHumanRigidClearance>;
  const hard: { name: string; lips: Clearance; lining: Clearance }[] = prepared.mouthMeshes
    .filter(({ name }: IAutoMovieHumanPreparedSkinMouthPart): boolean => /^mouth\.(teeth|gum)\./.test(name))
    .map(({ name, mesh: piece }: IAutoMovieHumanPreparedSkinMouthPart) => {
      const shape: IAutoMovieMesh = viewPreparedMesh(piece);
      return {
        name,
        lips: prepareHumanRigidClearance(shape, rest, outer!),
        lining: prepareHumanRigidClearance(shape, rest, inner!),
      };
    });

  function against(posed: ArrayLike<number>, t: number): boolean {
    const [ax, ay, az] = area(rest, indices, t);
    const [bx, by, bz] = area(posed, indices, t);
    return ax * bx + ay * by + az * bz < 0;
  }
  return (posed, singles, part) => {
    let [near, deep]: [number, number] = [Infinity, 0];
    for (const { name, lips: outside, lining } of hard) {
      near = Math.min(near, outside(posed, part(name), near));
      deep = Math.min(deep, lining(posed, part(name), deep));
    }
    const turned: number[] = [];
    let size: number = 0;
    for (const t of faces) {
      if (!against(posed, t) || singles.some((single): boolean => against(single, t))) continue;
      turned.push(t / 3);
      size += Math.hypot(...area(rest, indices, t)) / 2;
    }
    return {
      lips: measure(posed, lips),
      lids: { left: measure(posed, left), right: measure(posed, right) },
      teeth: { lips: 1000 * near, lining: 0 - 1000 * deep },
      turned: { triangles: turned, area: size * 1e6 },
    };
  };
}

/** Owner of the cavity behind the lips. The slit between them is the lips' own. */
const CAVITY: string = "mouth.sac";

/** An upper and a lower edge that meet when closed, each toward +Z. */
type IEdgePair = readonly [upper: readonly number[], lower: readonly number[]];

function filter(sides: Int8Array, side: number): number[] {
  const list: number[] = [];
  sides.forEach((value, v): void => { if (value === side) list.push(v); });
  return list;
}

function order(rest: ArrayLike<number>, a: readonly number[], b: readonly number[]): IEdgePair {
  const mean = (list: readonly number[]): number =>
    list.reduce((sum, v): number => sum + rest[3 * v + 1]!, 0) / list.length;
  const [upper, lower] = mean(a) >= mean(b) ? [a, b] : [b, a];
  const across = (list: readonly number[]): number[] =>
    [...list].sort((v, w): number => rest[3 * v + 2]! - rest[3 * w + 2]!);
  return [across(upper), across(lower)];
}

/** The greatest opening and crossing of two edges along the height, millimetres. */
function measure(posed: ArrayLike<number>, [upper, lower]: IEdgePair): IHumanFaceMixReading.IEdges {
  let open: number = 0;
  let crossed: number = 0;
  for (const v of upper) {
    const z: number = posed[3 * v + 2]!;
    // An edge that folds back passes a lateral position more than once. Its nearest part counts.
    let gap: number | undefined;
    for (let k: number = 1; k < lower.length; ++k) {
      const a: number = 3 * lower[k - 1]!;
      const b: number = 3 * lower[k]!;
      const span: number = posed[b + 2]! - posed[a + 2]!;
      const share: number = (z - posed[a + 2]!) / span;
      if (!(share >= 0 && share <= 1)) continue;
      const height: number = posed[a + 1]! + share * (posed[b + 1]! - posed[a + 1]!);
      const read: number = 1000 * (posed[3 * v + 1]! - height);
      if (gap === undefined || Math.abs(read) < Math.abs(gap)) gap = read;
    }
    if (gap === undefined) continue;
    open = Math.max(open, gap);
    crossed = Math.max(crossed, -gap);
  }
  return { open, crossed };
}

/** Twice the area vector of a triangle. */
function area(p: ArrayLike<number>, indices: ArrayLike<number>, t: number): [number, number, number] {
  const a: number = 3 * indices[t]!;
  const b: number = 3 * indices[t + 1]!;
  const c: number = 3 * indices[t + 2]!;
  const ux: number = p[b]! - p[a]!;
  const uy: number = p[b + 1]! - p[a + 1]!;
  const uz: number = p[b + 2]! - p[a + 2]!;
  const vx: number = p[c]! - p[a]!;
  const vy: number = p[c + 1]! - p[a + 1]!;
  const vz: number = p[c + 2]! - p[a + 2]!;
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}
