import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_CLOSED } from "../head/mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanTongueContactFit } from "./IHumanTongueContactFit";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { smoothstep5 } from "./smoothstep5";

/**
 * Fit a voiced tongue to its contact and the air side of the posed lining.
 *
 * VocalTractLab orders transverse sections before restricting them to the
 * oral profiles (backend df30392f, VocalTract.cpp, calcTongue L4021-4120 and
 * calcTongueRibs L4774-5013). Carry each
 * section with the jaw, distribute the articulation over the contact region
 * and find the roof along the height of each column. A closest-point
 * projection sent several forward sections to the same patch of palate.
 * Invert each vertex's helper skin map for the residual and its normals.
 *
 * A gesture that cannot stay in the air is still made. A vertex that starts in
 * the tissue goes along without limiting the others, and a vertex whose skin
 * map has no inverse keeps the shift it had.
 *
 * @param notes Takes one entry for each fault of the gesture.
 */
export function fitHumanTongueContact(
  input: IHumanTongueContactFit,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IAutoMovieMeshMorphTarget {
  const { tongue, carried, posed, matrices, point, target, radius }: IHumanTongueContactFit = input;
  const count: number = posed.length / 3;
  const rest: ArrayLike<number> =
    readPreparedMeshBuffers(tongue)?.positions ?? tongue.positions;
  let nearest: number = 0;
  let minimum: number = Infinity;
  let root: number = Infinity;
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const dx: number = rest[i]! - point[0];
    const dy: number = rest[i + 1]! - point[1];
    const dz: number = rest[i + 2]! - point[2];
    const square: number = dx * dx + dy * dy + dz * dz;
    root = Math.min(root, rest[i]!);
    if (square < minimum) {
      nearest = i;
      minimum = square;
    }
  }
  const advance: number = target[0] - carried[nearest]!;
  const lift: number = target[1] - carried[nearest + 1]!;
  const clearance: number = HUMAN_MOUTH_CLOSED / 1000;
  const transition: number = Math.sqrt(
    clearance * HUMAN_MOUTH_PRIOR_MUCOSA / 1000,
  );
  let crest: number = -Infinity;
  if (input.teeth !== undefined && advance > 0)
    for (let i: number = 0; i < input.teeth.length; i += 3)
      if (
        input.teeth[i]! > carried[nearest]! &&
        Math.abs(input.teeth[i + 2]!) < advance
      )
        crest = Math.max(crest, input.teeth[i + 1]! + clearance);
  // Scalar Cramer 3x3 solve matching `AutoMovieGeometrySolidVector.solve3` bit-for-bit
  // with zero per-vertex tuple allocations and cached `(x12, det)` across both
  // position residual and posed-normal inverse calls.
  const invCache: Float64Array = new Float64Array(4 * count);
  const invCached: Uint8Array = new Uint8Array(count);
  const singular: Uint8Array = new Uint8Array(count);
  function back(v: number, delta: readonly number[], out: number[]): void {
    if (singular[v] === 1) {
      out.fill(0, 0, 3);
      return;
    }
    const m: number = 9 * v;
    const c00: number = matrices[m]!;
    const c01: number = matrices[m + 3]!;
    const c02: number = matrices[m + 6]!;
    const c10: number = matrices[m + 1]!;
    const c11: number = matrices[m + 4]!;
    const c12: number = matrices[m + 7]!;
    const c20: number = matrices[m + 2]!;
    const c21: number = matrices[m + 5]!;
    const c22: number = matrices[m + 8]!;
    const b0: number = delta[0]!;
    const b1: number = delta[1]!;
    const b2: number = delta[2]!;
    const invOff: number = 4 * v;
    let x12_0: number;
    let x12_1: number;
    let x12_2: number;
    let det: number;
    if (invCached[v] === 1) {
      x12_0 = invCache[invOff]!;
      x12_1 = invCache[invOff + 1]!;
      x12_2 = invCache[invOff + 2]!;
      det = invCache[invOff + 3]!;
    } else {
      x12_0 = c11 * c22 - c12 * c21;
      x12_1 = c12 * c20 - c10 * c22;
      x12_2 = c10 * c21 - c11 * c20;
      det = c00 * x12_0 + c01 * x12_1 + c02 * x12_2;
      const c0Sq: number = c00 * c00 + c01 * c01 + c02 * c02;
      const c1Sq: number = c10 * c10 + c11 * c11 + c12 * c12;
      const c2Sq: number = c20 * c20 + c21 * c21 + c22 * c22;
      const prodSq: number = c0Sq * c1Sq * c2Sq;
      if (!(prodSq > 0 && prodSq < 1e200 && det * det > 1e-26 * prodSq)) {
        const size: number =
          Math.hypot(c00, c01, c02) *
          Math.hypot(c10, c11, c12) *
          Math.hypot(c20, c21, c22);
        if (Math.abs(det) <= 1e-14 * size) {
          singular[v] = 1;
          out.fill(0, 0, 3);
          return;
        }
      }
      invCache[invOff] = x12_0;
      invCache[invOff + 1] = x12_1;
      invCache[invOff + 2] = x12_2;
      invCache[invOff + 3] = det;
      invCached[v] = 1;
    }
    const xb2_0: number = b1 * c22 - b2 * c21;
    const xb2_1: number = b2 * c20 - b0 * c22;
    const xb2_2: number = b0 * c21 - b1 * c20;
    const x1b_0: number = c11 * b2 - c12 * b1;
    const x1b_1: number = c12 * b0 - c10 * b2;
    const x1b_2: number = c10 * b1 - c11 * b0;
    out[0] = (b0 * x12_0 + b1 * x12_1 + b2 * x12_2) / det;
    out[1] = (c00 * xb2_0 + c01 * xb2_1 + c02 * xb2_2) / det;
    out[2] = (c00 * x1b_0 + c01 * x1b_1 + c02 * x1b_2) / det;
  }
  const shift: Float64Array = new Float64Array(posed.length);
  // Vertices of the first pass that need no second look: 1 stands free where
  // the gesture takes it, 2 starts in the tissue.
  const settled: Uint8Array = new Uint8Array(count);
  const solved: number[] = [0, 0, 0];
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  const deltaScratch: AutoMovieVector3Tuple = [0, 0, 0];
  const fastAdmissible:
    | ((px: number, py: number, pz: number, clearance: number) => boolean)
    | undefined = input.isAdmissible;
  function admissible(pointToTest: readonly number[]): boolean {
    if (fastAdmissible !== undefined)
      return fastAdmissible(
        pointToTest[0]!,
        pointToTest[1]!,
        pointToTest[2]!,
        clearance,
      );
    const hit: IAutoMovieSignedMeshQueryHit = input.query(pointToTest);
    return hit.boundary || hit.signedDistance >= clearance;
  }
  // The first surface contact limits the gesture. Stopping each vertex
  // independently would flatten a thin blade against the same roof plane.
  let fraction: number = 1;
  let elevation: number = 1;
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const along: number = rest[i]! - rest[nearest]!;
    const radial: number = Math.hypot(along, rest[i + 2]!);
    const reach: number = !input.tip
      ? 1 - Math.abs(along) / radius
      : advance > 0
        ? 1 - Math.hypot(Math.min(0, along), rest[i + 2]!) / advance
        : (rest[i]! - root) / (rest[nearest]! - root);
    p[0] = carried[i]! + smoothstep5(reach) * advance;
    p[1] = carried[i + 1]! + smoothstep5(1 - radial / radius) * lift;
    p[2] = carried[i + 2]!;
    // A strictly increasing smooth maximum leaves the underside below the
    // dorsum as both pass over the lower incisor.
    if (crest > -Infinity && p[0] > carried[nearest]! - advance) {
      const over: number = (p[1] +
        crest +
        Math.hypot(p[1] - crest, transition)) /
        2;
      p[1] +=
        smoothstep5(1 + (p[0] - carried[nearest]!) / advance) * (over -
        p[1]);
    }
    if (!admissible(p)) {
      const start: number = carried[i + 1]!;
      const end: number = p[1];
      p[1] = start;
      const horizontal: boolean = start === end || !admissible(p);
      const x: number = carried[i]!;
      const dx: number = p[0] - x;
      if (horizontal) {
        p[0] = x;
        if (!admissible(p)) settled[v] = 2;
      }
      let inside: number = settled[v] === 2 ? 1 : 0;
      let outside: number = 1;
      const distance: number = Math.hypot(horizontal ? dx : 0, end - start);
      // "inside" can only increase. Once it reaches the best fraction
      // from another vertex, further bisection cannot affect the gesture.
      const limit: number = horizontal ? fraction : elevation;
      while (inside < limit && (outside - inside) * distance > clearance) {
        const t: number = (inside + outside) / 2;
        if (horizontal) p[0] = x + dx * t;
        p[1] = start + (end - start) * t;
        if (admissible(p)) inside = t;
        else outside = t;
      }
      if (horizontal) fraction = Math.min(fraction, inside);
      else elevation = Math.min(elevation, inside);
      p[0] = x + dx;
      p[1] = end;
    } else {
      settled[v] = 1;
    }
    shift[i] = p[0];
    shift[i + 1] = p[1];
    shift[i + 2] = p[2];
  }
  const heightFraction: number = Math.min(fraction, elevation);
  const originalPositions: ArrayLike<number> | undefined = input.original?.positions;
  let obstructed: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const sx: number = shift[i]!;
    const sy: number = shift[i + 1]!;
    p[0] = sx;
    p[1] = sy;
    p[2] = shift[i + 2]!;
    if (fraction < 1) p[0] = carried[i]! + fraction * (sx - carried[i]!);
    if (heightFraction < 1) {
      p[1] = carried[i + 1]! + heightFraction * (sy - carried[i + 1]!);
      if (
        settled[v] !== 2 &&
        !(settled[v] === 1 && p[0] === sx && p[1] === sy) &&
        !admissible(p)
      )
        ++obstructed;
    }
    deltaScratch[0] = p[0] - posed[i]!;
    deltaScratch[1] = p[1] - posed[i + 1]!;
    deltaScratch[2] = p[2] - posed[i + 2]!;
    back(v, deltaScratch, solved);
    if (originalPositions !== undefined) {
      shift[i] = solved[0]! + originalPositions[i]!;
      shift[i + 1] = solved[1]! + originalPositions[i + 1]!;
      shift[i + 2] = solved[2]! + originalPositions[i + 2]!;
    } else {
      shift[i] = solved[0]!;
      shift[i + 1] = solved[1]!;
      shift[i + 2] = solved[2]!;
    }
    if (singular[v] === 1) continue;
    posed[i] = p[0];
    posed[i + 1] = p[1];
    posed[i + 2] = p[2];
  }
  function note(contract: string, vertices: number, detail: string): void {
    if (vertices > 0)
      notes.push({
        node: "mouth.tongue",
        contract,
        detail: `In ${input.name}, ${vertices} of the ${count} vertices of the tongue ${detail}`,
      });
  }
  note(
    "the tongue starts in the air",
    settled.reduce(
      (sum: number, state: number): number => sum + Number(state === 2),
      0,
    ),
    "start in the tissue of the mouth. They go along with the gesture, so the tongue is drawn through the tissue there.",
  );
  note(
    "the tongue stays in the air",
    obstructed,
    "end in the tissue of the mouth. They are drawn there.",
  );
  note(
    "the skin of the tongue can be turned back to rest",
    singular.reduce((sum: number, state: number): number => sum + state, 0),
    "follow bones that flatten them. They keep the place they had before the contact was fitted.",
  );
  const { positions, normals }: ReturnType<IHumanTongueContactFit["shape"]> = input.shape(
    shift,
    input.vertices,
    {
      at: (v: number, out: number[]): void => {
        for (let k: number = 0; k < 3; ++k) out[k] = posed[3 * v + k]!;
      },
      back,
    },
  );
  return { name: input.name, positions, normals };
}
