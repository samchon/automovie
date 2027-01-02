import {
  AutoMovieGeometryLoftAssembly,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { resolveHumanEyeGlobe } from "../../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanEye } from "../../skin-rig/registerHumanEye";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { settleHumanOpeningRows } from "../../skin-rig/settleHumanOpeningRows";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { drawHumanFace } from "../face/drawHumanFace";
import { humanSkinGenerator } from "../face/humanSkinGenerator";
import { sealHumanMeshLips } from "../face/sealHumanMeshLips";
import { sketchHumanOralLining } from "../face/sketchHumanOralLining";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { buildHeadManifold } from "./buildHeadManifold";
import { realizeHumanJoinAtlas } from "./realizeHumanJoinAtlas";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";
import { sampleSketchInto } from "./sampleSketchInto";

function head(sketches: Readonly<Record<string, IHumanSkinSketch>>, retain: boolean = false) {
  const parts: string[] = ["head", "nose", "columella", "lips", "lipSlit", "mouth.sac"];
  for (const part of ["lids", "globe", "ear", "earHollow", "nostril", "noseWing", "concha",
    "noseRim", "earCanal", "helix", "helixGroove", "conchaBack"])
    parts.push(part, part + ".right");
  const tip = parts.push("noseTip") - 1;
  const index = new Map(parts.map((part, i) => [part, i]));
  const builder = new HumanQuadManifoldBuilder(undefined, retain ? new Map() : undefined);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const mirrorOwner = (i: number) => i < 6 || i === tip ? i : i ^ 1;
  buildHeadManifold(builder, sketches, index, mirrorOwner, new Set(),
    resolveHumanJoinWidths(sketches), undefined, resolveHumanJoinWidths(sketches, "right"), true, notes);
  if (retain) project = () => {
    const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(Object.keys(sketches)))!;
    const { tree, mirror, notes: findings } = composeHumanSkin(node, sketches);
    const field = AutoMovieGeometryLoftAssembly.prepareField(tree, mirror, "columns");
    const joined = [...notes, ...findings];
    builder.contour(field, index, mirrorOwner, !!mirror, joined, HUMAN_SKIN_ACCURACY, sketches);
    const mesh = builder.finalize(parts, joined, true, !!mirror);
    const lines = builder.meridians!.get("ear")!;
    return { mesh, field, lines };
  };
  return builder.finalize(parts, notes, true, sketches["lids.right"] === undefined);
}

function mouth(surface: ReturnType<typeof head>): number[] {
  const lips = sketches.lips!;
  const slit = sketches.lipSlit!;
  const lipPair = surface.net?.rims.lip;
  const slitPair = surface.net?.rims.slit;
  assert.ok(lipPair && slitPair);
  for (const [upper, lower] of [lipPair, slitPair]) {
    assert.equal(upper.length, slit.rows.length + 2);
    assert.equal(lower.length, upper.length);
    assert.equal(upper[0], lower[0]);
    assert.equal(upper.at(-1), lower.at(-1));
    assert.equal(new Set([...upper, ...lower]).size, 2 * upper.length - 2);
  }
  const margin = new Set([...lipPair[0], ...lipPair[1]]);
  const lining = new Set([...slitPair[0], ...slitPair[1]]);
  const contacts = new Map<number, number[]>();
  const roof = new Map<number, number>();
  const floor = new Map<number, number>();
  const coordinates: number[] = [];
  for (const [v, owner] of surface.owners.entries()) {
    const part: string = surface.parts[owner]!;
    const s: number = surface.charts[2 * v]!;
    const t: number = surface.charts[2 * v + 1]!;
    if (margin.has(v)) {
      assert.equal(part, "lips");
      assert.equal(t, 12 / lips.rows[0]!.length);
      const pair = contacts.get(s) ?? [];
      pair.push(v);
      contacts.set(s, pair);
      // Both distinct sheets meet the single contact point between the
      // twelve upper and twelve lower samples of the vermilion.
      const row: number = Math.floor(s);
      const a = lips.rows[row]![12]!;
      const b = lips.rows[Math.ceil(s)]![12]!;
      for (const [axis, value] of [a[2], a[1], -a[0]].entries()) {
        const next: number = [b[2], b[1], -b[0]][axis]!;
        const target: number = value + (s - row) * (next - value);
        const actual: number = surface.positions[3 * v + axis]! * 1000;
        assert.ok(Math.abs(actual - target) < 1e-9, `station ${s}, axis ${axis}: ${actual} vs ${target} mm`);
      }
    } else if (lining.has(v)) {
      assert.equal(part, "lipSlit");
      assert.ok(Number.isInteger(s) && s >= 0 && s < slit.rows.length);
      const column: number = t * slit.rows[0]!.length;
      if (v === slitPair[0][0] || v === slitPair[0].at(-1)) {
        assert.equal(column, 6);
      } else {
        assert.equal(column, slitPair[0].includes(v) ? 3 : 9);
        const sheet = column === 3 ? roof : floor;
        assert.ok(!sheet.has(s));
        sheet.set(s, v);
      }
    } else continue;
    coordinates.push(...surface.positions.slice(3 * v, 3 * v + 3));
  }
  // Each authored slit row has two distinct lip vertices at one point.
  // Only the endpoints beyond those rows join the upper and lower sheets.
  const rows = [...contacts.keys()].sort((a, b) => a - b);
  assert.equal(rows.length, slit.rows.length + 2);
  for (const [i, s] of rows.entries()) {
    const pair = contacts.get(s)!;
    const lateral: number = -1000 * surface.positions[3 * pair[0]! + 2]!;
    if (i === 0 || i === rows.length - 1) {
      assert.equal(pair.length, 1);
      assert.ok(Math.abs(lateral - (i === 0 ? slit.start : slit.end)![0]) < 1e-9);
      continue;
    }
    assert.equal(pair.length, 2);
    const row = slit.rows[i - 1]!;
    const top: number = roof.get(i - 1)!;
    const bottom: number = floor.get(i - 1)!;
    for (const v of [top, bottom]) {
      assert.ok(Math.abs(lateral + 1000 * surface.positions[3 * v + 2]!) < 1e-9);
      assert.ok(surface.positions[3 * v]! < surface.positions[3 * pair[0]!]!);
    }
    const gap: number = row[3]![1] - row[9]![1];
    const height: number = surface.positions[3 * top + 1]! - surface.positions[3 * bottom + 1]!;
    assert.ok(Math.abs(lateral - row[3]![0]) < 1e-9);
    assert.ok(gap > 0 && Math.abs(height * 1000 - gap) < 1e-9);
  }
  return coordinates;
}

