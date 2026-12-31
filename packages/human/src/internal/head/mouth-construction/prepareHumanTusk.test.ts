import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanTusk } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { buildHumanMouthPieces } from "./buildHumanMouthPieces";
import { checkHumanTuskSpace } from "./checkHumanTuskSpace";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { prepareHumanTusk } from "./prepareHumanTusk";
import { sketchHumanTusk } from "./sketchHumanTusk";

const DRAWINGS: readonly IAutoMovieHumanTusk[] = [
  { root: "lower.left.canine", exposedLength: 16, splay: 0, curvature: 0, taper: 1 },
  { root: "lower.left.canine", exposedLength: 24, splay: 60, curvature: -60, taper: 0.55 },
  { root: "lower.left.canine", exposedLength: 34, splay: -40, curvature: -44, taper: 0.4 },
  { root: "lower.left.canine", exposedLength: 45, splay: 75, curvature: -70, taper: 0.2 },
];
const ACCURACY: number = humanMouthAccuracy(0.00025);
// Subtracting head stations in millimetres after transforming from the dental frame.
const ROUND_OFF_MM: number = 1e-9;

test.each(["small", "large"] as const)("tusk loft retains its root, tip and a single closed shell on the %s arch", (size) => {
  const { teeth, width } = HUMAN_TEST_FACES[size].mouth;
  const tooth = teeth.find(({ name }) => name === DRAWINGS[0]!.root)!;
  const original = structuredClone(tooth);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  for (const drawing of DRAWINGS) {
    const arc = prepareHumanTusk(tooth, drawing, ACCURACY, notes);
    const mesh = sketchHumanTusk(tooth, drawing, ACCURACY, notes);
    assert.ok(arc && mesh);
    const { positions, indices } = mesh;
    assert.deepEqual(arc.section(0).centre, tooth.neck);
    const count: number = positions.length / 3;
    // The work is exactly one ring per chord interval plus two poles.
    assert.equal(count, arc.intervals * arc.root.length + 2);
    assert.equal(indices.length, 6 * (count - 2));
    const read = (i: number): AutoMovieVector3Tuple => [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!];
    const tip = read(count - 1);
    assert.deepEqual(tip, arc.section(1).centre);
    const { axis, v } = humanToothCrownSections(tooth);
    const half = AutoMovieGeometryMath.radians(drawing.curvature / 2);
    const length = drawing.exposedLength * (half === 0 ? 1 : AutoMovieGeometryMath.sin(half) / half);
    const vector = AutoMovieGeometrySolidVector.sub(tip, tooth.neck);
    const angle = AutoMovieGeometryMath.radians(drawing.splay + drawing.curvature / 2);
    assert.ok(nclose(AutoMovieGeometrySolidVector.norm(vector), length, ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(vector, axis), length * AutoMovieGeometryMath.cos(angle), ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(vector, v), length * AutoMovieGeometryMath.sin(angle), ROUND_OFF_MM));
    if (drawing === DRAWINGS[2]) assert.ok(tip[2] > 0);
    if (drawing === DRAWINGS[3]) assert.ok(tip[2] < -width);
    const edges = new Map<number, number>();
    const links = Array.from({ length: count }, (): number[] => []);
    let volume: number = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]!;
      const b = indices[i + 1]!;
      const c = indices[i + 2]!;
      const normal = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(read(b), read(a)), AutoMovieGeometrySolidVector.sub(read(c), read(a)));
      assert.ok(AutoMovieGeometrySolidVector.norm(normal) > 0);
      volume += AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(read(a), tooth.neck));
      for (const [from, to] of [[a, b], [b, c], [c, a]] as const) {
        links[from]!.push(to);
        const key = from * count + to;
        assert.ok(!edges.has(key));
        edges.set(key, to * count + from);
      }
    }
    assert.ok(volume > 0);
    for (const opposite of edges.values()) assert.ok(edges.has(opposite));
    const visited = new Set<number>([0]);
    for (const from of visited) for (const to of links[from]!) visited.add(to);
    assert.equal(visited.size, count);
  }
  assert.deepEqual(notes, []);
  const folded = { ...DRAWINGS[0]!, exposedLength: 2, curvature: 160 };
  assert.equal(sketchHumanTusk(tooth, folded, ACCURACY, notes), undefined);
  assert.deepEqual(notes.map(({ node }) => node), ["mouth.teeth.lower.left.canine"]);
  assert.deepEqual(tooth, original);
});

