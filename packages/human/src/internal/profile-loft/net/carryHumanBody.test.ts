import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector, AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { compareHumanNetFaces } from "../../test/skin-rig/compareHumanNetFaces";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { prepareHumanJoinProbe } from "../../test/skin-rig/prepareHumanJoinProbe";
import { readHumanJoinChange } from "../../test/skin-rig/readHumanJoinChange";
import { readHumanSeams } from "../../test/skin-rig/readHumanSeams";
import { readHumanSideGap } from "../../test/skin-rig/readHumanSideGap";
import { traceHumanNetLanding } from "../../test/skin-rig/traceHumanNetLanding";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";

/** The average woman, from whom the net is cut, and adults of other sizes and builds. */
const WEARERS: Readonly<Record<string, IAutoMovieHumanParameters>> = {
  averageWoman: HUMAN_TEST_PEOPLE.averageWoman.params,
  averageMan: HUMAN_TEST_PEOPLE.averageMan.params,
  heavyMan: HUMAN_TEST_PEOPLE.heavyMan.params,
  hana: HUMAN_CAST.hana!.parameters,
  jun: HUMAN_CAST.jun!.parameters,
};

/** Turned faces of a person whose places are told. */
const TOLD: number = 5;

const digits = (forms: object): string[] => Object.keys(forms).flatMap((name) => [name, `${name}Nail`]);

const TOES: readonly string[] = ["foot", ...digits(HUMAN_TOE_FORMS)];

/**
 * Parts that meet each other, with those that cover their open ends. The neck of the trunk lies in the head and its floor in both thighs. Left
 * bare, such an end is a skin of its own that no person shows, and it can come near another part or turn over where the body has nothing.
 */
const JOINS: Readonly<Record<string, readonly string[]>> = {
  armpit: ["trunk", "arm", "leg", "head"],
  groin: ["trunk", "leg"],
  hand: ["arm", ...digits(HUMAN_FINGER_FORMS)],
  foot: TOES,
};

/** Count faces spanning a pair of owners during the existing pass over the cut.
 * Crossings stored for a symmetric net need only its independent side. A
 * triangle on the reflected side can nevertheless span two actual owners.
 */
function joinsOnCut({ owners, parts, count }: Pick<AutoMovieGeometryLoftAssembly.INet, "owners" | "parts" | "count">) {
  const pairs = new Map<number, { original: number; reflected: number; across: number }>();
  const key = (a: number, b: number): number => Math.min(a, b) * parts.length + Math.max(a, b);
  function record(a: number, b: number, side: "original" | "reflected" | "across"): void {
    const pair = key(a, b);
    let tally = pairs.get(pair);
    if (!tally) {
      tally = { original: 0, reflected: 0, across: 0 };
      pairs.set(pair, tally);
    }
    ++tally[side];
  }
  return {
    see(i: number, j: number, k: number): void {
      const a = owners[i]!, b = owners[j]!, c = owners[k]!;
      if (a === b && b === c) return;
      const side = Math.max(i, j, k) < count ? "original" : Math.min(i, j, k) >= count ? "reflected" : "across";
      if (a !== b) record(a, b, side);
      if (c !== a && c !== b) {
        record(a, c, side);
        if (a !== b) record(b, c, side);
      }
    },
    between: (a: number, b: number) => pairs.get(key(a, b)) ?? null,
  };
}

test("the source face count distinguishes reflected joins from previously separated owners", () => {
  const joins = joinsOnCut({
    count: 4, owners: Int32Array.of(0, 0, 1, 1, 0, 0, 2, 2),
    parts: ["trunk", "leg", "leg.right", "arm"],
  });
  joins.see(0, 1, 2);
  joins.see(6, 5, 4);
  joins.see(1, 5, 2);
  joins.see(1, 3, 6);
  assert.deepEqual(joins.between(0, 1), { original: 1, reflected: 0, across: 2 });
  assert.deepEqual(joins.between(2, 0), { original: 0, reflected: 1, across: 1 });
  assert.deepEqual(joins.between(2, 1), { original: 0, reflected: 0, across: 1 });
  assert.equal(joins.between(1, 3), null);
});