test("the mouth keeps two contact sheets and one vertex at each commissure after an eyelid edit", (): void => {
  const first = mouth(original);
  const next = mouth(edited);
  assert.equal(next.length, first.length);
  for (const [i, value] of first.entries()) assert.ok(Math.abs(next[i]! - value) < 1e-12, `coordinate ${i}`);
});

test("an isolated opening reports overlapping material paths before contouring", () => {
  const builder = new HumanQuadManifoldBuilder();
  for (let x = 0; x < 3; ++x) builder.addVertexXYZ(x, 0, 0, 0, x, 0);
  builder.recordPath("lip.upper", [0, 1, 2]);
  builder.recordPath("lip.lower", [0, 1, 2]);
  const mesh = builder.finalize(["lips"], [], true);
  assert.deepEqual(mesh.net?.rims, {});
  assert.deepEqual(mesh.notes, [{
    node: "lip", contract: "opposing margins have separate ordered material rows",
    detail: "Only the two commissures may share physical rows.",
  }]);
});

test("the lip rings retain both drawn borders and the arch above the seal", () => {
  const { owners, parts, indices } = original;
  const positions = original.positions.slice();
  sealHumanMeshLips(profile, positions, original);
  let closed = 0;
  for (const [v, owner] of owners.entries()) {
    const i = 3 * v + 1;
    if (positions[i] === original.positions[i]) continue;
    assert.equal(parts[owner], "lipSlit");
    ++closed;
  }
  assert.ok(closed > 0);
  const lips = sketches.lips!;
  const slit = sketches.lipSlit!;
  const first = (lips.rows.length - slit.rows.length) / 2;
  const found: number[] = [];
  for (const [v, owner] of owners.entries()) {
    if (parts[owner] !== "lips") continue;
    found.push(3 * v);
  }
  // The drawn profile has five surrounding skin samples before the
  // vermilion border, then six samples curling towards the free edge.
  for (let s = first; s < first + slit.rows.length; ++s) {
    for (const c of [4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 17, 18, 19, 20]) {
      const [x, y, z] = lips.rows[s]![c]!;
      assert.ok(found.some((i) =>
        Math.abs(positions[i]! * 1000 - z) < 1e-9 &&
        Math.abs(positions[i + 1]! * 1000 - y) < 1e-9 &&
        Math.abs(positions[i + 2]! * 1000 + x) < 1e-9),
        `missing lip profile at station ${s}, column ${c}`);
    }
  }
  // Following either lip out to a corner may not fold the skin back
  // across the opening when viewed from the front.
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    if (![a, b, c].every((v) => parts[owners[v]!] === "lips")) continue;
    const dy = (v: number) => positions[3 * v + 1]! - positions[3 * a + 1]!;
    const dz = (v: number) => positions[3 * v + 2]! - positions[3 * a + 2]!;
    assert.ok(dy(b) * dz(c) > dz(b) * dy(c), `folded lip face ${i / 3}`);
  }
});

test("changing the bow height moves both peaks without moving the central seal", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const joints = humanCanonicalJointsOf(params);
  const rise = profile.border(0.2, "upper")[0] - profile.border(0, "upper")[0];
  const change = 0.25;
  const face = drawHumanFace(joints, measures, {
    ...identity,
    face: {
      ...identity.face,
      mouth: { ...identity.face.mouth, cupidsBowHeight: rise + change },
    },
  }, layHumanTestNeck(joints, measures, identity), []);
  const changed = head({ ...sketches, lips: face.sketches.lips! });
  const positions = changed.positions;
  sealHumanMeshLips(face.mouth, positions, changed);
  const half = profile.half;
  for (const side of [-1, 1]) {
    const [up, ahead] = face.mouth.border(0.2, "upper");
    assert.ok(Math.abs(up - profile.border(0.2, "upper")[0] - change) < 1e-9);
    assert.ok(changed.owners.some((o, v) => changed.parts[o] === "lips" &&
      Math.abs(1000 * positions[3 * v + 2]! - side * 0.2 * half) < 1e-9 &&
      Math.abs(1000 * positions[3 * v + 1]! - up) < 1e-9 &&
      Math.abs(1000 * positions[3 * v]! - ahead) < 1e-9));
  }
  const [up, ahead] = profile.contact(0);
  const seal = changed.owners.filter((o, v) => changed.parts[o] === "lips" &&
    Math.abs(positions[3 * v + 2]!) < 1e-12 &&
    Math.abs(1000 * positions[3 * v + 1]! - up) < 1e-9 &&
    Math.abs(1000 * positions[3 * v]! - ahead) < 1e-9);
  assert.equal(seal.length, 2);
});

