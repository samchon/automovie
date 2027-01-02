import { AutoMovieGeometryMeshCrossingQuery, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyPrepare } from "../../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { readHumanFingerGirths } from "../../digit/readHumanFingerGirths";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { readHumanSkinJoints } from "../../model/readHumanSkinJoints";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../../test/people/createRegisteredHumanSurvey";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSurface } from "../IHumanSurface";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { buildHumanSurface } from "../buildHumanSurface";
import { sketchHumanOralLining } from "../face/sketchHumanOralLining";
import { HUMAN_PALM_FORM } from "../limb/HUMAN_PALM_FORM";
import { drawHumanArms } from "../limb/drawHumanArms";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { resolveHumanJoinWidths } from "./resolveHumanJoinWidths";
import { realizeHumanJoinAtlas } from "./realizeHumanJoinAtlas";
import { fitHumanSurfaceCage } from "./fitHumanSurfaceCage";
import { ARM_COLS } from "./ARM_COLS";
import { LEG_COLS } from "./LEG_COLS";
import { HEAD_COLS } from "./HEAD_COLS";

function draw(person: Parameters<typeof createRegisteredHumanSurvey>[0]) {
  const reg = createRegisteredHumanSurvey(person);
  assert.ok(reg.bind !== undefined);
  const joints = readHumanSkinJoints(reg.bind, "test");
  assert.equal(joints.success, true);
  const measures = humanBodyAnatomyPrepare(reg.parameters, []).measures;
  const sex = humanBodyAnatomySexOf(reg.parameters);
  const head = humanHeadAnatomyResolve(reg.parameters, measures);
  const res = sketchHumanSkin(
    joints.value,
    measures,
    head,
    readHumanFingerGirths(reg.parameters.extremities),
  );
  const face = registerHumanSkinFace(
    res.face,
    joints.value,
    sex,
    0.0001,
    head.face.mouth.dentition,
    [],
    res.features,
  );
  const baseSketches: typeof res.sketches = {
    ...res.sketches,
    "mouth.sac": sketchHumanOralLining(face.mouth, 0.0001),
  };
  return baseSketches;
}

/** Every named span must use a physical edge once in each direction. */
function assertPhysicalRows(surface: Omit<IHumanSurface, "normals">): void {
  assert.ok(surface.boundaries && surface.openBoundaries);
  const n: number = surface.owners.length;
  const counts: Map<number, number> = new Map();
  const names: Map<number, string> = new Map();
  for (const { owner, edges } of surface.net?.cuts ?? []) {
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i]!, b = edges[i + 1]!;
      assert.ok(a >= 0 && a < n && b >= 0 && b < n && a !== b);
      for (const key of [a * n + b, b * n + a]) {
        assert.ok(!counts.has(key), "two cut claims on a single physical edge");
        counts.set(key, 0);
        names.set(key, surface.parts[owner]!);
      }
    }
  }
  for (const [name, ids] of Object.entries(surface.boundaries)) {
    assert.ok(ids.length >= 2, name);
    assert.equal(new Set(ids).size, ids.length, name);
    const end = surface.openBoundaries.includes(name) ? ids.length - 1 : ids.length;
    for (let i = 0; i < end; ++i) {
      const a = ids[i]!;
      const b = ids[(i + 1) % ids.length]!;
      assert.ok(a >= 0 && a < n && b >= 0 && b < n, name);
      counts.set(a * n + b, 0);
      counts.set(b * n + a, 0);
      names.set(a * n + b, name);
      names.set(b * n + a, name);
    }
  }
  for (let i = 0; i < surface.indices.length; ++i) {
    const a = surface.indices[i]!;
    const b = surface.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const key = a * n + b;
    const count = counts.get(key);
    if (count !== undefined) counts.set(key, count + 1);
  }
  for (const [key, count] of counts)
    assert.equal(count, 1, `${names.get(key)} edge ${Math.floor(key / n)} to ${key % n}`);
}