/** A fresh contour can reveal a second seam even on a pair the search did not flag. */
function compareSeams(cut: ReturnType<typeof readHumanSeams>, target: ReturnType<typeof readHumanSeams>): string[] {
  const pairs = [...cut.pairs, ...target.pairs.filter(([a, b]) => cut.between(a, b) === 0)];
  return pairs.flatMap(([a, b]) => {
    const before: number = cut.between(a, b);
    const after: number = target.between(a, b);
    return before === after ? [] : [`${a} and ${b} seam count changed from ${before} to ${after}`];
  });
}

test("a fresh contour reveals an extra seam, a missing seam and a new pair independently of the candidates", () => {
  const parts = ["trunk", "arm", "leg", "hand"];
  const indices = Uint32Array.of(0, 1, 2, 3, 4, 5);
  const cut = readHumanSeams({ parts, indices, owners: Int32Array.of(0, 1, 1, 0, 2, 2) });
  const target = readHumanSeams({
    parts, indices: Uint32Array.of(...indices, 6, 7, 8), owners: Int32Array.of(0, 1, 1, 0, 1, 1, 0, 3, 3),
  });
  assert.deepEqual(compareSeams(cut, cut), []);
  assert.deepEqual(compareSeams(cut, target), [
    "trunk and arm seam count changed from 1 to 2",
    "trunk and leg seam count changed from 1 to 0",
    "trunk and hand seam count changed from 0 to 1",
  ]);
});

/** Smallest angle of a triangle in degrees with its place, and the faces that lie against their normals, by the start of each. */
function judge(
  { positions, normals }: Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "normals">, indices: Uint32Array,
  see?: ReturnType<typeof joinsOnCut>["see"],
): { sharpest: number; at: AutoMovieVector3Tuple; turned: number[] } {
  let greatest: number = -1;
  let at: AutoMovieVector3Tuple = [0, 0, 0];
  const turned: number[] = [];
  for (let f: number = 0; f < indices.length; f += 3) {
    const ids: number[] = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    see?.(ids[0]!, ids[1]!, ids[2]!);
    const [a, b, c] = ids.map((id) => read(positions, id)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
      const [u, v] = [AutoMovieGeometrySolidVector.sub(q, p), AutoMovieGeometrySolidVector.sub(r, p)];
      const scale: number = Math.sqrt(AutoMovieGeometrySolidVector.dot(u, u) * AutoMovieGeometrySolidVector.dot(v, v));
      // A collapsed edge leaves no opening at the opposite corner.
      const cosine: number = scale === 0 ? 1 : AutoMovieGeometrySolidVector.dot(u, v) / scale;
      if (cosine > greatest) [greatest, at] = [cosine, p];
    }
    const out: AutoMovieVector3Tuple = ids.map((id) => read(normals, id)).reduce((sum, n) => AutoMovieGeometrySolidVector.add(sum, n));
    if (AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b, a), AutoMovieGeometrySolidVector.sub(c, a)), out) > 0) continue;
    turned.push(f);
  }
  return { sharpest: AutoMovieGeometryMath.acos(greatest) * 180 / Math.PI, at, turned };
}

const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];

const place = (point: AutoMovieVector3Tuple): string => point.map((v) => v.toFixed(1)).join(", ");

type Skin = Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "normals">;

/** On parts that the cut held apart, distinguish a true join on the target from a warning on its carried triangles. */
function opposite(
  mesh: AutoMovieGeometryLoftAssembly.IMesh, pair: readonly [string, string], point: AutoMovieVector3Tuple,
) {
  const { indices, positions, owners, parts } = mesh;
  const one: number = parts.indexOf(pair[0]);
  const other: number = parts.indexOf(pair[1]);
  assert.ok(one >= 0 && other >= 0);
  let joined: number = 0;
  let nearest: number = Infinity;
  let offset: number = -1;
  const weights = new Float64Array(3);
  let at: AutoMovieVector3Tuple | undefined;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    if (owners[a] !== other && owners[b] !== other && owners[c] !== other) continue;
    if (owners[a] === one || owners[b] === one || owners[c] === one) ++joined;
    if (owners[a] !== other || owners[b] !== other || owners[c] !== other) continue;
    const p = 3 * a, q = 3 * b, r = 3 * c;
    const squared = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      point[0], point[1], point[2],
      positions[p]!, positions[p + 1]!, positions[p + 2]!,
      positions[q]!, positions[q + 1]!, positions[q + 2]!,
      positions[r]!, positions[r + 1]!, positions[r + 2]!, weights,
    );
    if (squared >= nearest) continue;
    nearest = squared;
    offset = i;
    const coordinate = (j: number): number => positions[p + j]! * weights[0]! + positions[q + j]! * weights[1]! + positions[r + j]! * weights[2]!;
    at = [coordinate(0), coordinate(1), coordinate(2)];
  }
  return { joined, offset, at, distance: at && Math.sqrt(nearest) };
}