/** Each slit section has one lateral coordinate, including the two poles. */
function distanceToSlit(slit: IHumanSkinSketch, point: AutoMovieVector3Tuple): number {
  const rows = [slit.start!, ...slit.rows.map((row) => row[0]!), slit.end!];
  const i = rows.findIndex(([x]) => x >= point[0]);
  assert.ok(i > 0);
  const low = rows[i - 1]![0];
  const row = i - 2 + (point[0] - low) / (rows[i]![0] - low);
  const section = slit.rows[0]!.map((_, c) => humanSkinGenerator(slit, c)(row));
  let distance = Infinity;
  for (const [c, a] of section.entries()) {
    const d = AutoMovieGeometrySolidVector.sub(section[(c + 1) % section.length]!, a);
    const norm = AutoMovieGeometrySolidVector.dot(d, d);
    const t = norm ? Math.max(0, Math.min(1, AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, a), d) / norm)) : 0;
    distance = Math.min(distance, AutoMovieGeometrySolidVector.distance(point, AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(d, t))));
  }
  return distance;
}

test.each(Object.entries(HUMAN_TEST_PEOPLE))("the oral lining meets the slit and lips without crossing or duplicating a face on %s", (name, person) => {
  // Opposing lip vertices coincide at rest. A whole triangle occupying
  // the same space twice is a defect even if its winding is reversed.
  const drawing = name === "averageWoman" ? sketches : drawHead(person).drawing;
  const surface = name === "averageWoman" ? original : head(drawing);
  const { owners, parts, positions, indices, charts } = surface;
  assert.deepEqual(surface.notes.filter(({ node }) => node === "mouth.sac"), []);
  const sac = drawing["mouth.sac"]!;
  const junction = surface.boundaries!.vestibule!;
  assert.equal(junction.length, 2 * (drawing.lipSlit!.rows.length + 1));
  for (const v of junction) {
    assert.equal(parts[owners[v]!], "mouth.sac");
    const at = humanSkinGenerator(sac, charts[2 * v + 1]! * sac.rows[0]!.length);
    const [x, y, z] = at(charts[2 * v]!);
    const actual = AutoMovieGeometrySolidVector.scale([-positions[3 * v + 2]!, positions[3 * v + 1]!, positions[3 * v]!], 1000);
    assert.ok(AutoMovieGeometrySolidVector.distance([x, y, z], actual) < 1e-9, `lining vertex ${v}`);
    assert.ok(distanceToSlit(drawing.lipSlit!, actual) < 1e-9, `slit vertex ${v}`);
  }
  const oral = new Set(["lips", "lipSlit", "mouth.sac"]);
  const faces: number[] = [];
  const seen = new Set<string>();
  for (let i: number = 0; i < indices.length; i += 3) {
    const face = indices.subarray(i, i + 3);
    if (!face.some((v) => oral.has(parts[owners[v]!]!))) continue;
    const key = Array.from(face, (v) => positions.subarray(3 * v, 3 * v + 3).join(",")).sort().join("/");
    assert.ok(!seen.has(key), `duplicate oral triangle ${i / 3}`);
    seen.add(key);
    faces.push(...face);
  }
  assert.ok(faces.length > 0);
  const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, faces);
  const witness = new Float64Array(12);
  AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(tree, tree, 0, (i, j) => {
    if (i >= j) return true;
    const a: number = 3 * tree.order[i]!;
    const b: number = 3 * tree.order[j]!;
    for (let k: number = 0; k < 3; ++k)
      for (let h: number = 0; h < 3; ++h)
        if (faces[a + k] === faces[b + h]) return true;
    if (!AutoMovieGeometrySurfaceTreeOperations.crossTriangles(tree.corner, 9 * i, tree.corner, 9 * j, witness)) return true;
    // The exact intersection predicate also reports an edge ending
    // on a sheet. Lip contact permits that endpoint, never a piercing
    // in the open segment. Even witness slots are the six edge shares.
    for (let k: number = 0; k < 12; k += 2) {
      const share: number = witness[k]!;
      assert.ok(share <= 0 || share >= 1,
        `oral crossing at ${faces.slice(a, a + 3)} and ${faces.slice(b, b + 3)}, edge ${k / 2} at ${share}`);
    }
    return true;
  });
});