function assertSharedWebs(surface: Omit<IHumanSurface, "normals">): void {
  const rails = surface.boundaries!;
  const follows = (loop: Int32Array, path: Int32Array, direction: number): boolean => {
    const start = loop.indexOf(path[0]!);
    return start >= 0 && path.every((v, k) => loop[(start + k * direction + loop.length) % loop.length] === v);
  };
  for (const suffix of ["", ".right"]) {
    for (const [rim, ...digits] of [
      ["palm", "index", "middle", "ring", "pinky"],
      ["ball", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"],
    ]) {
      const outer = new Set(rails[`${rim}${suffix}`]!);
      for (let k = 1; k < digits.length; ++k) {
        const name = `${digits[k - 1]}.web${suffix}`;
        const web = rails[name]!;
        const a = rails[`${digits[k - 1]}.root${suffix}`]!;
        const b = rails[`${digits[k]}.root${suffix}`]!;
        assert.ok(surface.openBoundaries!.includes(name), name);
        assert.equal(web.length, 5);
        assert.ok(outer.has(web[0]!) && outer.has(web.at(-1)!), name);
        assert.ok(follows(a, web, 1) && follows(b, web, -1), name);
        assert.deepEqual(new Set(a.filter((v) => b.includes(v))), new Set(web));
      }
    }
  }
}

/** Retain mixed-owner faces, including the web strips and nail returns. */
function assertLimbClearance(surface: Omit<IHumanSurface, "normals">): void {
  const names = ["arm", "leg", "foot", "thumb", "index", "middle", "ring", "pinky",
    "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"];
  const parts = new Set(names.flatMap((name) => [name, name + "Nail"]));
  const included = surface.parts.map((name) => parts.has(name.replace(/\.right$/u, "")));
  const faces: number[] = [];
  const { indices, owners, positions } = surface;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    if (included[owners[a]!] || included[owners[b]!] || included[owners[c]!]) faces.push(a, b, c);
  }
  assert.ok(faces.length > 0);
  const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(positions), indices: Uint32Array.from(faces), normals: null, uvs: null, skin: null,
  });
  assert.deepEqual(inspect(positions).crossings, []);
}

/** Test the emitted triangles on both sides of each section. A closed
 * combinatorial loop alone can still turn back or contain a flat face. */
function assertLimbSections(
  mesh: Omit<IHumanSurface, "normals">,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
): void {
  const point = (v: number): AutoMovieVector3Tuple => [
    mesh.positions[3 * v]!, mesh.positions[3 * v + 1]!, mesh.positions[3 * v + 2]!,
  ];
  const n = mesh.owners.length;
  const edges = new Map<number, { name: string; centre: AutoMovieVector3Tuple }>();
  const opposite = new Map<number, AutoMovieVector3Tuple>();
  for (const side of ["", ".right"]) {
    const arm = sketches["arm" + side] ?? sketches.arm!;
    const leg = sketches["leg" + side] ?? sketches.leg!;
    assert.ok(arm.palmStations && leg.legStations);
    const sections: [string, number][] = [
      ["palmWrist", arm.palmStations.wrist], ["knuckle", arm.palmStations.knuckle],
      ["thigh", leg.legStations[0.252]!], ["midThigh", leg.legStations[0.53]!],
      ["freeThigh", leg.legStations[0.713]!], ["distalThigh", leg.legStations[0.835]!],
      ["lowerThigh", leg.legStations[0.957]!], ["knee", leg.legStations[1.015]!],
      ["tibialTuberosity", leg.legStations[1.128]!], ["calf", leg.legStations[1.311]!],
      ["ankleTape", leg.legStations[1.876]!],
    ];
    if (leg.lowerPatella !== undefined) sections.push(["lowerPatella", leg.lowerPatella]);
    for (const [label, place] of sections) {
      const name = label + side;
      const ids = mesh.boundaries![name]!;
      assert.equal(ids.length, label === "palmWrist" ? 2 * ARM_COLS : label === "knuckle" ? ARM_COLS
        : label === "thigh" ? LEG_COLS : 2 * LEG_COLS, name);
      const centre = AutoMovieGeometrySolidVector.combine(Array.from(ids, (v): [number, AutoMovieVector3Tuple] => [1 / ids.length, point(v)]));
      const row = label === "palmWrist" || label === "knuckle"
        ? arm.rows[arm.places!.indexOf(place)] : undefined;
      if (label === "palmWrist" || label === "knuckle") assert.ok(row, name);
      let angle = 0;
      let total = 0;
      for (let i = 0; i < ids.length; ++i) {
        const a = ids[i]!;
        const b = ids[(i + 1) % ids.length]!;
        assert.ok(Math.abs(mesh.charts[2 * a]! - place) < 1e-10, name);
        const u = mesh.charts[2 * a + 1]!;
        const d = mesh.charts[2 * b + 1]! - u;
        const step = d - Math.round(d);
        assert.notEqual(step, 0, name);
        angle += step;
        total += Math.abs(step);
        if (row) {
          // Reconstruct from the measured drawing, independent of the loft.
          const col = u * row.length;
          const j = Math.floor(col);
          const p = row[j % row.length]!;
          const q = row[(j + 1) % row.length]!;
          const [x, y, z] = AutoMovieGeometrySolidVector.combine([[1 - (col - j), p], [col - j, q]]);
          const actual = point(a);
          assert.ok(Math.abs(1000 * actual[0] - z) < 1e-9, name);
          assert.ok(Math.abs(1000 * actual[1] - y) < 1e-9, name);
          assert.ok(Math.abs(1000 * actual[2] - (side ? x : -x)) < 1e-9, name);
        }
        edges.set(a * n + b, { name, centre });
        edges.set(b * n + a, { name, centre });
      }
      assert.ok(Math.abs(Math.abs(angle) - 1) < 1e-10 && Math.abs(total - 1) < 1e-10, name);
    }
  }
  for (let i = 0; i < mesh.indices.length; ++i) {
    const a = mesh.indices[i]!;
    const b = mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const edge = edges.get(a * n + b);
    if (!edge) continue;
    const c = mesh.indices[i % 3 === 0 ? i + 2 : i - 1]!;
    const origin = point(a);
    const normal = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point(b), origin), AutoMovieGeometrySolidVector.sub(point(c), origin));
    assert.ok(AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(origin, edge.centre)) > 0, `${edge.name} fold at ${a},${b},${c}`);
    const other = opposite.get(b * n + a);
    if (other) {
      assert.ok(AutoMovieGeometrySolidVector.dot(normal, other) > 0, `${edge.name} reverses across ${a},${b}`);
      opposite.delete(b * n + a);
    } else opposite.set(a * n + b, normal);
    edges.delete(a * n + b);
  }
  assert.equal(edges.size, 0);
  assert.equal(opposite.size, 0);
}