/** Preserve the three actual corners, even when rounding their positions gives one place. */
function tellCorners(indices: Uint32Array, offset: number, cut: Skin, carried?: Skin): string {
  const corners = [offset, offset + 1, offset + 2].map((i) => {
    const id: number = indices[i]!;
    const at = (skin: Skin) => ({ point: read(skin.positions, id), normal: read(skin.normals, id) });
    return { id, cut: at(cut), carried: carried && at(carried) };
  });
  return `corners at index offset ${offset} (mm) ${JSON.stringify(corners)}`;
}

/** How many faces are turned over, on which parts or between which, how many touch a crossing, and where the first ones lie. */
function tellTurned(
  { indices, owners, parts, crossings, count }: AutoMovieGeometryLoftAssembly.INet, positions: Float64Array, turned: readonly number[],
): string[] {
  if (turned.length === 0) return [];
  const beside: ReadonlySet<number> = new Set(crossings.flatMap(({ vertices }) => vertices.map((id) => id % count)));
  const numbers: Map<string, number> = new Map();
  let touching: number = 0;
  for (const f of turned) {
    const ids: number[] = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    const names: string = [...new Set(ids.map((id) => parts[owners[id]!]!))].sort().join(" and ");
    numbers.set(names, (numbers.get(names) ?? 0) + 1);
    if (ids.some((id) => beside.has(id % count))) ++touching;
  }
  return [`${turned.length} faces are turned over, ${[...numbers].map(([names, times]) => `${times} on ${names}`).join(", ")}, ${
    touching} touch a crossing, first at ${turned.slice(0, TOLD).map((f) => place(read(positions, indices[f]!))).join("; ")}`,
    `first turned face at index offset ${turned[0]} with vertices ${indices.subarray(turned[0]!, turned[0]! + 3).join(", ")}`];
}

/** Keep what a function gives for each key. */
function once<K, T>(make: (key: K) => T): (key: K) => T {
  const known: Map<K, T> = new Map();
  return (key) => {
    if (!known.has(key)) known.set(key, make(key));
    return known.get(key)!;
  };
}