test("the untrimmed vestibule keeps its measured axes and first bend before the roll cuts across them", () => {
  const { owners, parts, positions, charts, indices } = untrimmed;
  for (const side of ["nostril", "nostril.right"] as const) {
    const sketch = sketches[side] ?? sketches.nostril!;
    const sign = side === "nostril" ? -1 : 1;
    for (const s of [1, 2, 3, 4]) {
      const row = sketch.rows[s]!;
      const seen = new Map<number, number>();
      for (const [v, owner] of owners.entries()) {
        if (parts[owner] !== side || charts[2 * v] !== s) continue;
        const c = row.findIndex(([x, y, z]) =>
          Math.abs(positions[3 * v]! * 1000 - z) < 1e-9 &&
          Math.abs(positions[3 * v + 1]! * 1000 - y) < 1e-9 &&
          Math.abs(positions[3 * v + 2]! * 1000 - sign * x) < 1e-9);
        assert.ok(c >= 0 && !seen.has(c), `${side} ring ${s} vertex ${v} misses its section`);
        seen.set(c, v);
      }
      // The two ends and both points across the axis must survive
      // independently of the phase of the surrounding skin.
      for (let i = 0; i < 4; ++i)
        assert.ok(seen.has(i * row.length / 4), `${side} ring ${s} lost axis ${i}`);
      // Check the actual edges of the ring. Vertex order alone
      // cannot distinguish a stitched loop from a twisted one.
      const ring = Array.from(seen.values());
      const next = new Map(ring.map((v, i) => [v, ring[(i + 1) % ring.length]!]));
      for (let i = 0; i < indices.length; i += 3) {
        for (let j = 0; j < 3; ++j) {
          const a = indices[i + j]!;
          const b = indices[i + (j + 1) % 3]!;
          if (next.get(a) === b) next.delete(a);
        }
      }
      assert.equal(next.size, 0, `${side} ring ${s} missing edges`);
      // The lining runs in the opposite direction to the cutter.
      // Opposite rays cancel the taper term in the area sum.
      // Snapping twelve equal bearings to forty rays retains 95.6%.
      const twiceArea = (loop: readonly AutoMovieVector3Tuple[]): number =>
        loop.reduce((sum, point, i) => {
          const next = loop[(i + 1) % loop.length]!;
          return sum + point[0] * next[2] - point[2] * next[0];
        }, 0);
      const retained = -twiceArea(Array.from(seen.keys(), (c) => row[c]!)) / twiceArea(row);
      assert.ok(retained >= 0.95 && retained <= 1, `${side} ring ${s} area ratio ${retained}`);
    }
  }
});

function guidePoint(v: number, right: boolean): AutoMovieVector3Tuple {
  const p = original.positions;
  return [(right ? 1000 : -1000) * p[3 * v + 2]!, 1000 * p[3 * v + 1]!, 1000 * p[3 * v]!];
}