function inspectManifold(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  partners: Int32Array | undefined,
): {
  readonly vertices: number;
  readonly edges: number;
  readonly faces: number;
  readonly euler: number;
  readonly open: number;
  readonly sameDir: number;
  readonly nonManifold: number;
  readonly nonFinite: number;
  readonly volumeLiters: number;
  readonly badFaceMirror: number;
  readonly maxMirrorPosErr: number;
} {
  const vertices: number = positions.length / 3;
  const faces: number = indices.length / 3;
  let nonFinite: number = 0;
  for (let i: number = 0; i < positions.length; ++i) {
    if (!Number.isFinite(positions[i]!)) ++nonFinite;
  }
  const dir: Map<number, number> = new Map();
  const undir: Map<number, number> = new Map();
  const triSet: Set<string> = new Set();
  let sameDir: number = 0;
  let vol6: number = 0;
  const ox: number = positions[0]!;
  const oy: number = positions[1]!;
  const oz: number = positions[2]!;
  for (let f: number = 0; f < faces; ++f) {
    const a: number = indices[3 * f]!;
    const b: number = indices[3 * f + 1]!;
    const c: number = indices[3 * f + 2]!;
    const min = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b];
    triSet.add(`${min[0]},${min[1]},${min[2]}`);
    const ax: number = positions[3 * a]! - ox;
    const ay: number = positions[3 * a + 1]! - oy;
    const az: number = positions[3 * a + 2]! - oz;
    const bx: number = positions[3 * b]! - ox;
    const by: number = positions[3 * b + 1]! - oy;
    const bz: number = positions[3 * b + 2]! - oz;
    const cx: number = positions[3 * c]! - ox;
    const cy: number = positions[3 * c + 1]! - oy;
    const cz: number = positions[3 * c + 2]! - oz;
    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const dk: number = u * vertices + v;
      if ((dir.get(dk) ?? 0) > 0) ++sameDir;
      dir.set(dk, (dir.get(dk) ?? 0) + 1);
      const lo: number = u < v ? u : v;
      const hi: number = u < v ? v : u;
      const uk: number = lo * vertices + hi;
      undir.set(uk, (undir.get(uk) ?? 0) + 1);
    }
  }
  let open: number = 0;
  let nonManifold: number = 0;
  for (const count of undir.values()) {
    if (count === 1) ++open;
    else if (count > 2) ++nonManifold;
  }
  let badFaceMirror: number = 0;
  let maxMirrorPosErr: number = 0;
  if (partners !== undefined) {
    for (let f: number = 0; f < faces; ++f) {
      const a: number = partners[indices[3 * f]!]!;
      const b: number = partners[indices[3 * f + 2]!]!;
      const c: number = partners[indices[3 * f + 1]!]!;
      const min = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b];
      if (!triSet.has(`${min[0]},${min[1]},${min[2]}`)) ++badFaceMirror;
    }
    for (let v: number = 0; v < vertices; ++v) {
      const u: number = partners[v]!;
      assert.equal(partners[u], v);
      const err: number = Math.max(
        Math.abs(positions[3 * v]! - positions[3 * u]!),
        Math.abs(positions[3 * v + 1]! - positions[3 * u + 1]!),
        Math.abs(positions[3 * v + 2]! + positions[3 * u + 2]!),
      );
      if (err > maxMirrorPosErr) maxMirrorPosErr = err;
    }
  }
  const edges: number = undir.size;
  return {
    vertices,
    edges,
    faces,
    euler: vertices - edges + faces,
    open,
    sameDir,
    nonManifold,
    nonFinite,
    volumeLiters: (vol6 / 6) * 1000,
    badFaceMirror,
    maxMirrorPosErr,
  };
}