test("tusk space checks both sides of the arch and distinguishes an intended opening", () => {
  const tusk = { ...DRAWINGS[2]!, opening: "part" } as const;
  const tooth = HUMAN_TEST_FACES.small.mouth.teeth.find(({ name }) => name === tusk.root)!;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const mesh = sketchHumanTusk(tooth, tusk, ACCURACY, notes)!;
  const crowns = {
    name: "mouth.teeth.lower", joint: "jaw",
    positions: Array.from(mesh.positions, (v) => v / 1000), indices: Array.from(mesh.indices),
  };
  const selected = [{ tusk, crowns, start: 0, end: crowns.indices.length }];
  // A synthetic opposing surface on the right, halfway to the tip on that side.
  const z = crowns.positions.at(-1)! / 2;
  assert.ok(z > 0);
  const x = tooth.neck[0] / 1000;
  const y = tooth.neck[1] / 1000;
  const reach = tusk.exposedLength / 1000;
  const upper = {
    name: "mouth.teeth.upper", joint: "head",
    positions: [x - reach, y - reach, z, x + reach, y - reach, z, x + reach, y + reach, z, x - reach, y + reach, z],
    indices: [0, 1, 2, 2, 3, 0],
  };
  const gum = { ...upper, name: "mouth.gum.lower", joint: crowns.joint };
  checkHumanTuskSpace(selected, [crowns, upper, gum], undefined, notes);
  assert.ok(notes.some(({ detail }) => detail.includes(gum.name)));
  assert.ok(notes.some(({ detail }) => detail.includes(upper.name)));
  assert.ok(notes.some(({ contract }) => contract.includes("between the lips")));
  const skin = {
    positions: Float64Array.from(upper.positions), normals: new Float64Array(upper.positions.length),
    indices: Uint32Array.from(upper.indices), charts: new Float64Array(8),
    parts: ["lips", "lipSlit"], owners: Int32Array.of(0, 0, 1, 1), notes: [],
  };
  for (const opening of ["seal", "part"] as const) {
    const findings: IAutoMovieConstructionDiagnostic[] = [];
    checkHumanTuskSpace([{ ...selected[0]!, tusk: { ...tusk, opening } }], [crowns], skin, findings);
    assert.deepEqual(findings.map(({ contract }) => contract),
      [opening === "seal" ? "a closed lip seal" : "room between the lips for the crown"]);
    assert.ok(findings[0]!.detail.includes("crosses"));
  }
});

test("tusk assembly preserves each arch carrier, adjacent teeth and an unavailable root", () => {
  const { mouth } = HUMAN_TEST_FACES.small;
  const lower = DRAWINGS[1]!;
  const upper: IAutoMovieHumanTusk = { ...DRAWINGS[3]!, root: "upper.right.canine" };
  const lost: IAutoMovieHumanTusk = { ...DRAWINGS[0]!, root: "upper.left.canine" };
  const input = (missing: readonly IAutoMovieHumanTusk[]) => ({
    ...mouth,
    teeth: mouth.teeth.map((tooth) => missing.some(({ root }) => root === tooth.name)
      ? { ...tooth, crown: { ...tooth.crown, missing: true } }
      : tooth),
  });
  const accuracy = 1e-4;
  const arch = input([lost]);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const original = buildHumanMouthPieces(arch, accuracy);
  assert.deepEqual(buildHumanMouthPieces(arch, accuracy, { tusks: [], notes }), original);
  assert.equal(notes.length, 0);
  const assembled = buildHumanMouthPieces(arch, accuracy, { tusks: [lower, upper, lost], notes });
  const gaps = buildHumanMouthPieces(input([lower, upper, lost]), accuracy);
  assert.deepEqual(assembled.map(({ name }) => name), original.map(({ name }) => name));
  assert.ok(notes.some(({ node, detail }) => node === "mouth.teeth." + lost.root && detail.includes("gap")));
  const differences: string[] = [];
  for (const [i, part] of assembled.entries()) {
    if (!part.name.startsWith("mouth.teeth.")) {
      assert.deepEqual(part, original[i]);
      continue;
    }
    const jaw = part.name === "mouth.teeth.upper" ? "upper" : "lower";
    assert.equal(part.joint, jaw === "upper" ? "head" : "jaw");
    const drawing = jaw === "upper" ? upper : lower;
    const tooth = arch.teeth.find(({ name }) => name === drawing.root)!;
    const expected = sketchHumanTusk(tooth, drawing, humanMouthAccuracy(accuracy), notes)!;
    const first = Array.from(expected.positions.subarray(0, 3), (v) => v / 1000);
    const start = part.positions.findIndex((x, j) =>
      j % 3 === 0 && x === first[0] && part.positions[j + 1] === first[1] && part.positions[j + 2] === first[2]);
    assert.ok(start > 0);
    const stop = start + expected.positions.length;
    if (!isDeepStrictEqual(part.positions.slice(start, stop), Array.from(expected.positions, (v) => v / 1000)))
      differences.push(`${jaw} tusk positions`);
    const rest = gaps[i]!;
    if (!isDeepStrictEqual(part.positions.slice(0, start).concat(part.positions.slice(stop)), rest.positions))
      differences.push(`${jaw} adjacent positions`);
    const kept: number[] = [];
    const changed: number[] = [];
    for (const k of part.indices)
      if (k < start / 3) kept.push(k);
      else if (k < stop / 3) changed.push(k - start / 3);
      else kept.push(k - expected.positions.length / 3);
    if (!isDeepStrictEqual(kept, rest.indices)) differences.push(`${jaw} adjacent indices`);
    if (!isDeepStrictEqual(changed, Array.from(expected.indices))) differences.push(`${jaw} tusk indices`);
  }
  assert.deepEqual(differences, []);
});