/** Compare the exposed guides against the actual cutter sections and mesh edges. */
test("both trimmed entrances follow the original rays, without a cap or a jump across the cavity", () => {
  const { parts, owners, charts, indices, boundaries } = original;
  assert.deepEqual(original.notes, []);
  const name = (v: number) => parts[owners[v]!]!;
  const station = (v: number) => charts[2 * v]!;
  const phase = (v: number) => charts[2 * v + 1]!;
  const edges = new Set<number>();
  const key = (a: number, b: number) => a * owners.length + b;
  for (let i = 0; i < indices.length; ++i)
    edges.add(key(indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!));
  const connected = (a: number, b: number) => {
    assert.ok(edges.has(key(a, b)) && edges.has(key(b, a)), `missing two-sided edge ${a} to ${b}`);
  };
  for (const suffix of ["", ".right"]) {
    const right = !!suffix;
    const source = (part: string) => sketches[part + suffix] ?? sketches[part]!;
    const check = (v: number) => {
      const owner = name(v);
      const sketch = sketches[owner] ?? sketches[owner.replace(/\.right$/u, "")]!;
      const generator = humanSkinGenerator(sketch, phase(v) * sketch.rows[0]!.length);
      const point = guidePoint(v, owner.endsWith(".right"));
      const expected = generator(station(v));
      assert.ok(AutoMovieGeometrySolidVector.distance(point, expected) < 1e-9,
        `${owner} at vertex ${v} on the ${right ? "right" : "left"} entrance, ${point} vs ${expected}`);
    };
    const ring = (part: string, count: number) => {
      const ids = boundaries![part + suffix]!;
      assert.equal(ids.length, count);
      assert.equal(new Set(ids).size, count);
      for (const [k, v] of ids.entries()) {
        if (part !== "alar") assert.equal(name(v), part + suffix);
        connected(v, ids[(k + 1) % count]!);
        check(v);
      }
      return ids;
    };
    const lining = ring("nostril", 12);
    const margin = ring("alar", 12);
    assert.ok(margin.some((v) => name(v) === "noseRim" + suffix));
    assert.ok(margin.some((v) => name(v) === "columella" || name(v) === "noseTip"));
    const passage = source("nostril");
    const n = passage.rows[0]!.length;
    const rays = Array.from(lining, (v) => phase(v) * n);
    for (const [k, v] of lining.entries()) {
      connected(margin[k]!, v);
      assert.ok(AutoMovieGeometrySolidVector.distance(guidePoint(v, right), guidePoint(margin[k]!, right)) > 0);
      assert.ok(Math.abs((rays[k]! - rays[(k + 1) % rays.length]! + n) % n - n / rays.length) < 1e-10);
    }
    // The cut trims each generator at a different station. Project the
    // actual mesh rays back onto each measured section to compare areas.
    const area = (loop: readonly AutoMovieVector3Tuple[]) => loop.reduce((sum, a, k) => {
      const b = loop[(k + 1) % loop.length]!;
      return sum + a[0] * b[2] - a[2] * b[0];
    }, 0);
    for (const s of [1, 2, 3, 4]) {
      const row = passage.rows[s]!;
      const section = rays.map((ray) => humanSkinGenerator(passage, ray)(s));
      for (let i = 0; i < 4; ++i)
        assert.ok(section.some((p) => AutoMovieGeometrySolidVector.distance(p, row[i * n / 4]!) < 1e-9));
      const retained = -area(section) / area(row);
      assert.ok(retained >= 0.95 && retained <= 1, `trimmed ring ${s} area ratio ${retained}`);
    }
    const floor = ring("concha", 36);
    const entrance = ring("earCanal", 36);
    const bowl = source("concha");
    const depths = Array.from(entrance, station);
    assert.ok(Math.max(...depths) > Math.min(...depths));
    for (const [k, v] of entrance.entries()) {
      // Locate the entrance independently on the concha polyline.
      const at = humanSkinGenerator(bowl, phase(floor[k]!) * bowl.rows[0]!.length);
      const p = guidePoint(v, right);
      let error = Infinity;
      for (let r = 0; r <= 7; ++r) {
        const a = at(r - 1);
        const delta = AutoMovieGeometrySolidVector.sub(at(r), a);
        const t = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, a), delta) / AutoMovieGeometrySolidVector.dot(delta, delta);
        if (t >= 0 && t <= 1) error = Math.min(error, AutoMovieGeometrySolidVector.distance(p, AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(delta, t))));
      }
      assert.ok(error < 1e-9, `floor misses canal by ${error} mm on ray ${k}`);
    }
    // Follow every generator in the emitted net, including the strip
    // between the last conchal course and the oblique canal mouth.
    for (const [part, first, courses] of [
      ["nostril", lining, passage.rows.length - 1], ["concha", floor, 8], ["earCanal", entrance, 4],
    ] as const) {
      const vertices: number[] = [];
      for (const [v, owner] of owners.entries()) if (parts[owner] === part + suffix) vertices.push(v);
      const cap = part === "concha" ? undefined : vertices.pop()!;
      assert.equal(vertices.length, courses * first.length);
      const sketch = source(part);
      if (cap !== undefined) {
        const pole = part === "nostril" ? sketch.end! : sketch.start!;
        assert.ok(AutoMovieGeometrySolidVector.distance(guidePoint(cap, right), pole) < 1e-9);
      }
      for (const [i, start] of first.entries()) {
        let prior = start;
        for (let r = 0; r < courses; ++r) {
          const v = vertices[r * first.length + i]!;
          assert.equal(phase(v), phase(start));
          check(v);
          connected(v, vertices[r * first.length + (i + 1) % first.length]!);
          if (r === 0) assert.equal(v, start);
          else {
            connected(prior, v);
            assert.ok(part === "nostril" ? station(v) > station(prior) : station(v) < station(prior));
          }
          prior = v;
        }
        connected(prior, cap ?? entrance[i]!);
        if (part === "nostril") {
          const dome = guidePoint(prior, right);
          const opening = guidePoint(start, right);
          assert.ok(dome[1] > opening[1] && dome[2] < opening[2]);
        }
      }
    }
    const crest = boundaries!["helix" + suffix]!;
    assert.ok(original.openBoundaries!.includes("helix" + suffix));
    assert.equal(crest.length, 17);
    for (const [k, v] of crest.entries()) {
      assert.equal(name(v), "helix" + suffix);
      assert.equal(phase(v), 0.5);
      check(v);
      if (k) {
        connected(crest[k - 1]!, v);
        const direction = station(crest.at(-1)!) - station(crest[0]!);
        assert.ok(direction * (station(v) - station(crest[k - 1]!)) > 0);
      }
    }
  }
});

test("nonuniform anatomical places change chart addresses without shifting head guides or the poles", () => {
  const changes: Record<string, IHumanSkinSketch> = {};
  for (const part of ["nostril", "noseRim", "ear", "concha", "earCanal", "helix"]) {
    for (const name of [part, part + ".right"]) {
      const sketch = sketches[name];
      if (sketch) changes[name] = { ...sketch, places: sketch.rows.map((_, r) => 3 + r + r * r / 16) };
    }
  }
  const changed = head({ ...sketches, ...changes });
  assert.deepEqual(changed.notes, []);
  assert.deepEqual(changed.indices, original.indices);
  assert.deepEqual(changed.boundaries, original.boundaries);
  assert.deepEqual(changed.owners, original.owners);
  assert.deepEqual(changed.positions, original.positions);
  const touched = new Set<string>();
  for (const [v, owner] of original.owners.entries()) {
    const name = original.parts[owner]!.replace(/\.right$/u, "");
    const places = changes[name]?.places;
    if (!places) continue;
    const raw = Math.max(0, Math.min(places.length - 1, original.charts[2 * v]!));
    const r = Math.floor(raw);
    const expected = places[r]! + (raw - r) * (places[Math.ceil(raw)]! - places[r]!);
    assert.ok(Math.abs(changed.charts[2 * v]! - expected) < 1e-12, `${name} at row ${raw}`);
    assert.equal(changed.charts[2 * v + 1], original.charts[2 * v + 1]);
    touched.add(name);
  }
  assert.deepEqual(touched, new Set(["nostril", "noseRim", "ear", "concha", "earCanal", "helix"]));
});