describe("buildSharedHumanSurface", (): void => {
  test("constructs a closed Euler-2 bit-exact mirror-symmetric shared manifold across casts", (): void => {
    let referenceIndices: Uint32Array | undefined;
    let referenceRails: Readonly<Record<string, Int32Array>> | undefined;
    let referenceVertexCount: number | null = null;
    for (const castName of ["averageWoman", "averageMan", "child"] as const) {
      const sketches = draw(HUMAN_TEST_PEOPLE[castName]);
      const surface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, sketches);
      assert.equal(surface.notes.length, 0);
      assert.ok(surface.boundaries);
      const rails = surface.boundaries;
      if (referenceIndices === undefined) {
        referenceIndices = surface.indices;
        referenceRails = rails;
      } else {
        assert.deepEqual(surface.indices, referenceIndices, `${castName} oriented connectivity`);
        assert.deepEqual(rails, referenceRails, `${castName} physical rim IDs`);
      }
      for (const name of ["lid.front", "lid.back", "lid.crease", "lid.skirt"]) {
        for (const suffix of ["", ".right"]) {
          const loop = rails[name + suffix]!;
          assert.equal(loop.length, 48);
          for (let i = 0; i < loop.length; ++i) assert.equal(surface.charts[2 * loop[i]!]!, i);
        }
      }
      const wrist = rails.wrist!;
      assert.equal(wrist.length, 2 * ARM_COLS);
      assert.deepEqual(wrist.map((v) => surface.partners![v]!), rails["wrist.right"]);
      for (const name of ["calf", "knee", "ankleTape"]) {
        const loop = rails[name]!;
        assert.equal(loop.length, 2 * LEG_COLS);
        assert.deepEqual(loop.map((v) => surface.partners![v]!), rails[`${name}.right`]);
      }
      assertPhysicalRows(surface);
      assertSharedWebs(surface);
      for (const suffix of ["", ".right"]) {
        for (const name of ["nostril", "earCanal"]) {
          const path = rails[name + suffix]!;
          const opening = sketches[name + suffix] ?? sketches[name]!;
          const row = name === "nostril" ? 1 : 3;
          const exterior = name === "nostril" ? 0 : 4;
          const centre = (r: number): AutoMovieVector3Tuple => {
            const points = opening.rows[r]!;
            return AutoMovieGeometrySolidVector.combine(points.map(([x, y, z]) => [0.001 / points.length, [z, y, suffix ? x : -x]]));
          };
          const air = centre(row);
          const axis = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(centre(2), centre(exterior)))!;
          const radial = (v: number) => {
            const p = AutoMovieGeometrySolidVector.sub([surface.positions[3 * v]!, surface.positions[3 * v + 1]!,
              surface.positions[3 * v + 2]!], air);
            return AutoMovieGeometrySolidVector.sub(p, AutoMovieGeometrySolidVector.scale(axis, AutoMovieGeometrySolidVector.dot(p, axis)));
          };
          assert.ok(path.length >= 12 && !surface.openBoundaries!.includes(name + suffix));
          let turn = 0;
          let sweep = 0;
          for (let k = 0; k < path.length; ++k) {
            const a = radial(path[k]!);
            const b = radial(path[(k + 1) % path.length]!);
            const angle = Math.atan2(AutoMovieGeometrySolidVector.dot(axis, AutoMovieGeometrySolidVector.cross(a, b)), AutoMovieGeometrySolidVector.dot(a, b));
            assert.ok(Math.abs(angle) > 0 && Math.abs(angle) < Math.PI, name + suffix);
            turn += angle;
            sweep += Math.abs(angle);
          }
          assert.ok(Math.abs(Math.abs(turn) - 2 * Math.PI) < 1e-10, name + suffix);
          assert.ok(Math.abs(sweep - 2 * Math.PI) < 1e-10, name + suffix);
        }
      }
      assertLimbClearance(surface);
      assertLimbSections(surface, sketches);
      for (const name of ["wrist", "calf", "knee", "thigh", "ankle", "ankleTape", "heel", "axilla", "palm", "ball"]) {
        for (const suffix of ["", ".right"]) {
          assert.ok(rails[name + suffix], name);
          assert.ok(!surface.openBoundaries!.includes(name + suffix), name);
        }
      }
      assert.ok(surface.openBoundaries!.includes("floor"));
      for (const name of ["lip", "slit"]) {
        const upper = rails[`${name}.upper`]!;
        const lower = rails[`${name}.lower`]!;
        assert.equal(upper.length, lower.length);
        assert.equal(upper[0], lower[0]);
        assert.equal(upper.at(-1), lower.at(-1));
        for (let i = 1; i + 1 < upper.length; ++i) {
          assert.notEqual(upper[i], lower[i]);
          if (name === "lip") {
            const a = 3 * upper[i]!;
            const b = 3 * lower[i]!;
            assert.deepEqual(surface.positions.subarray(a, a + 3), surface.positions.subarray(b, b + 3));
          }
        }
      }
      for (const name of ["thumb", "index", "middle", "ring", "pinky",
        "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"]) {
        const edge = rails[`${name}.edge`]!;
        assert.equal(edge.length, sketches[`${name}Nail`]!.nail!.turns[0]!.length - 2);
        const centre = edge[(edge.length - 1) / 2]!;
        assert.equal(surface.parts[surface.owners[centre]!], `${name}Nail`);
        assert.deepEqual(edge.map((id) => surface.partners![id]!), rails[`${name}.edge.right`]);
        for (const suffix of ["", ".right"]) {
          const path = (part: string): Int32Array => {
            const key = `${name}.${part}${suffix}`;
            assert.ok(surface.openBoundaries!.includes(key), key);
            return rails[key]!;
          };
          const bed = path("bed");
          const front = path("edge");
          const first = path("bank.first");
          const last = path("bank.last");
          assert.equal(first.length, sketches[`${name}Nail`]!.nail!.places.length);
          assert.equal(last.length, first.length);
          assert.equal(first[0], bed[0]);
          assert.equal(last[0], bed.at(-1));
          assert.equal(first.at(-1), front[0]);
          assert.equal(last.at(-1), front.at(-1));
          for (const v of rails[`${name}.tip${suffix}`]!)
            assert.equal(surface.parts[surface.owners[v]!], name + suffix);
        }
      }
      assert.ok(surface.partners !== undefined, `${castName} must emit exact sagittal partners`);
      const stats = inspectManifold(surface.positions, surface.indices, surface.partners);
      assert.equal(stats.euler, 2, `${castName} Euler`);
      assert.equal(stats.open, 0, `${castName} open edges`);
      assert.equal(stats.sameDir, 0, `${castName} same-dir edges`);
      assert.equal(stats.nonManifold, 0, `${castName} non-manifold edges`);
      assert.equal(stats.nonFinite, 0, `${castName} non-finite coords`);
      assert.ok(stats.volumeLiters > 10, `${castName} positive enclosed volume`);
      assert.equal(stats.badFaceMirror, 0, `${castName} exact mirrored triangles`);
      assert.equal(stats.maxMirrorPosErr, 0, `${castName} bit-exact mirrored coordinates`);

      // The first four rings of the head are the collar above the trunk.
      // Following a meridian up the neck must never send it back on itself.
      for (let v = HEAD_COLS; v < 3 * HEAD_COLS; ++v) {
        assert.equal(surface.parts[surface.owners[v]!]!, "head");
        let forward: number = 0;
        for (let axis = 0; axis < 3; ++axis) {
          const i: number = 3 * v + axis;
          const p: number = surface.positions[i]!;
          forward += (p - surface.positions[i - 3 * HEAD_COLS]!) * (surface.positions[i + 3 * HEAD_COLS]! - p);
        }
        assert.ok(forward > 0, `${castName} neck turns back at vertex ${v}`);
      }
      // A meridian can run almost along its ring without reversing.
      // Keep at least a quarter of its length across the ring so the
      // triangles still carry a stable normal when the head turns.
      for (let r = 1; r <= 7; ++r) {
        for (let c = 0; c < HEAD_COLS / 4; ++c) {
          const i = 3 * (r * HEAD_COLS + c);
          let across = 0;
          let along = 0;
          let dot = 0;
          for (let k = i; k < i + 3; ++k) {
            const u = surface.positions[k + 3]! - surface.positions[k]!;
            const v = surface.positions[k + 3 * HEAD_COLS]! - surface.positions[k]!;
            across += u * u;
            along += v * v;
            dot += u * v;
          }
          assert.ok(16 * dot * dot < 15 * across * along, `${castName} shallow neck cell at ${r},${c}`);
        }
      }
      if (referenceVertexCount === null) referenceVertexCount = stats.vertices;
      else assert.equal(stats.vertices, referenceVertexCount, `${castName} shared vertex count`);

      // Verify restored declared anatomy (48-station lids + arc-length front phase ~0.035 + crease, earHollow, 3D nose, 3D nails).
      const lidStations: Set<number> = new Set();
      const lidPhases: Set<number> = new Set();
      let earHollowVerts: number = 0;
      let conchaVerts: number = 0;
      let noseVerts: number = 0;
      let wingVerts: number = 0;
      let colVerts: number = 0;
      let nailVerts: number = 0;
      const vCount: number = surface.positions.length / 3;
      const upperLidByPhase: Map<number, { sumX: number; count: number }> = new Map();
      for (let v: number = 0; v < vCount; ++v) {
        const name: string = surface.parts[surface.owners[v]!]!;
        if (name === "lids") {
          const st: number = surface.charts[2 * v]!;
          const sh: number = surface.charts[2 * v + 1]!;
          lidStations.add(Math.round(st * 100));
          const pKey: number = Math.round(sh * 10000);
          lidPhases.add(pKey);
          if (st >= 30 && st <= 42) {
            let acc = upperLidByPhase.get(pKey);
            if (acc === undefined) {
              acc = { sumX: 0, count: 0 };
              upperLidByPhase.set(pKey, acc);
            }
            acc.sumX += surface.positions[3 * v]!;
            ++acc.count;
          }
        } else if (name === "earHollow") {
          ++earHollowVerts;
        } else if (name === "concha") {
          ++conchaVerts;
        } else if (name === "nose") {
          ++noseVerts;
        } else if (name === "noseWing") {
          ++wingVerts;
        } else if (name === "columella") {
          ++colVerts;
        } else if (name.includes("Nail")) {
          ++nailVerts;
        }
      }
      assert.equal(lidStations.size, 48, `${castName} lids must emit exact 48 HUMAN_LID_RING stations`);
      const sortedPhases: number[] = [...lidPhases].sort((a, b) => a - b);
      // Sorted cumulative arc-length phases: index 0 = back margin (0), index 2 = rounded front edge (~0.035),
      // index 5 = supratarsal crease, index 6 = upper fold wall.
      assert.equal(sortedPhases.length, 13, `${castName} lids must preserve all 13 exposed columns (12..0)`);
      const frontPhase: number = sortedPhases[2]! / 10000;
      assert.ok(
        frontPhase > 0.02 && frontPhase < 0.06,
        `${castName} rounded front lid margin phase ${frontPhase.toFixed(4)} must match HUMAN_LID_RING.front (~0.035)`,
      );
      const creaseAcc = upperLidByPhase.get(sortedPhases[5]!)!;
      const foldAcc = upperLidByPhase.get(sortedPhases[6]!)!;
      assert.ok(
        creaseAcc.count > 0 && foldAcc.count > 0 && foldAcc.sumX / foldAcc.count > creaseAcc.sumX / creaseAcc.count,
        `${castName} upper eyelid supratarsal crease (col 5) must recess behind upper fold wall (col 6)`,
      );
      assert.ok(earHollowVerts >= 60, `${castName} earHollow skull clearance vertices`);
      assert.ok(conchaVerts >= 60, `${castName} concha cavity vertices`);
      assert.ok(noseVerts >= 80 && wingVerts >= 8 && colVerts >= 4, `${castName} 3D nasal parts present`);
      assert.ok(nailVerts >= 100, `${castName} 3D nail plates present`);
    }
  });

  test("reflects explicit .right overrides onto the right side without altering remote left geometry", (): void => {
    const baseSketches = draw(HUMAN_TEST_PEOPLE.averageWoman);
    const base = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, baseSketches);
    const duplicate = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, {
      ...baseSketches,
      "bigtoe.right": structuredClone(baseSketches.bigtoe!),
      "arm.right": structuredClone(baseSketches.arm!),
      "ear.right": structuredClone(baseSketches.ear!),
    });
    assert.deepEqual(duplicate, base);
    // A different requested sketch spacing alone cannot alter the
    // physical widths or chart addresses of identical drawings.
    const spacing = Object.fromEntries(Object.entries(baseSketches).map(([name, sketch]) => {
      const copy = { ...sketch, detail: sketch.detail / 2 };
      if (sketch.profile) Object.defineProperty(copy, "profile", { value: sketch.profile });
      return [name, copy];
    }));
    const finer = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, spacing);
    assert.deepEqual(finer.indices, base.indices);
    assert.deepEqual(finer.positions, base.positions);
    assert.deepEqual(finer.boundaries, base.boundaries);
    assert.deepEqual(finer.charts, base.charts);
    // Supply explicit `.right` overrides authored in left-side space (+X working coords), shifted +2 mm outward.
    const shiftEar = {
      ...baseSketches.ear!,
      rows: baseSketches.ear!.rows.map((row) =>
        row.map(([x, y, z]): [number, number, number] => [x + 2, y, z]),
      ),
    };
    const asym = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, {
      ...baseSketches,
      "ear.right": shiftEar,
      "bigtoe.right": baseSketches.bigtoe!,
    });
    assert.equal(asym.partners, undefined);
    assert.deepEqual(asym.indices, base.indices);
    assert.deepEqual(asym.boundaries, base.boundaries);
    assert.deepEqual(asym.openBoundaries, base.openBoundaries);
    assertPhysicalRows(asym);
    assertSharedWebs(asym);
    const stats = inspectManifold(asym.positions, asym.indices, undefined);
    assert.equal(stats.euler, 2, "asymmetric Euler");
    assert.equal(stats.open, 0, "asymmetric open edges");
    assert.equal(stats.sameDir, 0, "asymmetric same-dir edges");
    assert.equal(stats.nonManifold, 0, "asymmetric non-manifold edges");
    // In skin coords (+Z is right, -Z is left): EVERY ear.right vertex must stay strictly on the right side (Z > 0)!
    let rightEarCount: number = 0;
    let rightEarMeanZ: number = 0;
    let leftEarMeanZ: number = 0;
    let leftEarCount: number = 0;
    let maxHipDiff: number = 0;
    const vCount: number = asym.positions.length / 3;
    for (let v: number = 0; v < vCount; ++v) {
      const nm: string = asym.parts[asym.owners[v]!]!;
      if (nm === "ear.right") {
        assert.ok(asym.positions[3 * v + 2]! > 0.04, "ear.right must reflect onto +Z right side");
        rightEarMeanZ += asym.positions[3 * v + 2]!;
        ++rightEarCount;
      } else if (nm === "ear") {
        leftEarMeanZ += asym.positions[3 * v + 2]!;
        ++leftEarCount;
      } else if (nm === "leg" && v < base.positions.length / 3 && base.parts[base.owners[v]!] === "leg") {
        const d: number = Math.hypot(
          asym.positions[3 * v]! - base.positions[3 * v]!,
          asym.positions[3 * v + 1]! - base.positions[3 * v + 1]!,
          asym.positions[3 * v + 2]! - base.positions[3 * v + 2]!,
        );
        if (d > maxHipDiff) maxHipDiff = d;
      }
    }
    assert.ok(rightEarCount > 100 && leftEarCount > 100);
    // Right ear shifted +2 mm outward in left space must sit further right (+Z) than |left ear Z|!
    assert.ok(
      rightEarMeanZ / rightEarCount > Math.abs(leftEarMeanZ / leftEarCount) + 0.0005,
      "explicit ear.right shift must appear on right side without blind symmetrization",
    );
    assert.ok(maxHipDiff < 1e-6, `bigtoe.right override must leave left leg invariant (diff=${maxHipDiff})`);
  });
  test("changing one 50 mm arm to 40 mm leaves the independent measured side fixed", () => {
    const drawn = draw(HUMAN_TEST_PEOPLE.averageWoman);
    const arm = { ...drawn.arm!, half: 50 };
    const paired = { ...drawn, arm, "arm.right": { ...arm } };
    const changed = { ...paired, "arm.right": { ...arm, half: 40 } };
    assert.ok(Math.abs(resolveHumanJoinWidths(paired).shoulder - 11.49) < 1e-12);
    assert.ok(Math.abs(resolveHumanJoinWidths(changed, "right").shoulder - 9.192) < 1e-12);
    const base = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, paired);
    const edited = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, changed);
    assertPhysicalRows(edited);
    assertSharedWebs(edited);
    assert.deepEqual(edited.indices, base.indices);
    assert.notDeepEqual(edited.positions, base.positions);
    for (const name of ["shoulder", "acromion", "deltoid", "wrist", "knee", "knee.right"])
      for (const v of base.boundaries![name]!)
        assert.deepEqual(edited.positions.subarray(3 * v, 3 * v + 3), base.positions.subarray(3 * v, 3 * v + 3));
  });

  test("a separate right palm carries its oblique hand tape through both thumb and web transitions", () => {
    const person = HUMAN_TEST_PEOPLE.averageWoman;
    const sketches = draw(person);
    const knuckle = 0.899;
    const palm = {
      ...HUMAN_PALM_FORM,
      stations: HUMAN_PALM_FORM.stations.map((s) =>
        s.girth.handCircumference === 1 ? { ...s, place: knuckle } : s),
      reach: { ...HUMAN_PALM_FORM.reach, lean: { ...HUMAN_PALM_FORM.reach.lean!, to: knuckle } },
    };
    const own = humanCanonicalJointsOf(person.params);
    const { hands } = drawHumanArms({
      body: humanBodyAnatomyResolve(person.params),
      hands: [{ own, drawing: { palm, fingers: {} }, fingers: {} }],
      separateArm: false,
    });
    const pair = { ...sketches, "arm.right": hands[0]!.arm };
    const mesh = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, pair);
    assert.notEqual(pair["arm.right"].palmStations!.knuckle, sketches.arm!.palmStations!.knuckle);
    assertPhysicalRows(mesh);
    assertSharedWebs(mesh);
    assertLimbSections(mesh, pair);
    assertLimbClearance(mesh);
  });

  test("jun keeps the measured acromion and deltoid crest above the two clear axillary folds", () => {
    const sketches = draw({ params: HUMAN_CAST.jun!.parameters });
    const surface = buildHumanSurface(HUMAN_SKIN_ASSEMBLY, sketches);
    const arm = sketches.arm!;
    assert.ok(arm.profile && arm.deltoid && arm.wristBearings);
    const cap = surface.boundaries!.acromion!;
    const crest = surface.boundaries!.deltoid!;
    const wrist = arm.profile.tapes?.find((place) => Math.abs(place - 2.98) < 0.08);
    assert.ok(wrist !== undefined);
    const measured: [number, number][] = [
      [cap[14]!, arm.deltoid[0]], [crest[2 * (ARM_COLS - 14)]!, arm.deltoid[1]],
    ];
    for (const v of surface.boundaries!.wrist!) measured.push([v, wrist]);
    for (const [v, place] of measured) {
      assert.ok(Math.abs(surface.charts[2 * v]! - place) < 1e-10);
      const count = arm.wristBearings.length;
      const column = surface.charts[2 * v + 1]! * count;
      const j = Math.floor(column);
      const first = arm.wristBearings[j]!;
      const delta = arm.wristBearings[(j + 1) % count]! - first;
      const point = arm.profile.at(place, first + (column - j) * (delta - 360 * Math.round(delta / 360)));
      const actual = surface.positions.subarray(3 * v, 3 * v + 3);
      assert.ok(Math.abs(1000 * actual[0]! - point[2]) < 1e-9);
      assert.ok(Math.abs(1000 * actual[1]! - point[1]) < 1e-9);
      assert.ok(Math.abs(1000 * actual[2]! + point[0]) < 1e-9);
    }
    for (const k of [0, 28, 34])
      assert.ok(surface.positions[3 * cap[14]! + 1]! > surface.positions[3 * cap[k]! + 1]!);
    const leg = sketches.leg!;
    assert.ok(leg.profile && leg.profile.tapes);
    assert.ok(leg.lowerPatella !== undefined);
    assertLimbSections(surface, sketches);
    for (const name of ["thigh", "knee", "calf", "ankleTape"]) {
      for (const v of surface.boundaries![name]!) {
        const place = surface.charts[2 * v]!;
        assert.ok(leg.profile.tapes.some((t) => Math.abs(t - place) < 1e-10), name);
        const point = leg.profile.at(place, surface.charts[2 * v + 1]! * 360);
        assert.ok(Math.abs(1000 * surface.positions[3 * v]! - point[2]) < 1e-9, name);
        assert.ok(Math.abs(1000 * surface.positions[3 * v + 1]! - point[1]) < 1e-9, name);
        assert.ok(Math.abs(1000 * surface.positions[3 * v + 2]! + point[0]) < 1e-9, name);
      }
    }
  });

  test("the fitted limit uses the same physical rims and closes all mixed triangle and quad boundaries", () => {
    const baseSketches = draw(HUMAN_TEST_PEOPLE.averageWoman);

    const { direct, limit, fit, meridians } = fitHumanSurfaceCage(baseSketches);
    assertPhysicalRows(direct);
    assertLimbSections(direct, baseSketches);
    assertPhysicalRows(limit);
    const original = direct.net!.cuts ?? [];
    const refinedCuts = limit.net!.cuts ?? [];
    assert.equal(refinedCuts.length, original.length);
    for (const [i, before] of original.entries()) {
      const after = refinedCuts[i]!;
      assert.equal(after.owner, before.owner);
      assert.deepEqual(after.occurrence, before.occurrence);
      // Removing only the new rows recovers every original directed
      // edge, even when its diagonal stayed between two triangles.
      assert.deepEqual(after.edges.filter((v) => v < direct.owners.length), before.edges);
      for (let j = 1; j < after.edges.length; j += 2)
        if (after.edges[j]! >= direct.owners.length) assert.equal(after.edges[j], after.edges[j + 1]);
    }
    assert.deepEqual(direct.openBoundaries, limit.openBoundaries);
    for (const [name, row] of Object.entries(direct.boundaries!)) {
      const refined = limit.boundaries![name]!;
      assert.deepEqual(refined.filter((v) => v < direct.owners.length), row, name);
      if (direct.openBoundaries!.includes(name)) {
        assert.equal(refined[0], row[0], name);
        assert.equal(refined.at(-1), row.at(-1), name);
      }
    }
    for (const name of ["neck", "shoulder", "mouth", "ear", "hip", "ankle"]) {
      const lines = meridians.get(name)!;
      assert.ok(lines.length >= 4, `missing ${name} fit`);
      assert.ok(lines.every((line) => line.length === 4));
    }
    const neck = realizeHumanJoinAtlas("neck", meridians.get("neck")!, 0.00005, 65536, 9, 6);
    assert.equal(neck.surface.success, true);
    assert.ok(neck.surface.value?.approximationQualified);
    assert.equal(neck.bounds.length, HEAD_COLS);
    for (const bound of neck.bounds) {
      assert.equal(bound.unresolved, 0);
      assert.ok(bound.error <= 0.05 && bound.edge <= 9);
    }
    for (const name of ["wrist", "knee", "calf", "ankleTape", "wrist.right", "knee.right", "calf.right", "ankleTape.right"]) {
      const base = direct.boundaries![name]!;
      const refined = limit.boundaries![name]!;
      assert.equal(refined.length, base.length * 2);
      assert.deepEqual(refined.filter((_, i) => i % 2 === 0), base);
    }
    assert.ok(fit.extraordinaryVertices.count > 0);
    assert.ok(fit.allocatedBytes > 0 && fit.evaluations > 0);
    assert.ok(fit.iterations > 0 && fit.initialShrinkage > 0);
    if (fit.converged) assert.ok(fit.finalLimitError <= 0.00005);
    else assert.ok(fit.failedReason);
    const stats = inspectManifold(limit.positions, limit.indices, undefined);
    assert.equal(stats.euler, 2);
    assert.equal(stats.open + stats.sameDir + stats.nonManifold + stats.nonFinite, 0);
    assert.ok(stats.volumeLiters > 10);
    for (const ids of Object.values(direct.boundaries!)) {
      for (const v of ids) {
        assert.equal(fit.physicalVertices[v], v);
        assert.equal(limit.owners[v], direct.owners[v]);
        for (let i = 0; i < 3; ++i)
          assert.equal(limit.positions[3 * v + i], direct.positions[3 * v + i]);
      }
    }
  });
});
