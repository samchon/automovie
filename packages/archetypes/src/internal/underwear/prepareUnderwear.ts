import { AutoMovieCoreGarmentWearer, AutoMovieCoreMath } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IUnderwearCorrespondence } from "./IUnderwearCorrespondence";
import type { IUnderwearFit } from "./IUnderwearFit";
import type { IUnderwearShell } from "./IUnderwearShell";
import { prepareUnderwearOffset } from "./prepareUnderwearOffset";

/**
 * Cut a stretch layer on the wearer's neutral surface. The design lines use
 * fractions of the hip-to-shoulder height and femur height. They are styling
 * choices, not anatomical estimates. Each cut shares anchors across adjacent
 * triangles, so the same edge fraction follows the posed skin without refitting.
 */
export function prepareUnderwear(
  wearer: IAutoMovieGarmentWearer,
  choices: IAutoMovieHumanUnderwear,
): IUnderwearFit {
  const correspondence: Map<IUnderwearShell, IUnderwearCorrespondence> = new Map();
  if (choices.top === "none" && choices.bottom === "none")
    return { shells: [], correspondence, offset: (): never => { throw new Error("No garment bound."); } };
  const { positions: p, indices: faces, joints } = wearer;
  const count: number = p.length / 3;
  // Undirected edges use a two-digit base-count key.
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isSafeInteger(count * count) ||
      !Number.isSafeInteger(faces.length / 3) || faces.length <= 0)
    throw new Error("Invalid wearer mesh.");
  function joint(name: AutoMovieHumanoidBone): IAutoMovieVector3 {
    const value: IAutoMovieVector3 | undefined = joints[name];
    if (!value || ![value.x, value.y, value.z].every(Number.isFinite))
      throw new Error("Missing or invalid garment joint " + name);
    return value;
  }
  const left: IAutoMovieVector3 = joint("leftUpperLeg");
  const right: IAutoMovieVector3 = joint("rightUpperLeg");
  const hip: number = (left.y + right.y) / 2;
  const span: number = Math.hypot(right.x - left.x, right.z - left.z);
  const a: IAutoMovieVector3 = joint("leftUpperArm");
  const b: IAutoMovieVector3 = joint("rightUpperArm");
  const height: number = (a.y + b.y) / 2 - hip;
  const radius: number = Math.hypot(a.x - b.x, a.z - b.z) / 2;
  const leg: number = hip -
    (joint("leftLowerLeg").y +
    joint("rightLowerLeg").y) / 2;
  if (
    ![height, radius, span, leg].every((x: number): boolean => Number.isFinite(x) && x > 0)
  )
    throw new Error("Invalid garment landmarks.");
  const originX: number = (left.x + right.x) / 2;
  const originZ: number = (left.z + right.z) / 2;
  const shiftX: number = (a.x + b.x) / 2 - originX;
  const shiftZ: number = (a.z + b.z) / 2 - originZ;
  const { r, g, b: blue } = AutoMovieCoreMath.srgbHexToLinearColor(
    choices.color,
  );
  const rgb: number[] = [r, g, blue];
  const accepted: Uint8Array | undefined = wearer.accepts
    ? new Uint8Array(count)
    : undefined;
  const min: number = choices.bottom === "none" ? 0.3 * height : -0.65 * leg;
  const max: number = choices.top === "none" ? 0.4 * height : 1.3 * height;
  for (let i: number = 0; i < count; ++i) {
    const y: number = p[3 * i + 1]! - hip;
    if (
      !Number.isFinite(p[3 * i]) ||
      !Number.isFinite(y) ||
      !Number.isFinite(p[3 * i + 2])
    )
      throw new Error("Nonfinite wearer position.");
    if (accepted && y >= min && y <= max && wearer.accepts!(i)) accepted[i] = 1;
  }
  const rows: Uint32Array | undefined = AutoMovieCoreGarmentWearer.rows(
    wearer,
    accepted && ((row: number): boolean => accepted[row] === 1),
  );
  const split: Uint8Array | undefined = rows && new Uint8Array(count);
  if (rows && split)
    for (let i: number = 0; i < count; ++i)
      if (rows[i] !== i) split[rows[i]!] = 1;
  const shells: IUnderwearShell[] = [];
  const field: Float64Array = new Float64Array(count);
  if (choices.bottom !== "none") cut(choices.bottom);
  if (choices.top !== "none") cut(choices.top);
  const offset: IUnderwearFit["offset"] = prepareUnderwearOffset(
    wearer,
    shells,
    rows,
  );
  // The cut field is dead. Reuse it as normal storage when it fits.
  for (const shell of shells)
    offset(p, shell, field.length >= shell.positions.length ? field : undefined);
  return { shells, correspondence, offset };

  function cut(name: "bra" | "briefs" | "boxerBriefs"): void {
    const top: boolean = name === "bra";
    const sx: number = top
      ? (b.x - a.x) / (2 * radius)
      : (right.x - left.x) / span;
    const sz: number = top
      ? (b.z - a.z) / (2 * radius)
      : (right.z - left.z) / span;
    const shell: IUnderwearShell = {
      name,
      positions: [],
      indices: [],
      colors: [],
      sources: [],
      partners: [],
      blends: [],
    };
    for (let i: number = 0; i < count; ++i) {
      if (rows && rows[i] !== i) continue;
      const y: number = p[3 * i + 1]! - hip;
      const t: number = y / height;
      if ((accepted && !accepted[i]) || t > (top ? 1.3 : 0.4) ||
          (top ? t < 0.3 : y < -0.65 * leg)) {
        field[i] = -height;
        continue;
      }
      const dx: number = p[3 * i]! - (originX + t * shiftX);
      const dz: number = p[3 * i + 2]! - (originZ + t * shiftZ);
      const u: number = Math.abs(dx * sx + dz * sz) / radius;
      if (top) {
        // An elliptical scoop rises from 87% to 104% of the torso.
        // Its vertical tangent and the parabolic armhole continue over
        // the shoulder as a strap from 50% to 84% of the half span.
        const neck: number = Math.hypot(u / 0.5, Math.max(0, 1.04 - t) / 0.17) -
          1;
        const drop: number = Math.max(0, 1.08 - t) / 0.54;
        const outer: number = 0.84 + 0.26 * drop * drop;
        field[i] =
          Math.min(y - 0.54 * height, neck * 0.5 * radius, (outer - u) * radius);
        continue;
      }
      const lower: number = name === "briefs"
        ? -leg * Math.max(0.026, 0.26 - 0.35 * u)
        : -0.45 * leg;
      field[i] = Math.min(y - lower, height * 0.205 - y);
    }
    const vertices: Map<number, number> = new Map();
    const welded: Map<number, number> = new Map();
    const patterns: Map<number, number[]> = new Map();
    function put(i: number, j: number, a: number, b: number): number {
      if (i > j) [i, j] = [j, i];
      const key: number = i * count + j;
      const found: number | undefined = vertices.get(key);
      if (split && (split[i] || split[j])) {
        const pattern: number = a <= b ? a * count + b : b * count + a;
        // The representative edge may never occur on either panel. Record
        // only the edges that actually occur in the cut.
        if (!welded.has(pattern)) {
          let group: number[] | undefined = patterns.get(key);
          if (!group) {
            group = [];
            patterns.set(key, group);
          }
          group.push(pattern);
          welded.set(pattern, key);
        }
      }
      if (found !== undefined) return found;
      const f: number = i === j ? 0 : field[i]! / (field[i]! - field[j]!);
      const index: number = shell.sources.length;
      vertices.set(key, index);
      shell.sources.push(i);
      shell.partners.push(j);
      shell.blends.push(f);
      for (let k = 0; k < 3; ++k)
        shell.positions.push(p[3 * i + k]! * (1 - f) + p[3 * j + k]! * f);
      const y: number = shell.positions[3 * index + 1]! - hip;
      const band: boolean = top ? y < 0.595 * height : y > 0.145 * height;
      const edge: boolean = i !== j || field[i]! < 0.006 * height;
      for (const channel of rgb)
        shell.colors.push(edge ? channel * 0.6 + 0.28 : band ? channel * 0.38 : channel);
      return index;
    }
    const polygon: number[] = [];
    for (let i = 0; i < faces.length; i += 3) {
      const a: number = faces[i]!;
      const b: number = faces[i + 1]!;
      const c: number = faces[i + 2]!;
      const first: number = rows ? rows[a]! : a;
      const second: number = rows ? rows[b]! : b;
      const third: number = rows ? rows[c]! : c;
      // Validate all three references even when the face collapses at a seam.
      if (!Number.isFinite(field[first]) || !Number.isFinite(field[second]) ||
          !Number.isFinite(field[third])) throw new Error("Invalid wearer face.");
      // A tangent point or edge alone cannot contribute a triangle.
      if (field[first]! <= 0 && field[second]! <= 0 && field[third]! <= 0)
        continue;
      if (first === second || second === third || third === first) continue;
      polygon.length = 0;
      let prior: number = third;
      let source: number = c;
      for (let j = 0; j < 3; ++j) {
        const next: number = j === 0 ? first : j === 1 ? second : third;
        const target: number = j === 0 ? a : j === 1 ? b : c;
        const before: number = field[prior]!;
        const after: number = field[next]!;
        if ((before < 0 && after > 0) || (before > 0 && after < 0))
          polygon.push(put(prior, next, source, target));
        if (after >= 0) polygon.push(put(next, next, target, target));
        prior = next;
        source = target;
      }
      for (let j = 2; j < polygon.length; ++j)
        shell.indices.push(polygon[0]!, polygon[j - 1]!, polygon[j]!);
    }
    if (!shell.indices.length)
      throw new Error("Missing garment surface for " + name);
    shells.push(shell);
    correspondence.set(shell, {
      stride: count,
      welded,
      patterns,
      render: vertices,
    });
  }
}