test("the fitted ear atlas and the projected head retain their registered anatomical addresses", () => {
  const { mesh, field, lines } = project();
  assert.equal(lines.length, original.boundaries!.concha!.length);
  const atlas = realizeHumanJoinAtlas("ear", lines, 0.00005, 65536, 9, 6);
  assert.equal(atlas.surface.success, true);
  assert.ok(atlas.surface.value?.approximationQualified);
  assert.equal(atlas.bounds.length, lines.length);
  for (const bound of atlas.bounds) {
    assert.equal(bound.unresolved, 0);
    assert.ok(bound.error <= 0.05 && bound.edge <= 9);
  }
  const tolerance = 1000 * HUMAN_SKIN_ACCURACY / 10;
  for (const name of ["jaw", "throat", "lid.front", "lid.crease", "lid.skirt",
    "alar", "nostril", "helix", "concha", "earCanal"]) {
    for (const suffix of name === "jaw" || name === "throat" ? [""] : ["", ".right"]) {
      const key = name + suffix;
      const ids = mesh.boundaries![key]!;
      assert.deepEqual(ids, original.boundaries![key], key);
      for (const v of ids) {
        assert.equal(mesh.owners[v], original.owners[v], key);
        assert.equal(mesh.charts[2 * v], original.charts[2 * v], key);
        assert.equal(mesh.charts[2 * v + 1], original.charts[2 * v + 1], key);
        const p = mesh.positions;
        const hit = field([-1000 * p[3 * v + 2]!, 1000 * p[3 * v + 1]!, 1000 * p[3 * v]!]);
        assert.ok(Math.abs(hit.distance) <= tolerance, `${key}[${v}] residual ${hit.distance} mm`);
      }
    }
  }
  assert.deepEqual(mesh.notes, []);
});

test("the joined nose reaches each ala and follows the drawn turn over the tip", (): void => {
  const { owners, parts, positions } = original;
  const reaches = (name: string, [x, y, z]: AutoMovieVector3Tuple, sign: number): boolean =>
    owners.some((owner, v) => parts[owner] === name &&
      Math.abs(positions[3 * v]! * 1000 - z) < 1e-9 &&
      Math.abs(positions[3 * v + 1]! * 1000 - y) < 1e-9 &&
      Math.abs(positions[3 * v + 2]! * 1000 - sign * x) < 1e-9);
  const wing = sketches.noseWing!.rows[2]![0]!;
  assert.ok(reaches("noseWing", wing, -1));
  assert.ok(reaches("noseWing.right", wing, 1));
  // The last dorsal station overlaps the second buried section of
  // the lobule. Follow all four original supports across the split.
  for (const row of [7, 8]) assert.ok(reaches("nose", sketches.nose!.rows[row]![0]!, -1));
  for (const row of [2, 3]) assert.ok(reaches("noseTip", sketches.noseTip!.rows[row]![0]!, -1));
  checkNasalWall(original);
});

test.each([-90, -45, 0, 45, 90])("a %i degree nostril turns inside its own wing", (nostrilAngle) => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const joints = humanCanonicalJointsOf(params);
  const nose = { ...identity.face.nose, nostrilAngle, nostrilLength: 8, nostrilBreadth: 4 };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const face = drawHumanFace(joints, measures, {
    ...identity, face: { ...identity.face, nose },
  }, layHumanTestNeck(joints, measures, identity), notes);
  assert.deepEqual(notes.filter((note) => note.node === "nostril"), []);
  checkNasalWall(head({ ...sketches, ...face.sketches }));
});

function checkNasalWall({ owners, parts, positions, indices }: ReturnType<typeof head>): void {
  // A closed manifold may still pierce a nostril wall. Compare the
  // triangles of the skin with the lining and with one another.
  const faces: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.subarray(i, i + 3);
    if (face.some((v) => {
      const part = parts[owners[v]!]!;
      return part.startsWith("nose") || part.startsWith("nostril") || part === "columella";
    })) faces.push(...face);
  }
  const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, faces);
  const witness = new Float64Array(12);
  AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(tree, tree, 0, (i, j) => {
    if (i >= j) return true;
    const a = 3 * tree.order[i]!;
    const b = 3 * tree.order[j]!;
    for (let k = 0; k < 3; ++k)
      for (let h = 0; h < 3; ++h)
        if (faces[a + k] === faces[b + h]) return true;
    assert.ok(!AutoMovieGeometrySurfaceTreeOperations.crossTriangles(tree.corner, 9 * i, tree.corner, 9 * j, witness),
      `nasal contact between ${faces.slice(a, a + 3)} and ${faces.slice(b, b + 3)}`);
    return true;
  });
}

test("the hidden end of a nostril cannot move the cheek or brow", () => {
  const nose = sketches.nostril!;
  const deeper = head({
    ...sketches,
    nostril: {
      ...nose,
      rows: nose.rows.map((row, i) => i < nose.rows.length - 2 ? row :
        row.map(([x, y, z]): AutoMovieVector3Tuple => [x, y + 3, z - 2])),
    },
  });
  assert.deepEqual(deeper.indices, original.indices);
  for (const [v, owner] of original.owners.entries()) {
    if (original.parts[owner] !== "head") continue;
    for (let i = 3 * v; i < 3 * v + 3; ++i) assert.equal(deeper.positions[i], original.positions[i]);
  }
});