describe("the net of an average woman fits her and other adults", () => {
  // The cells are those of the product. In wider ones two skins that the person holds apart read as one join.
  // The whole body is drawn, since only there a tube stands for the head.
  const draw = once((params: IAutoMovieHumanParameters): Record<string, IHumanSkinSketch> => drawHumanTestBody(params).sketches);
  for (const [join, parts] of Object.entries(JOINS)) {
    const compose = (params: IAutoMovieHumanParameters): ReturnType<typeof composeHumanSkin> =>
      composeHumanSkin(keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(parts))!, draw(params));
    const cut = once((params: IAutoMovieHumanParameters) => {
      const { tree, mirror } = compose(params);
      const { mesh, net } = AutoMovieGeometryLoftAssembly.prepareNet(tree, mirror);
      // The mesh and its net can share the same buffer. Keep the original triangle order independently.
      const indices: Uint32Array = mesh.indices.slice();
      const joins = joinsOnCut(net);
      const seams = readHumanSeams({ indices, owners: net.owners, parts: net.parts });
      return { net, mesh, indices, joins, seams, reference: judge(mesh, indices, joins.see) };
    });
    test(`${join} from which the net is cut`, () => {
      const { net, mesh, indices, reference } = cut(WEARERS.averageWoman!);
      assert.deepEqual([
        ...tellTurned(net, mesh.positions, reference.turned),
        ...(reference.turned.length ? [tellCorners(indices, reference.turned[0]!, mesh)] : []),
      ], []);
      assert.ok(reference.sharpest > 0, `no opening at ${place(reference.at)}`);
    });
    for (const [name, params] of Object.entries(WEARERS))
      test(`${join} of ${name}`, () => {
        const { net, mesh, indices, reference, joins, seams } = cut(WEARERS.averageWoman!);
        const own = compose(params);
        const landing = traceHumanNetLanding(net, mesh.positions);
        const carried = AutoMovieGeometryLoftAssembly.carry(net, own.tree, own.mirror, landing.trace);
        if (carried.incompatible !== null) assert.fail(carried.incompatible.join("; "));
        assert.equal(landing.count(), net.count);
        const { positions, normals, charts, residual, pressed, lost, added, addedWitnesses, outsideWitnesses } = carried;
        assert.equal(net.indices.length, indices.length);
        const changed: number = indices.findIndex((id, i) => id !== net.indices[i]);
        assert.equal(changed, -1, `the first changed corner is at index ${changed}`);
        assert.equal(positions.length, mesh.positions.length);
        assert.equal(normals.length, mesh.normals.length);
        assert.equal(charts.length, 2 * net.owners.length);
        const sketches = draw(params);
        const ends = net.parts.map((part) => (sketches[part] ?? sketches[part.replace(/\.right$/u, "")]!).rows.length);
        for (let id = 0; id < net.owners.length; ++id) {
          const station = charts[2 * id]!;
          const turn = charts[2 * id + 1]!;
          const owner = net.owners[id]!;
          if (station >= -1 && station <= ends[owner]! && turn >= 0 && turn <= 1) continue;
          assert.fail(`vertex ${id} on ${net.parts[owner]} has station ${station}, turn ${turn}`);
        }
        assert.ok(residual.vertex >= 0 && residual.vertex < net.count);
        const { sharpest, at, turned } = judge({ positions, normals }, indices);
        assert.deepEqual(carried.turned, {
          count: turned.length, at: turned.length ? read(positions, net.indices[turned[0]!]!) : null,
        });
        const names: readonly string[] = lost.map((on) => on.join(" and "));
        const lostIds = new Map(carried.lostCrossings.map((crossing, i) => [crossing, i]));
        assert.equal(lostIds.size, names.length);
        const locations: string[] = [];
        const probe = prepareHumanJoinProbe(own.tree);
        if (lostIds.size) net.crossings.forEach((crossing, ordinal) => {
          const i = lostIds.get(crossing);
          if (i === undefined) return;
          assert.deepEqual(crossing.on.map(({ part }) => net.parts[part]), lost[i]);
          // A lost chart correspondence does not establish that the target
          // parts separated. Measure each part at the same two world points.
          const sample = (point: AutoMovieVector3Tuple) => ({
            point, distances: lost[i]!.map((part) => probe(part, point)),
          });
          const vertices = crossing.vertices.map((v) => ({
            vertex: v, cut: read(mesh.positions, v),
            landed: sample([landing.coordinate(v, 0), landing.coordinate(v, 1), landing.coordinate(v, 2)]),
            opened: sample(read(positions, v)),
          }));
          const detail = { comes: crossing.comes, lift: crossing.lift, vertices };
          locations.push(`lost ${names[i]} at crossing ${ordinal} in mm ${JSON.stringify(detail)}`);
        });
        assert.equal(locations.length, lost.length);
        const changes: ReturnType<typeof compareHumanNetFaces> | null =
          turned.length ? compareHumanNetFaces(indices, mesh, carried, reference.turned, turned) : null;
        // A candidate says that a patch comes near, and asks for a new contour.
        // Compare every seam on that contour. Also check the carried faces
        // for each candidate, including pairs with no seam on either mesh.
        let target: AutoMovieGeometryLoftAssembly.IMesh | undefined =
          added.length ? AutoMovieGeometryLoftAssembly.mesh(own.tree, own.mirror) : undefined;
        const met = target && readHumanSeams(target);
        const joined: string[] = met ? [
          ...compareSeams(seams, met),
          ...added.flatMap(([one, other]) => {
            const { pairs } = readHumanSideGap(indices, net.owners, net.parts.indexOf(one!), net.parts.indexOf(other!),
              (v, axis) => positions[3 * v + axis]!);
            return pairs === 0 ? [] : [`${pairs} pairs of carried faces cross between ${one} and ${other}`];
          }),
        ] : [];
        const failures: string[] = [
          ...joined,
          ...(residual.distance >= 0 && residual.distance <= 1000 * HUMAN_SKIN_ACCURACY
            ? [] : [`local residual ${residual.distance} mm at vertex ${residual.vertex}`]),
          ...(pressed.at ? [`${pressed.count} places stay folded between rows pushed past each other, one of them at ${place([...pressed.at])}`] : []),
          ...[...new Set(names)].map((on) =>
            `${on} no longer meet at ${names.filter((other) => other === on).length} of ${net.crossings.length} crossings`),
          ...locations,
          ...tellTurned(net, positions, turned),
          ...(changes ? [`changes from the cut (signed projections in mm²) ${JSON.stringify(changes)}`,
            tellCorners(indices, changes.first?.offset ?? turned[0]!, mesh, carried)] : []),
          ...(sharpest >= reference.sharpest / 2 ? [] : [`${sharpest} instead of ${reference.sharpest} degrees at ${place(at)}`]),
        ];
        if (addedWitnesses.length !== added.length)
          failures.push(`${addedWitnesses.length} witnesses for ${added.length} join candidates`);
        // An opposite edge can reach farther than either edge from this vertex.
        // Keep that evidence separate, even when the same pair has a later hit.
        if (failures.length) {
          if (turned.length) {
            const offset = changes?.first?.offset ?? turned[0]!;
            const corners = Array.from(indices.subarray(offset, offset + 3));
            failures.push(`landing at offset ${offset} (mm and mm²) ${JSON.stringify(landing.face(corners, positions, normals))}`);
          }
          if (residual.distance > 1000 * HUMAN_SKIN_ACCURACY)
            failures.push(`landing at the largest residual (mm) ${JSON.stringify(landing.read(residual.vertex, positions))}`);
          // A vertex coming within reach of the other limb does not tell
          // whether the faces touch. Check each separated mirror pair once
          // in the original cut, at first landing and after opening.
          const inspect = once((part: string) => {
            const left = net.parts.indexOf(part);
            const right = net.parts.indexOf(part + ".right");
            const check = (coordinate: (vertex: number, axis: number) => number) =>
              readHumanSideGap(indices, net.owners, left, right, coordinate);
            return {
              cut: check((v, axis) => mesh.positions[3 * v + axis]!),
              landed: check(landing.coordinate),
              opened: check((v, axis) => positions[3 * v + axis]!),
            };
          });
          const tell = (hit: AutoMovieGeometryLoftAssembly.IAddedJoin, label: string, pair?: readonly string[]): void => {
            const change: ReturnType<typeof readHumanJoinChange> = readHumanJoinChange(net, mesh, carried, hit);
            if (hit.owner !== net.owners[hit.vertex] || hit.near !== change.near ||
              (pair && (change.pair[0] !== pair[0] || change.pair[1] !== pair[1])))
              failures.push(`${label} disagrees with the saved owner, neighbourhood or pair`);
            if (hit.unchanged !== Boolean(hit.original)) failures.push(`${label} has inconsistent cut measurements`);
            const path = landing.read(hit.vertex, positions);
            // Human uses the cutting frame directly. The nearest point on a
            // triangle can be far from the vertex that triggered the search.
            const signed = (point: AutoMovieVector3Tuple) =>
              change.pair.map((part) => probe(part, point));
            const face = hit.face;
            const distances = {
              vertex: signed(change.carried.point),
              at: face && signed([...face.at]),
              corners: face && Array.from(indices.subarray(face.offset, face.offset + 3), (id) => signed(read(positions, id))),
            };
            const sourceFaces = joins.between(hit.owner, hit.other);
            if (hit.joined !== (sourceFaces !== null))
              failures.push(`${label} disagrees with the original owner pairs on the full cut`);
            const [a, b] = change.pair;
            const mirror = a === b + ".right" ? b : b === a + ".right" ? a : undefined;
            const sides = !hit.joined && mirror !== undefined ? inspect(mirror) : undefined;
            let contour: ReturnType<typeof opposite> | undefined;
            if (!hit.joined) {
              target ??= AutoMovieGeometryLoftAssembly.mesh(own.tree, own.mirror);
              contour = opposite(target, change.pair, change.carried.point);
            }
            failures.push(`${label} (mm) ${JSON.stringify({ hit, sourceFaces, change, path, distances, contour, sides })}`);
          };
          addedWitnesses.forEach((hit, i) => tell(hit, `first hit for candidate ${i}`, added[i]));
          outsideWitnesses.forEach((hit) => tell(hit, "outside the vertex radius"));
        }
        assert.deepEqual(failures, []);
      });
  }
});