test("a coarse right nostril retains a complete ring without moving the left one", () => {
  const source = sketches.nostril!;
  const changed = head({
    ...sketches,
    "nostril.right": {
      ...source,
      rows: source.rows.map((row) => row.filter((_, i) => i % 5 === 0)),
    },
  });
  const ring = (surface: typeof original, side: string): number[][] => {
    const ids = surface.boundaries![side]!;
    assert.equal(ids.length, 12);
    const points: number[][] = [];
    for (const v of ids) {
      assert.equal(surface.parts[surface.owners[v]!], side);
      points.push(Array.from(surface.positions.slice(3 * v, 3 * v + 3)));
    }
    return points;
  };
  assert.deepEqual(ring(changed, "nostril"), ring(original, "nostril"));
  const points = ring(changed, "nostril.right");
  assert.equal(points.length, ring(original, "nostril.right").length);
  assert.equal(new Set(points.map((point) => point.join(","))).size, points.length);
});

test("the untrimmed nostril turns back and the ear recesses before the meatus opens", (): void => {
  const surface = untrimmed;
  const passage = new Map<number, number[]>();
  const concha = new Map<number, number[]>();
  for (const [v, owner] of surface.owners.entries()) {
    const part: string = surface.parts[owner]!;
    if (part !== "nostril" && part !== "concha") continue;
    const s: number = surface.charts[2 * v]!;
    const rings = part === "nostril" ? passage : concha;
    const ring = rings.get(s) ?? [];
    ring.push(v);
    rings.set(s, ring);
  }
  // The opening is the second row. The vestibule then turns up and back.
  const rim = passage.get(1)!;
  const dome = passage.get(sketches.nostril!.rows.length - 1)!;
  assert.ok(rim?.length >= 3 && dome?.length >= 3);
  function mean(ring: number[], axis: number): number {
    return ring.reduce((sum, v) => sum + surface.positions[3 * v + axis]!, 0) / ring.length;
  }
  assert.ok(mean(dome, 1) > mean(rim, 1) && mean(dome, 0) < mean(rim, 0));
  // Left is negative Z. Both rings lie below the opening, but they run
  // across the same tilted floor, so their world Z means need not descend.
  const opening = mean(concha.get(2)!, 2);
  for (const row of [1, 0]) {
    const floor = mean(concha.get(row)!, 2);
    assert.ok(opening < floor && floor < 0);
  }
  const inner = concha.get(0)!;
  const outer = concha.get(1)!;
  assert.equal(inner.length, outer.length + 1);
  const centre = inner.at(-1)!;
  const radius = (v: number): number => Math.hypot(
    surface.positions[3 * v]! - surface.positions[3 * centre]!,
    surface.positions[3 * v + 1]! - surface.positions[3 * centre + 1]!,
    surface.positions[3 * v + 2]! - surface.positions[3 * centre + 2]!,
  );
  for (const [k, v] of outer.entries()) assert.ok(radius(inner[k]!) < radius(v));
});

test("the intact concha follows its tilted floor through the centre on both sides", (): void => {
  const hollow = sketches.concha!;
  const { owners, parts, charts, positions } = untrimmed;
  const point = new Float64Array(3);
  for (const side of ["concha", "concha.right"]) {
    const vertices: number[] = [];
    for (const [v, owner] of owners.entries()) if (parts[owner] === side) vertices.push(v);
    assert.ok(vertices.length > 1);
    const centre = vertices.pop()!;
    for (const v of vertices) {
      const row = charts[2 * v]!;
      const column = charts[2 * v + 1]! * hollow.rows[0]!.length;
      sampleSketchInto(hollow, row, column, false, point, 0);
      const at = `${side} at row ${row}, column ${column}`;
      assert.ok(Math.abs(1000 * positions[3 * v]! - point[2]!) < 1e-9, at);
      assert.ok(Math.abs(1000 * positions[3 * v + 1]! - point[1]!) < 1e-9, at);
      const lateral = side === "concha" ? -point[0]! : point[0]!;
      assert.ok(Math.abs(1000 * positions[3 * v + 2]! - lateral) < 1e-9, at);
    }
    const [x, y, z] = hollow.start!;
    assert.deepEqual(Array.from(positions.subarray(3 * centre, 3 * centre + 3)),
      [0.001 * z, 0.001 * y, (side === "concha" ? -0.001 : 0.001) * x]);
  }
});

let sketches: Readonly<Record<string, IHumanSkinSketch>>;
let profile: ReturnType<typeof drawHumanFace>["mouth"];
let original: ReturnType<typeof head>;
let project: () => {
  mesh: ReturnType<typeof head>;
  field: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>;
  lines: AutoMovieVector3Tuple[][];
};
let untrimmed: ReturnType<typeof head>;
let edited: ReturnType<typeof head>;
let right: IHumanSkinSketch;
const { stations } = HUMAN_LID_RING;
const middle: number = 3 * stations / 4;

function drawHead({ params }: typeof HUMAN_TEST_PEOPLE.averageWoman) {
  const measures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const joints = humanCanonicalJointsOf(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const face = drawHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), notes);
  const { mouth } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition, notes);
  const drawing: Record<string, IHumanSkinSketch> = {
    ...face.sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY),
  };
  return { face, drawing };
}

beforeAll((): void => {
  const { face, drawing } = drawHead(HUMAN_TEST_PEOPLE.averageWoman);
  profile = face.mouth;
  sketches = drawing;
  const lids = face.sketches.lids!;
  // Paired sketches are always drawn in left coordinates. The builder
  // places a right override on the other side exactly once.
  right = {
    ...lids,
    rows: lids.rows.map((row, s) => row.map(([x, y, z], c): AutoMovieVector3Tuple =>
      [x, y, s === middle && c === 5 ? z - 0.25 : z])),
  };
  original = head(sketches, true);
  // Keep the full section controls as a separate comparison. The
  // complete assembly removes the middle of the floor and the strip
  // of each vestibular ray lying in air.
  untrimmed = head(Object.fromEntries(Object.entries(sketches).filter(([name]) =>
    !["noseRim", "earCanal"].includes(name.split(".")[0]!))));
  edited = head({ ...sketches, "lids.right": right });
});

test("the registered eye pockets clear the eyeballs across faces as well as corners", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const joints = humanCanonicalJointsOf(params);
  const { face } = humanHeadAnatomyResolve(params, humanBodyAnatomyResolve(params));
  const { indices, positions, owners, charts, parts } = original;
  const coordinates = new Float64Array(positions.length);
  for (const [i, owner] of owners.entries())
    coordinates.set([owner, charts[2 * i]!, 2 * Math.PI * charts[2 * i + 1]!], 3 * i);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const settled = settleHumanOpeningRows({ positions, indices, owners: parts, coordinates },
    [["globe"], ["globe.right"]], notes);
  for (const side of ["left", "right"] as const) {
    const pocket: number = parts.indexOf(side === "left" ? "globe" : "globe.right");
    const points: AutoMovieVector3Tuple[] = [];
    const rows = new Map<number, number>();
    for (let i: number = 0; i < positions.length; i += 3) {
      if (settled.coordinates[i] !== pocket) continue;
      rows.set(i / 3, points.length);
      points.push([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
    }
    const faces: number[] = [];
    for (let i: number = 0; i < indices.length; i += 3) {
      const a = rows.get(indices[i]!);
      const b = rows.get(indices[i + 1]!);
      const c = rows.get(indices[i + 2]!);
      if (a !== undefined && b !== undefined && c !== undefined) faces.push(a, b, c);
    }
    assert.ok(faces.length > 0);
    const [x, y, z] = joints[side + "Eye"]!;
    const globe = registerHumanEye(HUMAN_SKIN_ACCURACY, resolveHumanEyeGlobe(face.eyeGlobe?.[side]));
    globe([z / 1000, y / 1000, -x / 1000], points, notes, faces);
  }
  assert.deepEqual(notes, []);
});

test("each lid retains its own margin, plate, crease and fold wall after a one-sided edit", (): void => {
  const lids = sketches.lids!;
  function read(surface: ReturnType<typeof head>, part: string, sketch: IHumanSkinSketch): Map<number, number[]> {
    const points = new Map<number, number[]>();
    const chords: number[] = sketch.rows[0]!.map((_, j) => sketch.rows.reduce((sum, row) => {
      const a = row[j]!;
      const b = row[(j + 1) % row.length]!;
      return sum + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }, 0));
    const perimeter: number = chords.reduce((sum, chord) => sum + chord, 0);
    for (const [v, owner] of surface.owners.entries()) {
      if (surface.parts[owner] !== part) continue;
      const s: number = surface.charts[2 * v]!;
      assert.ok(Number.isInteger(s) && s >= 0 && s < stations);
      const position = Array.from(surface.positions.slice(3 * v, 3 * v + 3));
      const c: number = sketch.rows[s]!.findIndex(([x, y, z]) =>
        position[0] === 0.001 * z && position[1] === 0.001 * y && Math.abs(position[2]!) === 0.001 * x);
      if (![0, 2, 4, 5, 6].includes(c)) continue;
      const phase: number = chords.slice(0, c).reduce((sum, chord) => sum + chord, 0) / perimeter;
      assert.ok(Math.abs(surface.charts[2 * v + 1]! - phase) < 1e-12,
        `${part} column ${c}, expected phase ${phase}, received ${surface.charts[2 * v + 1]}`);
      const key: number = c * stations + s;
      assert.ok(!points.has(key));
      points.set(key, position);
    }
    return points;
  }
  const left = read(original, "lids", lids);
  assert.deepEqual(read(edited, "lids", lids), left);
  const changed = read(edited, "lids.right", right);
  for (let s: number = 0; s < stations; ++s) {
    for (const c of [0, 2, 4, 5, 6]) {
      const key: number = c * stations + s;
      for (const [source, points] of [[lids, left], [right, changed]] as const) {
        const [x, y, z] = source.rows[s]![c]!;
        const sign: number = source === right ? 1 : -1;
        assert.deepEqual(points.get(key), [0.001 * z, 0.001 * y, sign * 0.001 * x], `station ${s} column ${c}`);
      }
    }
  }
  const crease: number = middle + 5 * stations;
  assert.ok(left.get(crease)![0]! < left.get(crease + stations)![0]!);
  assert.ok(changed.get(crease)![0]! < left.get(crease)![0]!);
});
