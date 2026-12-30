import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import type { ILoftMesh } from "../loft-solid/ILoftMesh";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { contourLoftComposition } from "../loft-solid/contourLoftComposition";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import { reflectLoftFrame } from "../loft-solid/reflectLoftFrame";
import { shareLoftSkin } from "../loft-solid/shareLoftSkin";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimOffset } from "./ILoftRimOffset";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import { carryLoftSkinNet } from "./carryLoftSkinNet";
import { certifyLoftChildGaps } from "./certifyLoftChildGaps";
import { findAddedLoftJoins } from "./findAddedLoftJoins";
import { leaveLoftStand } from "./leaveLoftStand";
import { liftLoftCrossing } from "./liftLoftCrossing";
import { listLoftStands } from "./listLoftStands";
import { lowerBoundLoftHold } from "./lowerBoundLoftHold";
import { prepareLoftHoldMinima } from "./prepareLoftHoldMinima";
import { placeOnStand } from "./placeOnStand";
import { prepareLoftSlide } from "./prepareLoftSlide";
import { prepareLoftSkinNet } from "./prepareLoftSkinNet";
import { rateLoftFace } from "./rateLoftFace";
import { walkOnStand } from "./walkOnStand";

/** The composition with parts that have no hierarchy, so that nothing can be searched in them from the root. */
const bare = (node: ILoftComposition): ILoftComposition => (node.type === "part"
  ? { ...node, solid: { ...node.solid, nodes: new Int32Array(), bounds: new Float64Array() } }
  : { ...node, children: node.children.map(bare) });

const { acos, cos, sin } = AutoMovieGeometryMath;
const DETAIL: number = 1;

/** A ball round a middle. */
const ball = (radius: number, [x, y, z]: AutoMovieVector3Tuple): ILoftSolid => prepareLoftSolid({
  detail: DETAIL, start: [x, y - radius, z], end: [x, y + radius, z],
  rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = radius * sin(Math.PI * i / 6);
    return [x + wide * cos(Math.PI * j / 6), y - radius * cos(Math.PI * i / 6), z + wide * sin(Math.PI * j / 6)];
  })),
});

const part = (name: string, solid: ILoftSolid, frame: ILoftComposition.IPart["frame"] = null): ILoftComposition.IPart =>
  ({ type: "part", name, solid, frame, root: 0 });

test("a surviving fine skin limits its parent gap without changing the gap inside it", () => {
  const solid = ball(1, [0, 0, 0]);
  const a = part("a", solid);
  const b = part("b", { ...solid, detail: 0.4 });
  const c = part("c", solid);
  const inner = { type: "union", radius: 0.6, children: [a, b] } as const;
  const tree = { type: "union", radius: 2, children: [inner, c] } as const;
  const bounds = new Map([[a, 0.6], [b, 0.6], [c, 0.8]]);
  assert.ok(!certifyLoftChildGaps(tree, bounds));
  assert.ok(!certifyLoftChildGaps(tree, bounds, [a, c]));
  assert.ok(certifyLoftChildGaps(tree, bounds, [b, c]));
  bounds.set(a, 0.01);
  assert.ok(!certifyLoftChildGaps(tree, bounds, [b, c]));
  bounds.delete(b);
  assert.ok(!certifyLoftChildGaps(tree, bounds, [b, c]));
});

test("a rounded child can reach a gap that every pair of leaves clears", () => {
  const solid = ball(1, [0, 0, 0]);
  const a = part("a", solid);
  const b = part("b", solid);
  const c = part("c", solid);
  const bounds = new Map([[a, 0.9], [b, 0.9], [c, 0.9]]);
  const flat = { type: "union", radius: 5, children: [a, b, c] } as const;
  const curved = { ...flat, children: [{ ...flat, children: [a, b] }, c] };
  assert.ok(certifyLoftChildGaps(flat, bounds));
  assert.ok(!certifyLoftChildGaps(curved, bounds));
  bounds.set(c, 2);
  assert.ok(certifyLoftChildGaps(curved, bounds));
});

/** Smallest angle of a triangle in degrees, and faces that lie against their normals. */
function judge({ positions, normals }: Pick<ILoftMesh, "positions" | "normals">, indices: Uint32Array) {
  let narrowest = -1;
  let greatest: number = -1;
  const offsets: number[] = [];
  const minus = (p: number[], q: number[]): number[] => p.map((v, i) => v - q[i]!);
  const inner = (p: number[], q: number[]): number => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  for (let f: number = 0; f < indices.length; f += 3) {
    const at = (from: Float64Array, i: number): number[] => [0, 1, 2].map((axis) => from[3 * indices[f + i]! + axis]!);
    const [a, b, c] = [0, 1, 2].map((i) => at(positions, i)) as [number[], number[], number[]];
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
      const [u, v] = [minus(q, p), minus(r, p)];
      const cosine = inner(u, v) / Math.sqrt(inner(u, u) * inner(v, v));
      if (cosine > greatest) narrowest = f;
      greatest = Math.max(greatest, cosine);
    }
    const [u, v] = [minus(b, a), minus(c, a)] as [number[], number[]];
    const face: number[] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    if (inner(face, [0, 1, 2].map((axis) => [0, 1, 2].reduce((sum, i) => sum + at(normals, i)[axis]!, 0))) <= 0) offsets.push(f);
  }
  return { sharpest: acos(greatest) * 180 / Math.PI, turned: offsets.length, offsets, narrowest };
}

/** Keep one set of positions fixed while changing the normals, and conversely. */
function describeTurn(
  offset: number, net: ILoftSkinNet, mesh: ILoftMesh, carried: ReturnType<typeof carryLoftSkinNet>,
): string {
  const ids: number[] = Array.from(net.indices.subarray(offset, offset + 3));
  const read = (values: Float64Array, id: number): number[] => Array.from(values.subarray(3 * id, 3 * id + 3));
  const support = (positions: Float64Array, normals: Float64Array): number[] => {
    const [a, b, c] = ids.map((id) => read(positions, id)) as [number[], number[], number[]];
    const u: number[] = b.map((v, i) => v - a[i]!);
    const v: number[] = c.map((w, i) => w - a[i]!);
    const area: number[] = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    return ids.map((id) => read(normals, id).reduce((sum, n, i) => sum + n * area[i]!, 0));
  };
  return JSON.stringify({
    offset, ids, owners: ids.map((id) => net.parts[net.owners[id]!]),
    before: ids.map((id) => read(mesh.positions, id)), after: ids.map((id) => read(carried.positions, id)),
    original: support(mesh.positions, mesh.normals), positionsOnly: support(carried.positions, mesh.normals),
    normalsOnly: support(mesh.positions, carried.normals), final: support(carried.positions, carried.normals),
  });
}

/** Farthest that a vertex lies from the joined skin. */
const miss = (tree: ILoftComposition, { positions }: Pick<ILoftMesh, "positions">): number => {
  let most: number = 0;
  for (let i: number = 0; i < positions.length; i += 3)
    most = Math.max(most, Math.abs(readLoftComposition(tree, positions[i]!, positions[i + 1]!, positions[i + 2]!)!.distance));
  return most;
};

/** Carry the net of one composition to another, and judge it against the net it came from and the mesh of the other. */
function carry(from: ILoftComposition, to: ILoftComposition, symmetric: boolean = false, observe = false) {
  const mesh: ILoftMesh = contourLoftComposition(from, symmetric);
  const net: ILoftSkinNet = prepareLoftSkinNet(mesh, from, symmetric);
  const order = mesh.indices.slice();
  const landed = { positions: new Float64Array(observe ? net.count * 3 : 0), normals: new Float64Array(observe ? net.count * 3 : 0) };
  const steps = new Map<number, () => unknown>();
  const roots = new Map<number, unknown[]>();
  const seen = new Set<ILoftSkinNet.ICrossing>();
  const stands = observe ? listLoftStands(to) : [];
  const rims = new Map<ILoftSkinNet.ICrossing, { rim: number; line: number; delta: number }>();
  if (observe) for (const [rim, { order, closed }] of net.rims.entries()) {
    for (const [line, id] of order.entries()) {
      const crossing = net.crossings[id]!;
      if (!crossing.comes) continue;
      const own = crossing.on[crossing.comes.which]!;
      const last = line > 0 ? order[line - 1] : closed ? order.at(-1) : undefined;
      const prior = last === undefined ? own : net.crossings[last]!.on.find(({ part }) => part === own.part)!;
      const delta = own.turn - prior.turn;
      rims.set(crossing, { rim, line, delta: delta - Math.round(delta) });
    }
  }
  let slides: ReturnType<typeof prepareLoftSlide>[] | undefined;
  const trials = new Map<number, unknown[]>();
  const offsets = new Map<number, ILoftRimOffset[]>();
  const measured = new Set<ILoftPlace>();
  const work = { meetings: 0, placements: 0, projections: 0, infeasible: 0, directions: 0, slopes: 0, offsets: 0 };
  const carried = carryLoftSkinNet(net, bare(to), observe ? {
    transverse(place) {
      ++work.slopes;
      measured.add(place);
    },
    offset(id, reading) {
      ++work.offsets;
      const list = offsets.get(id) ?? [];
      list.push(reading);
      offsets.set(id, list);
    },
    land(id, foot, normal, along, round, height, start, point, direction) {
      landed.positions.set(point, 3 * id);
      landed.normals.set(direction, 3 * id);
      // Only a failure needs the two independent slides. Keep their
      // addresses on the same resized skin, before adding any height.
      steps.set(id, () => {
        slides ??= stands.map(prepareLoftSlide);
        const slide = slides[net.owners[id]!]!;
        const i = 4 * net.starts[id]!;
        const station = net.places[i]!;
        const turn = net.places[i + 1]!;
        const share = round / slide.girth(station);
        return {
          foot, normal, along, round, height, start, point, direction,
          alongOnly: slide.slide(station, turn, along, 0).at,
          roundOnly: slide.slide(station, turn, 0, share).at,
          both: slide.slide(station, turn, along, share).at,
        };
      });
    },
    meeting(crossing, seed, found) {
      seen.add(crossing);
      if (seed) ++work.meetings;
      else ++work.placements;
      // One vertex may receive incompatible requests from several meetings.
      // The line carries a foot with distance zero, so read both skins again at the meeting itself.
      const owners = crossing.on.map(({ part }) => stands[part]!);
      const actual = found && owners.map((stand, i) => walkOnStand(stand, found.places[i]!.cell, ...found.at));
      const lift = actual && liftLoftCrossing(owners, actual, () => true, crossing.holds);
      const entry = {
        seed, root: found?.at, arc: rims.get(crossing), on: crossing.on, holds: crossing.holds, lift: crossing.lift,
        vertices: crossing.vertices, distance: actual?.map((p) => p.distance), target: lift,
      };
      for (const id of crossing.vertices) {
        const list = roots.get(id) ?? [];
        list.push(entry);
        roots.set(id, list);
      }
    },
    open(round, id, trial, way, share, worst, now, landing) {
      if (way) ++work.projections;
      else ++work.infeasible;
      if (trial === 0) ++work.directions;
      const list = trials.get(id) ?? [];
      if (list.length < 3) list.push({ round, trial, way, share, worst, now, point: landing?.point, normal: landing?.normal });
      trials.set(id, list);
    },
  } : undefined);
  assert.deepEqual(net.indices, order);
  const reference = judge(mesh, mesh.indices);
  const now = judge(carried, net.indices);
  const left: number = miss(to, carried);
  const allowed: number = miss(to, contourLoftComposition(to, symmetric));
  const details = (): string => {
    if (!observe) return "";
    const initial = judge(landed, net.indices);
    const faces = [...new Set([now.narrowest, ...now.offsets])].filter((f) => f >= 0);
    return JSON.stringify({
      work, residual: carried.residual, beforeOpening: initial, narrowest: now.narrowest,
      faces: faces.map((f) => ({
        offset: f, beforeOpening: rateLoftFace(net.indices, landed.positions, landed.normals, f),
        afterOpening: rateLoftFace(net.indices, carried.positions, carried.normals, f),
      })),
      vertices: [...new Set(faces.flatMap((f) => Array.from(net.indices.subarray(f, f + 3))))].map((id) => ({
        id, owner: net.parts[net.owners[id]!], phase: Array.from(net.places.subarray(4 * net.starts[id]!, 4 * net.starts[id]! + 2)),
        root: roots.get(id), offsets: offsets.get(id), landing: steps.get(id)?.(), trials: trials.get(id),
      })),
    });
  };
  if (observe) {
    assert.equal(steps.size, net.count);
    for (const crossing of net.crossings) if (crossing.meets) assert.ok(seen.has(crossing));
    // In a two-part transfer each rim is placed once. An unplaced
    // crossing has eight settling passes and at most one final pass.
    assert.ok(work.placements <= seen.size);
    assert.ok(work.meetings <= 9 * (seen.size - work.placements));
    assert.equal(work.projections, 3 * work.directions);
    assert.ok(work.projections <= 8 * 3 * net.count);
    assert.equal(measured.size, work.slopes);
    assert.ok(work.slopes <= 2 * work.offsets);
    const readings: ILoftRimOffset[] = [...offsets.values()].flat();
    const reversed: ILoftRimOffset[] = readings.filter(({ before }) => before < 0);
    const risk: ILoftRimOffset[] = reversed.filter(({ chordArea, localArea }) =>
      chordArea <= 0 || localArea !== null && localArea <= 0);
    if (reversed.length) console.log("Rim chart orientation", JSON.stringify({
      work, reversed: reversed.length, risk: risk.length, first: risk[0],
    }));
    for (const list of offsets.values()) for (const { before, after, across: [a, b] } of list) {
      if (a * a + b * b >= 0.02 * 0.02) assert.ok(Math.abs(after - Math.abs(before)) < 1e-9);
      else assert.ok(after >= before - 1e-9);
    }
  }
  assert.deepEqual(carried.lost, []);
  assert.equal(reference.turned, 0, "the contour turns faces over that the net then keeps");
  assert.equal(now.turned, 0, now.turned === 0 ? undefined : [
    `${now.turned} turned, angle ${now.sharpest} vs ${reference.sharpest / 2}, miss ${left} vs ${Math.max(allowed, 0.02 * DETAIL)}`,
    ...now.offsets.map((offset) => describeTurn(offset, net, mesh, carried)), details(),
  ].join("\n"));
  assert.ok(now.sharpest >= reference.sharpest / 2, now.sharpest >= reference.sharpest / 2 ? undefined :
    `${now.sharpest} instead of ${reference.sharpest} degrees at offset ${now.narrowest} ${details()}`);
  assert.ok(left <= Math.max(allowed, 0.02 * DETAIL), `${left} instead of ${allowed}`);
  return { mesh, net, carried, offsets };
}

const union = (radius: number, ...children: ILoftComposition[]): ILoftComposition => ({ type: "union", radius, children });

test("a net carried to its own composition gives its own vertices", () => {
  const tree: ILoftComposition = union(1, part("large", ball(8, [0, 0, 0])), part("small", ball(5, [8, 0, 0])));
  const { mesh, carried } = carry(tree, tree);
  const farthest: number = mesh.positions.reduce((most, v, i) => Math.max(most, Math.abs(v - carried.positions[i]!)), 0);
  assert.ok(farthest < 0.1 * DETAIL, `${farthest}`);
});

/** A ball, and a round tube that runs along the x axis from within it, beside the axis by a height. */
const speared = (radius: number, height: number): ILoftComposition => union(1, part("ball", ball(10, [0, 0, 0])), part("tube", prepareLoftSolid({
  detail: DETAIL, start: [4 - radius, height, 0], end: [24, height, 0],
  rows: Array.from({ length: 11 }, (_, i) => Array.from({ length: 12 }, (__, j): AutoMovieVector3Tuple =>
    [4 + 1.6 * i, height + radius * cos(Math.PI * j / 6), radius * sin(Math.PI * j / 6)])),
})));

test("a target losing one open arc releases its pair in either order and keeps the other rims", () => {
  // The upper tube still exits the ball on its lower side after being raised.
  // The two balls below it supply a separate open arc and a closed loop.
  const tree = (height: number) => union(
    1, speared(3, height), part("lower", ball(5, [0, -10, 0])), part("last", ball(4, [0, -17, 0])),
  );
  const source = tree(0);
  const net = prepareLoftSkinNet(contourLoftComposition(source), source);
  const rim = (a: number, b: number): ILoftSkinNet.IRim => {
    const found = net.rims.find(({ order }) => {
      const { on } = net.crossings[order[0]!]!;
      return on.some(({ part }) => part === a) && on.some(({ part }) => part === b);
    });
    assert.ok(found?.closed);
    return found;
  };
  const arc = (loop: ILoftSkinNet.IRim, first: number, end: number): ILoftSkinNet.IRim => {
    const base = loop.ways[first]!;
    return {
      closed: false, facing: loop.facing,
      order: loop.order.slice(first, end),
      ways: loop.ways.slice(first, end).map((way) => way - base),
      samples: loop.samples.filter(({ way }) => way >= base && way <= loop.ways[end - 1]!)
        .map((sample) => ({ ...sample, way: sample.way - base })),
    };
  };
  const tube = rim(0, 1), lower = rim(0, 2), closed = rim(2, 3);
  const split = Math.floor(tube.order.length / 4);
  const one = arc(tube, 0, split), two = arc(tube, split, tube.order.length);
  const other = arc(lower, 0, lower.order.length);
  const run = (target: ILoftComposition, rims: ILoftSkinNet.IRim[], pinned: ILoftSkinNet.IRim[]) => {
    const fixed = new Set<ILoftSkinNet.ICrossing>();
    const carried = carryLoftSkinNet({ ...net, rims }, target, {
      meeting: (crossing, seed) => { if (seed === null) fixed.add(crossing); },
    });
    const expected = new Set(pinned.flatMap(({ order }) => order.map((i) => net.crossings[i]!)));
    assert.equal(fixed.size, expected.size);
    for (const crossing of expected) assert.ok(fixed.has(crossing));
    return carried;
  };
  const all = [one, two, closed, other];
  run(source, all, all);
  const target = bare(tree(10));
  const alone = [one, closed, other];
  run(target, alone, alone);
  const kept = [closed, other];
  const spread = run(target, kept, kept);
  assert.deepEqual(run(target, all, kept), spread);
  assert.deepEqual(run(target, [two, closed, other, one], kept), spread);
});

test("a crossing moves by half a radius on a thicker tube", () => {
  carry(speared(3, 0), speared(4.2, 1.5));
});

/** A round rod between two places that lie apart mostly along x or y, with a dome at each end. */
function rod(name: string, radius: number, from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): ILoftComposition.IPart {
  const way: number[] = to.map((v, a) => v - from[a]!);
  const upright: boolean = Math.abs(way[1]!) > Math.abs(way[0]!);
  const dome: number = radius / Math.abs(way[upright ? 1 : 0]!);
  const at = (share: number): AutoMovieVector3Tuple => [from[0] + share * way[0]!, from[1] + share * way[1]!, from[2] + share * way[2]!];
  return part(name, prepareLoftSolid({
    detail: DETAIL, start: at(-dome), end: at(1 + dome),
    rows: Array.from({ length: 11 }, (_, i) => Array.from({ length: 24 }, (__, j): AutoMovieVector3Tuple => {
      const [x, y, z]: AutoMovieVector3Tuple = at(i / 10);
      const [across, ahead]: [number, number] = [radius * cos(Math.PI * j / 12), radius * sin(Math.PI * j / 12)];
      return upright ? [x + across, y, z + ahead] : [x, y + across, z + ahead];
    })),
  }));
}

test("a line just inside a facing skin still travels to the raised rim on both skins", () => {
  const other = listLoftStands(rod("trunk", 8, [0, -20, 0], [0, 20, 0]))[0]!;
  const cell = placeOnStand(other, 5, 0).cell;
  const near = 0.01 * DETAIL;
  // In the axial plane the line x = 8 + gap + 3y/4 has unit normal
  // (-4/5, 3/5). The first correction at either threshold is near / 4.
  const threshold = (1 + 4 / 5) * near / 4;
  for (const gap of [-0.008, -threshold, -threshold / 2, 0, threshold / 2, threshold, 0.008])
    for (const mode of ["facing", "side", "unheld", "cut"] as const) {
      const turn = mode === "side" ? 0 : 0.5;
      const middle = 8 + gap + (turn === 0 ? -2.5 : 2.5);
      const own = listLoftStands(rod("limb", 2.5, [middle - 7.5, -10, 0], [middle + 7.5, 10, 0]))[0]!;
      const side = mode === "cut" ? -1 : 1;
      const hit = leaveLoftStand({
        own, other, cell, near, slide: prepareLoftSlide(own),
        from: { along: 5, turn, length: 0, share: 0 },
        coming: { ahead: side, side }, holds: [mode === "unheld" ? 0 : 1, 1],
      });
      assert.ok(hit, `${mode} at gap ${gap}`);
      const lift = mode === "facing" ? LOFT_ROOM * DETAIL * (16 / 25) * (1 - Math.sqrt(0.1)) : 0;
      for (const [i, stand] of [own, other].entries()) {
        const { distance } = walkOnStand(stand, hit.places[i]!.cell, ...hit.at);
        assert.ok(Math.abs(distance - lift) <= near, `${mode} at gap ${gap}, skin ${i}: ${distance} vs ${lift}`);
      }
    }
});

test("the lift inside a rod does not skip a short exit where the line turns sideways", () => {
  const other = listLoftStands(rod("trunk", 8, [0, -20, 0], [0, 20, 0]))[0]!;
  const own = listLoftStands(rod("limb", 2.5, [10.3, -10, 0], [10.3, 10, 0]))[0]!;
  const foot = placeOnStand(own, 5, 0.5);
  const visits: number[] = [];
  // A unit-speed profile in the axial plane. At the start the opposed
  // normals give a lift of 0.545. The line is back inside at 0.745,
  // but outside at the half-cell step and clear of the lift there.
  const first = Math.sqrt(0.19);
  const last = Math.sqrt(1 - 0.65 * 0.65);
  const x = (s: number): number => 7.8 + first * Math.min(s, 0.45)
    + Math.min(0.09, Math.max(0, s - 0.45)) - 0.65 * Math.max(0, s - 0.54);
  const lift = LOFT_ROOM * 0.81 * (1 - Math.sqrt(0.05));
  assert.ok(x(0.2 + lift) < 7.98 && x(0.5) > 8.02);
  const hit = leaveLoftStand({
    own, other, cell: placeOnStand(other, 5, 0).cell, near: 0.01,
    from: { along: 5, turn: 0.5, length: 0, share: 0 }, coming: { ahead: 1, side: 1 },
    slide: {
      ...prepareLoftSlide(own),
      range: () => [0, 0.8],
      slide: (_, __, s) => {
        visits.push(s);
        const y = 0.9 * Math.min(s, 0.45) - last * Math.max(0, s - 0.54);
        return {
          ...foot, at: [x(s), y, 0],
          normal: s < 0.45 ? [-0.9, first, 0] : s < 0.54 ? [0, 1, 0] : [last, -0.65, 0],
        };
      },
    },
  });
  assert.ok(hit);
  assert.deepEqual(visits.slice(0, 2), [0, 0.5]);
  assert.ok(hit.length >= 0.45 && hit.length < 0.54);
  assert.ok(Math.abs(hit.at[0] - 8) <= 0.01);
});

test("a rod that comes out of a flat skin at two degrees turns no face over where it is raised by a tenth of a cell", () => {
  // Its crest stands 0.035 higher with each step along it, so the place where it comes out moves by almost three cells.
  const tree = (raised: number): ILoftComposition => union(1,
    rod("trunk", 15, [-14, 0, 0], [14, 0, 0]), rod("vein", 3, [-10, 11.65 + raised, 0], [10, 12.35 + raised, 0]));
  carry(tree(0), tree(0.1));
});

test("the pit under a limb that hangs beside a trunk moves down along both where the trunk is thicker", () => {
  // They part at 20 degrees, so the pit goes 2.7 times as far down as the trunk grows.
  const tree = (radius: number): ILoftComposition => union(1,
    rod("trunk", radius, [0, -26, 0], [0, 10, 0]), rod("limb", 2.5, [2, 8, 0], [14, -24, 0]));
  carry(tree(5), tree(8));
});

/** A round limb that comes out of a trunk across it, bends down with a radius of 5 and hangs beside it, some degrees from it. */
const bent = (apart: number, long: number): ILoftComposition.IPart => {
  const turn: number = (90 - apart) * Math.PI / 180;
  const middles = [
    ...[1, 2.5].map((x): [number, number, number] => [x, 8, 0]),
    ...[0, 1, 2, 3, 4].map((i): [number, number, number] => [4 + 5 * sin(turn * i / 4), 3 + 5 * cos(turn * i / 4), turn * i / 4]),
    // So long that the pit leaves more than half of it below.
    ...Array.from({ length: long / 6 }, (_, i): [number, number, number] =>
      [4 + 5 * sin(turn) + 6 * (i + 1) * cos(turn), 3 + 5 * cos(turn) - 6 * (i + 1) * sin(turn), turn]),
  ];
  const [x, y] = middles.at(-1)!;
  return part("limb", prepareLoftSolid({
    detail: DETAIL, start: [-1.5, 8, 0], end: [x + 2.5 * cos(turn), y - 2.5 * sin(turn), 0],
    rows: middles.map(([mx, my, down]) => Array.from({ length: 24 }, (_, j): AutoMovieVector3Tuple => {
      const across: number = 2.5 * cos(Math.PI * j / 12);
      return [mx + across * sin(down), my + across * cos(down), 2.5 * sin(Math.PI * j / 12)];
    })),
  }));
};

for (const [name, from, to] of [
  ["bent pit", union(1, rod("trunk", 5, [0, -60, 0], [0, 14, 0]), bent(8, 54)),
    union(1, rod("trunk", 8, [0, -60, 0], [0, 14, 0]), bent(8, 54))],
  ["narrow web", union(1, rod("upper", 4, [-8, 4.65, 0], [10, 4.65, 0]), rod("lower", 4, [-8, -4.65, 0], [10, -4.65, 0])),
    union(1, rod("upper", 4, [-8, 4.2, 0], [10, 4.2, 0]), rod("lower", 4, [-8, -4.2, 0], [10, -4.2, 0]))],
  ["overlapping lobes", union(1, part("one", ball(8, [-7, 0, 0])), part("two", ball(8, [7, 0, 0]))),
    union(1, part("one", ball(8, [-5, 0, 0])), part("two", ball(8, [5, 0, 0])))],
] as const)
  test(`landing reaches the joined skin in a ${name}`, () => {
    const net = prepareLoftSkinNet(contourLoftComposition(from), from);
    const readings = new Map<number, number[]>();
    const carried = carryLoftSkinNet(net, bare(to), {
      projection(id, _, distance) {
        const steps = readings.get(id) ?? [];
        steps.push(distance);
        readings.set(id, steps);
      },
    });
    assert.equal(readings.size, net.count);
    for (const [id, steps] of readings) {
      assert.ok(steps.length <= 12, JSON.stringify({ id, steps }));
      assert.ok(Math.abs(steps.at(-1)!) < 0.01 * DETAIL, JSON.stringify({ id, steps }));
    }
    assert.ok(carried.residual.distance < 0.01 * DETAIL, JSON.stringify(carried.residual));
  });

test("a bent limb stretches the outer chart relative to the inner one", () => {
  const slide = prepareLoftSlide(listLoftStands(bent(15, 30))[0]!);
  const speed = (turn: number) => {
    const [axis] = slide.differential(slide.slide(4, turn, 0, 0));
    return Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2]);
  };
  // A radius of five with the two sides at 7.5 and 2.5.
  assert.ok(speed(0) > 2 * speed(0.5));
});

test("a bent limb is followed round its bend where the trunk that it comes out of is thicker", () => {
  const tree = (radius: number): ILoftComposition => union(1, rod("trunk", radius, [0, -36, 0], [0, 14, 0]), bent(15, 30));
  const { offsets } = carry(tree(5), tree(8), false, true);
  assert.ok(offsets.size > 0);
  let totalOffsets: number = 0;
  for (const list of offsets.values()) totalOffsets += list.length;
  // NM26 positive control: pre-fix evaluated turnLoftRim on every queued crossing (886);
  // post-fix defers turnLoftRim until the single closest crossing wins each BFS ring vertex (274).
  assert.ok(totalOffsets <= 320, `expected <= 320 deferred turnLoftRim calls, got ${totalOffsets} across ${offsets.size} vertices`);
});

test("a bent limb that almost lies on its trunk is followed along most of it", () => {
  const tree = (radius: number): ILoftComposition => union(1, rod("trunk", radius, [0, -60, 0], [0, 14, 0]), bent(8, 54));
  carry(tree(5), tree(8), false, true);
});

// From 15/30 on the short trunk to 8/54 on the long one, change
// the trunk alone, then the length alone, then only the angle.
for (const length of [30, 54])
  test(`a limb at fifteen degrees of length ${length} follows the long trunk`, () => {
    const tree = (radius: number): ILoftComposition =>
      union(1, rod("trunk", radius, [0, -60, 0], [0, 14, 0]), bent(15, length));
    carry(tree(5), tree(8), false, true);
  });

test("the web between two rods that stand closer than the cells follows them to another gap", () => {
  const tree = (gap: number): ILoftComposition => union(1, rod("root", 5, [-8, -14, 0], [-8, 14, 0]),
    rod("upper", 4, [-8, 4 + gap / 2, 0], [10, 4 + gap / 2, 0]), rod("lower", 4, [-8, -4 - gap / 2, 0], [10, -4 - gap / 2, 0]));
  carry(tree(1.2), tree(1.5));
});

/** Half of a trunk with a round floor, out of which two limbs hang side by side. */
const forked = (wide: number, thick: number, aside: number, lean: number, ahead: number): ILoftComposition => {
  const limb = rod("left", thick, [aside, 6, ahead], [aside + lean, -34, ahead]).solid;
  return union(1, rod("trunk", wide, [0, 2, 0], [0, 30, 0]), part("left", limb), part("right", limb, reflectLoftFrame(null)));
};

// The strip of the trunk between them is three cells wide and holds its lower tip. Vertices beside a tip have nowhere to
// go along the trunk, so both rims pull the rows between them past each other where the limbs move ahead.
for (const [name, to] of [
  ["ahead", forked(12, 4.5, 6, 2, 3)],
  ["back on a wider trunk", forked(14, 5.5, 7, 2, -4)],
  ["back and thicker", forked(14, 6, 7, 1, -4)],
  ["twice as far ahead", forked(12, 4.5, 6, 2, 6)],
] as const)
  test(`the strip between two limbs unfolds where they move ${name}`, () => {
    const { carried } = carry(forked(12, 4.5, 6, 2, 0), to, true);
    assert.deepEqual(carried.pressed, []);
  });

test("a tip that leans aside crowds its faces, and they are opened", () => {
  const leaning = (aside: number): ILoftComposition => part("body", prepareLoftSolid({
    detail: DETAIL, start: [aside, -9, 0], end: [0, 8, 0],
    rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = 8 * sin(Math.PI * i / 6);
      return [wide * cos(Math.PI * j / 8), -8 * cos(Math.PI * i / 6), wide * sin(Math.PI * j / 8)];
    })),
  }));
  carry(leaning(0), leaning(3.5));
});

test("crossings are told as lost where a tube no longer enters its ball", () => {
  const before: ILoftComposition = speared(3, 0);
  const net: ILoftSkinNet = prepareLoftSkinNet(contourLoftComposition(before), before);
  // Three cells apart. The joined skin fills a gap of one.
  const { lost } = carryLoftSkinNet(net, speared(3, 16));
  assert.ok(lost.length > 0);
  for (const { on } of lost) assert.deepEqual(on.map(({ part }) => net.parts[part]).sort(), ["ball", "tube"]);
});

test("three balls that meet in points keep their triangles at other sizes and places", () => {
  const tree = (radius: number, high: number, third: number): ILoftComposition => union(1,
    part("one", ball(8, [-4, 0, 0])), part("two", ball(radius, [5, 0, 0])), part("three", ball(third, [0, high, 0])));
  carry(tree(7, 7, 6), tree(8, 8.5, 7));
});

test("a crossing on a rim asks its vertices once for all passes, and a vertex that lands again keeps its places beside", () => {
  const tree = (radius: number, high: number, third: number): ILoftComposition => union(1,
    part("one", ball(8, [-4, 0, 0])), part("two", ball(radius, [5, 0, 0])), part("three", ball(third, [0, high, 0])));
  const [from, to] = [tree(7, 7, 6), tree(8, 8.5, 7)];
  const net = prepareLoftSkinNet(contourLoftComposition(from), from);
  const asked = new Map<ILoftSkinNet.ICrossing, number>();
  const [placed, landed] = [new Map<number, number>(), new Map<number, number>()];
  const add = <Key>(counts: Map<Key, number>, key: Key): void => { counts.set(key, (counts.get(key) ?? 0) + 1); };
  // A crossing on a rim is told without a place from which it was looked for.
  const fixed = new Set<ILoftSkinNet.ICrossing>();
  const told = carryLoftSkinNet(net, bare(to), {
    ask: (crossing) => add(asked, crossing),
    meeting: (crossing, start) => { if (!start) fixed.add(crossing); },
    beside: (id) => add(placed, id),
    land: (id) => add(landed, id),
    open: (_, id, trial) => { if (trial >= 0) add(landed, id); },
  });
  // Where three parts meet the crossing moves with its vertices, so every pass looks for it again.
  const free = net.crossings.filter(({ on, meets }) => meets && on.length === 3);
  assert.ok(free.length > 0 && fixed.size > 0);
  for (const crossing of free) assert.ok(asked.get(crossing)! > 2, `${asked.get(crossing)}`);
  for (const crossing of fixed) assert.equal(asked.get(crossing), 1);
  assert.ok([...landed.values()].some((times) => times > 1));
  assert.equal(placed.size, net.count);
  for (const times of placed.values()) assert.equal(times, 1);
  const { positions, normals, pressed, lost } = carryLoftSkinNet(net, bare(to));
  assert.deepEqual([told.positions, told.normals, told.pressed, told.lost], [positions, normals, pressed, lost]);
});

test("a hollow follows the body from which it is taken", () => {
  const tree = (radius: number, y: number): ILoftComposition => ({
    type: "difference", radius: 0.5, children: [part("body", ball(8, [0, 0, 0])), part("hollow", ball(radius, [7, y, 0]))],
  });
    carry(tree(4, 0), tree(5, 1.5), false, true);
});

test("half of a body is carried, and its reflection stays exact", () => {
  const tree = (radius: number, x: number): ILoftComposition => {
    const side: ILoftSolid = ball(radius, [x, 3, 0]);
    return union(1, part("body", ball(8, [0, 0, 0])), part("left", side), part("right", side, reflectLoftFrame(null)));
  };
  const { net, carried: { positions } } = carry(tree(4, 7), tree(5, 8), true);
  for (let i: number = 0; i < 3 * net.count; ++i)
    assert.equal(positions[3 * net.count + i], i % 3 === 0 ? -positions[i]! : positions[i]);
});

test("a symmetric net remembers the join on the half with no fitted crossings", () => {
  let rightReads: number = 0;
  const side = ball(5, [6, 8, 0]);
  const countedSide: ILoftSolid = {
    ...side,
    get nodes(): Int32Array { ++rightReads; return side.nodes; },
  };
  const body = part("body", ball(8, [0, 0, 0]));
  const tree = union(1, body, part("left", side), part("right", side, reflectLoftFrame(null)));
  const countedTree = union(1, body, part("left", side), part("right", countedSide, reflectLoftFrame(null)));
  const mesh = contourLoftComposition(tree, true);
  const net = prepareLoftSkinNet(mesh, tree, true);
  const edgePairsOf = (surface: ILoftMesh): Set<string> => {
    const out = new Set<string>();
    for (let i = 0; i < surface.indices.length; i += 3) {
      const owners = new Set(Array.from(surface.indices.subarray(i, i + 3), (v) => surface.owners[v]!));
      if (owners.size > 1)
        out.add([...owners].sort((a, b) => a < b ? -1 : a > b ? 1 : 0).join(","));
    }
    return out;
  };
  assert.deepEqual(edgePairsOf(mesh), new Set(["0,1", "0,2"]));
  assert.ok(net.crossings.length > 0 && net.crossings.every(({ on }) => on.every(({ part }) => part !== 2)));
  // Same-source control: unchanged assembly skips saved neighbours on left/right and body/right.
  rightReads = 0;
  const unchangedResult = findAddedLoftJoins({ ...net, source: Float64Array.of(5) }, countedTree, mesh.positions, [5]);
  assert.deepEqual(unchangedResult.added, []);
  const sameSourceReads = rightReads;
  // Changed-source control at the same separated positions: must actually inspect near faces on left/right
  // (strictly more reads than same-source), certify them separated matching fresh topology, and still remember body/right.
  rightReads = 0;
  const separated = findAddedLoftJoins({ ...net, source: Float64Array.of(5) }, countedTree, mesh.positions, [5.001]);
  assert.deepEqual(separated.added, [], JSON.stringify(separated.addedWitnesses[0]));
  assert.ok(rightReads > sameSourceReads, `expected changed-source reads (${rightReads}) > same-source (${sameSourceReads})`);
  // Moving the flanks within the gap-fill threshold creates a genuine new join in fresh contour topology
  // while body/right stays remembered from the reflected cut.
  const closerSide = ball(5, [5.4, 8, 0]);
  const closerTree = union(1, part("body", ball(8, [0, 0, 0])), part("left", closerSide), part("right", closerSide, reflectLoftFrame(null)));
  assert.ok(edgePairsOf(contourLoftComposition(closerTree, true)).has("1,2"));
  const closerCarried = carryLoftSkinNet(net, closerTree);
  const joined = findAddedLoftJoins({ ...net, source: Float64Array.of(5) }, closerTree, closerCarried.positions, [5.4]);
  assert.deepEqual(joined.added, [["left", "right"]]);
  assert.equal(joined.addedWitnesses[0]!.joined, false);
});

test("a carried vertex follows the target share and fold on its walked triangle", () => {
  const left = part("left", ball(6, [-5, 0, 0]));
  const right = part("right", ball(6, [5, 0, 0]));
  const source = union(1, left, right);
  const net = prepareLoftSkinNet(contourLoftComposition(source), source);
  const saved = net.places.slice();
  const field = (base: number, slope: number) => Float64Array.from(
    { length: left.solid.positions.length / 3 },
    (_, i) => base + slope * left.solid.positions[3 * i + 1]!,
  );
  const holds = field(0.45, 0.04), folds = field(4, 0.23);
  // Read the whole target independently. A projection onto the cut's blend
  // can report a small residual while missing this skin along the seam.
  for (const fields of [{ holds }, { folds }, { holds, folds }, {}]) {
    const target = union(1, { ...left, ...fields }, right);
    const carried = carryLoftSkinNet(net, bare(target));
    assert.deepEqual(carried.lost, []);
    assert.deepEqual(carried.pressed, []);
    assert.equal(judge(carried, net.indices).turned, 0);
    const distance = miss(target, carried);
    assert.ok(distance < DETAIL / 100, `${Object.keys(fields)} missed by ${distance}`);
    assert.deepEqual(net.places, saved);
  }
});

test("a bare target keeps a buried share at the same crossing as an explicit target", () => {
  const first = ball(6, [-5, 0, 0]);
  const holds = new Float64Array(first.positions.length / 3);
  const left = part("left", first);
  const right = part("right", ball(6, [5, 0, 0]));
  const prepared = union(0, { ...left, holds }, right);
  const mesh = contourLoftComposition(prepared);
  const net = prepareLoftSkinNet(mesh, prepared);
  const crossing = net.crossings.find((c) => c.meets);
  assert.ok(crossing);
  assert.equal(crossing.holds![crossing.on.findIndex((p) => p.part === 0)], 0);
  assert.equal(crossing.holds![crossing.on.findIndex((p) => p.part === 1)], 1);
  for (const other of [right, part("right", ball(6, [5, 0.5, 0]))]) {
    const explicit = carryLoftSkinNet(net, bare(union(0, { ...left, holds }, other)));
    const saved = carryLoftSkinNet(net, bare(union(0, left, other)));
    assert.deepEqual(saved, explicit);
    assert.deepEqual(saved.lost, []);
  }
});

test("a vertex keeps its bits while only a part far from it changes", () => {
  const tree = (radius: number): ILoftComposition => union(1,
    part("body", ball(8, [0, 0, 0])), part("top", ball(3, [0, 9, 0])), part("low", ball(radius, [0, -9, 0])));
  const before: ILoftComposition = tree(3);
  const net: ILoftSkinNet = prepareLoftSkinNet(contourLoftComposition(before), before);
  const [one, other] = [carryLoftSkinNet(net, before), carryLoftSkinNet(net, tree(3.2))];
  const top: number[] = Array.from(net.owners.keys()).filter((id) => one.positions[3 * id + 1]! > 6);
  assert.ok(top.length > 50);
  for (const id of top) for (let a: number = 0; a < 3; ++a) assert.equal(other.positions[3 * id + a], one.positions[3 * id + a]);
  assert.ok(net.owners.some((owner, id) => owner === 2 && one.positions[3 * id + 1] !== other.positions[3 * id + 1]));
});

test("the added-join search skips a repeated surface and distant tools but reads an approaching cutter", () => {
  let reads: number = 0;
  function counted(source: ILoftSolid): ILoftSolid {
    return {
      ...source,
      get nodes(): Int32Array { ++reads; return source.nodes; },
    };
  }
  const outer: ILoftComposition.IPart = part("outer", counted(ball(5, [0, 0, 0])));
  const repeated: ILoftComposition = union(0, outer, outer);
  const surface: ILoftMesh = contourLoftComposition(repeated);
  const same: ILoftSkinNet = prepareLoftSkinNet(surface, repeated);
  assert.ok(reads > 0);
  reads = 0;
  assert.deepEqual(findAddedLoftJoins(same, repeated, surface.positions).added, []);
  assert.equal(reads, 0);

  const cut = (x: number): ILoftComposition => ({
    type: "difference", radius: 0,
    children: [outer, part("tool", counted(ball(3, [x, 0, 0])))],
  });
  const before: ILoftComposition = cut(25);
  const skin: ILoftMesh = contourLoftComposition(before);
  const net: ILoftSkinNet = prepareLoftSkinNet(skin, before);
  assert.ok(net.count > 0);
  assert.equal(net.crossings.length, 0);
  reads = 0;
  assert.deepEqual(findAddedLoftJoins(net, before, skin.positions).added, []);
  assert.equal(reads, 0);
  assert.deepEqual(findAddedLoftJoins(net, cut(5), skin.positions).added, [["outer", "tool"]]);
  assert.ok(reads > 0);
  // Moving a patch to the cutter reaches outside the saved neighbourhood
  // even when every number defining both solids is unchanged.
  const moved: Float64Array = skin.positions.slice();
  moved.set([28, 0, 0], 0);
  const source: Float64Array = Float64Array.of(25);
  const { added, addedWitnesses } = findAddedLoftJoins({ ...net, source }, before, moved, source.slice());
  assert.deepEqual(added, [["outer", "tool"]]);
  assert.equal(addedWitnesses.length, 1);
  const first = addedWitnesses[0]!;
  assert.deepEqual([first.vertex, first.owner, first.other], [0, 0, 1]);
  assert.deepEqual([first.unchanged, first.near, first.joined], [true, false, false]);
  assert.equal(first.originalReach, 4 * DETAIL + first.rise);
  assert.ok(first.distance < first.reach);
});

test("a tool within the length of an edge is no join until a face comes to it", () => {
  const tool = part("tool", ball(3, [0, 25, 0]));
  const tree: ILoftComposition = {
    type: "difference", radius: 0, children: [part("outer", ball(5, [0, 0, 0])), tool],
  };
  const mesh = contourLoftComposition(tree);
  const net = prepareLoftSkinNet(mesh, tree);
  const offset = net.graph.incident[0]!;
  const ends = Array.from(net.indices.subarray(offset, offset + 3)).filter((i) => i !== 0);
  assert.equal(ends.length, 2);
  // The tip is 22 units above vertex zero. The opposite edge spans 20.5
  // across it but neither end is even 11 units from this vertex.
  const positions = mesh.positions.map((v) => v / 1000);
  positions.set([0, 0, 0], 0);
  positions.set([-10.25, 0, 1], 3 * ends[0]!);
  positions.set([10.25, 0, 1], 3 * ends[1]!);
  const apart = findAddedLoftJoins(net, tree, positions);
  assert.deepEqual(apart.added, []);
  assert.deepEqual(apart.addedWitnesses, []);
  assert.equal(apart.outsideWitnesses.length, 1);
  const first = apart.outsideWitnesses[0]!;
  assert.equal(first.vertex, 0);
  assert.equal(first.distance, 22);
  assert.equal(first.span, 20.5);
  assert.equal(first.radius, Math.sqrt(10.25 * 10.25 + 1));
  assert.ok(first.distance < first.span + first.gap + first.rise);
  assert.ok(first.distance > first.reach);
  // Each end now stands 18.6 units from the tool, within the 20.5 units of its edge, but no face comes closer than 16.
  for (const id of ends) positions[3 * id + 1] = 6;
  const source = Float64Array.of(25);
  const below = findAddedLoftJoins({ ...net, source }, tree, positions, source.slice(), mesh.positions);
  assert.deepEqual(below.added, []);
  assert.deepEqual(below.addedWitnesses, []);
  assert.equal(below.outsideWitnesses.length, 1);
  // At last the middle of the edge between them comes to 1.1 units from it, while all corners stay eight away.
  for (const id of ends) positions[3 * id + 1] = 21;
  const closer = findAddedLoftJoins({ ...net, source }, tree, positions, source.slice(), mesh.positions);
  for (const hit of [...closer.addedWitnesses, ...closer.outsideWitnesses]) {
    assert.ok(hit.original);
    assert.ok(hit.original.distance > hit.original.reach);
    assert.ok(hit.original.radius < hit.radius);
    assert.equal(hit.original.reach, hit.original.radius + (hit.width + hit.gap) + hit.rise);
  }
  assert.deepEqual(closer.added, [["outer", "tool"]]);
  assert.equal(closer.addedWitnesses.length, 1);
  const { face, width, gap, rise } = closer.addedWitnesses[0]!;
  assert.ok(face && face.distance < width + gap + rise);
  assert.ok(ends.some((id) => net.indices.subarray(face.offset, face.offset + 3).includes(id)));
  assert.ok(Math.abs(face.at[0]) < 5 && face.at[1] > 18, `${face.at}`);
});

test("two balls that keep three cells between them are no new join, and those that come within a cell are", () => {
  const tree = (radius: number, apart: number): ILoftComposition =>
    union(1, part("one", ball(radius, [0, 0, 0])), part("other", ball(radius, [10 + apart, 0, 0])));
  const before = tree(5, 3);
  const mesh = contourLoftComposition(before);
  const net = prepareLoftSkinNet(mesh, before);
  assert.equal(net.crossings.length, 0);
  // A thousandth more changes the sketches, so the saved neighbourhood proves nothing.
  const [same, near] = [tree(5.005, 3), tree(5.005, 0.5)];
  assert.deepEqual(findAddedLoftJoins(net, same, carryLoftSkinNet(net, same).positions).added, []);
  assert.deepEqual(findAddedLoftJoins(net, near, carryLoftSkinNet(net, near).positions).added, [["one", "other"]]);
});

test("a patch can leave its saved neighbourhood on an unchanged pair that already crossed", () => {
  const tool = part("tool", ball(3, [0, 5, 0]));
  const tree: ILoftComposition = {
    type: "difference", radius: 0, children: [part("outer", ball(5, [0, 0, 0])), tool],
  };
  const mesh = contourLoftComposition(tree);
  const net = prepareLoftSkinNet(mesh, tree);
  assert.ok(net.crossings.length > 0);
  const source = Float64Array.of(5);
  const positions = mesh.positions.slice();
  const vertex = net.owners.findIndex((owner, i) => owner === 0 && net.starts[i + 1]! - net.starts[i]! === 1);
  assert.ok(vertex >= 0);
  positions.set([0, 2, 0], 3 * vertex);
  const moved = findAddedLoftJoins({ ...net, source }, tree, positions, source.slice(), mesh.positions);
  assert.deepEqual(moved.added, [["outer", "tool"]]);
  assert.equal(moved.addedWitnesses.length, 1);
  const hit = moved.addedWitnesses[0]!;
  assert.deepEqual([hit.unchanged, hit.near, hit.joined], [true, false, true]);
  assert.deepEqual([hit.vertex, hit.owner, hit.other], [vertex, 0, 1]);
  assert.equal(hit.distance, 0);
  assert.equal(hit.originalReach, 4 * DETAIL + tool.solid.rise);
  assert.ok(hit.original && hit.original.distance >= hit.originalReach);
  assert.ok(hit.original.triangle >= 0 && hit.original.triangle < tool.solid.triangles.length / 3);
  assert.ok(hit.triangle >= 0 && hit.triangle < tool.solid.triangles.length / 3);
});

test("findAddedLoftJoins certifies previously close separated assemblies and keeps genuine, screened, 3-part and uncertain controls", () => {
  const fineBall = (radius: number, center: AutoMovieVector3Tuple, detail: number): ILoftSolid => prepareLoftSolid({
    detail, start: [center[0], center[1] - radius, center[2]], end: [center[0], center[1] + radius, center[2]],
    rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = radius * sin(Math.PI * i / 6);
      return [center[0] + wide * cos(Math.PI * j / 6), center[1] - radius * cos(Math.PI * i / 6), center[2] + wide * sin(Math.PI * j / 6)];
    })),
  });
  let reads: number = 0;
  const counted = (solid: ILoftSolid): ILoftSolid => ({
    ...solid,
    get nodes(): Int32Array { ++reads; return solid.nodes; },
  });

  // 1. Previously near uncrossed pair separated beyond max(width, pairGap) but inside width + gap
  // (parallels leg/leg.right at 8.51 mm vs width=4.88, gap=5.16).
  const widePair = (apart: number, radius: number = 10, count: boolean = false): ILoftComposition => {
    const a = fineBall(radius, [0, 0, 0], 3);
    const b = fineBall(radius, [2 * radius + apart, 0, 0], 3);
    return union(4.88, part("left", count ? counted(a) : a), part("right", count ? counted(b) : b));
  };
  const legBefore = widePair(8.5);
  const legMesh = contourLoftComposition(legBefore);
  const legNet = prepareLoftSkinNet(legMesh, legBefore);
  assert.equal(legNet.crossings.length, 0);
  // Confirm faces lie strictly inside old width + gap (4.88 + 5.196 = 10.076) while > max(width, gap).
  const legTarget = widePair(8.5, 10.01, true);
  const legCarried = carryLoftSkinNet(legNet, legTarget);
  reads = 0;
  const legResult = findAddedLoftJoins(legNet, legTarget, legCarried.positions);
  assert.deepEqual(legResult.added, []);
  // Minimum work: bounded reads on the near faces only, far below re-contouring.
  assert.ok(reads > 0 && reads < legNet.count * 20, `unexpected read count ${reads}`);
  // Positive control: bringing the same pair inside gap fill triggers a genuine added join.
  const legClose = widePair(4.0, 10.01);
  const legCloseCarried = carryLoftSkinNet(legNet, legClose);
  assert.deepEqual(findAddedLoftJoins(legNet, legClose, legCloseCarried.positions).added, [["left", "right"]]);

  // 2. Previously near uncrossed union within (width/3, width) stays separated;
  // genuine smooth-union bridge (> pairGap, zero bare overlap) reports added join and matches fresh contour topology.
  const hasCrossing = (surface: ILoftMesh): boolean => {
    for (let f = 0; f < surface.indices.length; f += 3) {
      const a = surface.owners[surface.indices[f]!]!;
      const b = surface.owners[surface.indices[f + 1]!]!;
      const c = surface.owners[surface.indices[f + 2]!]!;
      if (a !== b || b !== c) return true;
    }
    return false;
  };
  const bridgePair = (apart: number, r: number = 1.5): ILoftComposition =>
    union(12, part("ring", fineBall(r, [0, 0, 0], 0.35)), part("pinky", fineBall(r, [2 * r + apart, 0, 0], 0.35)));
  const fingerBefore = bridgePair(4.8);
  const fingerMesh = contourLoftComposition(fingerBefore);
  const fingerNet = prepareLoftSkinNet(fingerMesh, fingerBefore);
  assert.equal(fingerNet.crossings.length, 0);
  // At apart = 4.6 (> width/3 = 4.0, < width = 12): independently separated in fresh contour and certified separated.
  const fingerStillApart = bridgePair(4.6, 1.51);
  assert.equal(hasCrossing(contourLoftComposition(fingerStillApart)), false);
  assert.deepEqual(
    findAddedLoftJoins(fingerNet, fingerStillApart, carryLoftSkinNet(fingerNet, fingerStillApart).positions).added,
    [],
  );
  // True smooth-union bridge control: at apart = 0.85 (> pairGap = 0.606, zero bare overlap),
  // fresh contour independently builds a real smooth-union bridge with crossing edges, and findAddedLoftJoins reports it.
  const fingerTrueBridge = bridgePair(0.85, 1.51);
  assert.equal(hasCrossing(contourLoftComposition(fingerTrueBridge)), true);
  assert.deepEqual(
    findAddedLoftJoins(fingerNet, fingerTrueBridge, carryLoftSkinNet(fingerNet, fingerTrueBridge).positions).added,
    [["ring", "pinky"]],
  );

  // 3. Adversarial 3-part union bridge: ring/pinky stay at 2.4 > width/3 (2.0), but a third sibling C
  // sits right beside the midpoint so the 3-way fillet pulls d_tree <= 0 on the bisector.
  const threePart = (apart: number, cY: number, r: number = 4): ILoftComposition => union(
    6,
    part("palm", fineBall(r, [r + apart / 2, cY, 0], 0.5)),
    part("ring", fineBall(r, [0, 0, 0], 0.5)),
    part("pinky", fineBall(r, [2 * r + apart, 0, 0], 0.5)),
  );
  const threeBefore = threePart(2.6, 8.5);
  const threeNet = prepareLoftSkinNet(contourLoftComposition(threeBefore), threeBefore);
  const threeBridge = threePart(2.4, 5.2, 4.01);
  const threeResult = findAddedLoftJoins(threeNet, threeBridge, carryLoftSkinNet(threeNet, threeBridge).positions);
  assert.ok(threeResult.added.some(([a, b]) => (a === "pinky" && b === "ring") || (a === "ring" && b === "pinky")));

  // 4. Ancestor screening (parallels foot vs littletoeNail screened by littletoe inside digit union).
  const screenedTree = (nailAt: AutoMovieVector3Tuple, baseR: number = 5): ILoftComposition => union(
    8,
    part("foot", fineBall(baseR, [0, 0, 0], 1)),
    union(
      1.2,
      part("toe", fineBall(3, [6.5, 0, 0], 0.5)),
      part("nail", fineBall(1.5, nailAt, 0.5)),
    ),
  );
  const screenedBefore = screenedTree([11, 0, 0]);
  const screenedMesh = contourLoftComposition(screenedBefore);
  const screenedNet = prepareLoftSkinNet(screenedMesh, screenedBefore);
  const screenedChanged = screenedTree([11, 0, 0], 5.01);
  // Nail is 4.5 mm from foot (< outer width 8), yet screened inside union(1.2, toe, nail).
  assert.deepEqual(
    findAddedLoftJoins(screenedNet, screenedChanged, carryLoftSkinNet(screenedNet, screenedChanged).positions).added,
    [],
  );
  // Positive control: when nail protrudes out of toe and meets foot, fresh contour joins foot/nail and findAddedLoftJoins reports it.
  const nailExposed = screenedTree([4.5, 2.5, 0], 5.01);
  const nailExposedMesh = contourLoftComposition(nailExposed);
  let footNailEdge = false;
  for (let f = 0; f < nailExposedMesh.indices.length; f += 3) {
    const owners = [
      nailExposedMesh.owners[nailExposedMesh.indices[f]!]!,
      nailExposedMesh.owners[nailExposedMesh.indices[f + 1]!]!,
      nailExposedMesh.owners[nailExposedMesh.indices[f + 2]!]!,
    ];
    if (owners.includes(0) && owners.includes(2)) { footNailEdge = true; break; }
  }
  assert.equal(footNailEdge, true);
  assert.ok(
    findAddedLoftJoins(screenedNet, nailExposed, carryLoftSkinNet(screenedNet, nailExposed).positions).added.some(
      ([a, b]) => (a === "foot" && b === "nail") || (a === "nail" && b === "foot"),
    ),
  );

  // 5. Already-crossed pair with vertex outside saved neighbourhood:
  // certified separated when beyond max(width, pairGap), reported when inside width (< width).
  const crossedTree = (armCenter: AutoMovieVector3Tuple, armR: number): ILoftComposition => union(
    3,
    part("trunk", fineBall(14, [0, 0, 0], 1.5)),
    part("arm", fineBall(armR, armCenter, 1.5)),
  );
  const crossBefore = crossedTree([16, 0, 0], 4);
  const crossMesh = contourLoftComposition(crossBefore);
  const crossNet = prepareLoftSkinNet(crossMesh, crossBefore);
  assert.ok(crossNet.crossings.length > 0);
  const outsideId = crossNet.owners.findIndex(
    (owner, i) => owner === 0 && !crossNet.near.subarray(crossNet.starts[i]!, crossNet.starts[i + 1]!).includes(1),
  );
  assert.ok(outsideId >= 0);
  // Compute exact minimum distance from all corners of faces incident to non-near trunk vertices
  // to the shifted arm center, so every tested face stays at least 4.0 > max(3, 2.598) from arm
  // while still sitting inside the old width + gap (5.598) guard.
  let minNonNearCornerDist = Infinity;
  const armTargetCenter: AutoMovieVector3Tuple = [12, 6, 0];
  for (let i = 0; i < crossNet.count; ++i) {
    if (crossNet.owners[i] !== 0) continue;
    if (crossNet.near.subarray(crossNet.starts[i]!, crossNet.starts[i + 1]!).includes(1)) continue;
    for (let k = crossNet.graph.starts[i]!; k < crossNet.graph.starts[i + 1]!; ++k) {
      const f = crossNet.graph.incident[k]!;
      for (let j = 0; j < 3; ++j) {
        const v = crossNet.indices[f + j]!;
        const dx = crossMesh.positions[3 * v]! - armTargetCenter[0];
        const dy = crossMesh.positions[3 * v + 1]! - armTargetCenter[1];
        const dz = crossMesh.positions[3 * v + 2]! - armTargetCenter[2];
        minNonNearCornerDist = Math.min(minNonNearCornerDist, Math.sqrt(dx * dx + dy * dy + dz * dz));
      }
    }
  }
  const separatedArmR = minNonNearCornerDist - 4.0;
  assert.ok(separatedArmR > 3 && separatedArmR < 12, `unexpected arm radius ${separatedArmR}`);
  const crossSeparated = crossedTree(armTargetCenter, separatedArmR);
  assert.deepEqual(
    findAddedLoftJoins(crossNet, crossSeparated, crossMesh.positions).added,
    [],
  );
  // Positive control: growing arm so closest non-near trunk face lies at 2.0 < width (3.0) MUST report.
  const crossEntered = crossedTree(armTargetCenter, minNonNearCornerDist - 2.0);
  assert.deepEqual(
    findAddedLoftJoins(crossNet, crossEntered, crossMesh.positions).added,
    [["trunk", "arm"]],
  );

  // 6. Multi-sibling hand-like union with a shared palm fillet: adjacent digits sit
  // inside `width = 11.4` (including a tight palm-web fillet where `d_ring < 5.99` while
  // `d_ring + d_pinky > 2 * SINGLE_LCA_PEER_MAX_PULL * 11.4` and fresh contour stays uncrossed).
  // Separated digits stay clear; bridging ring and pinky reports ["ring", "pinky"].
  const handLike = (pinkyAt: AutoMovieVector3Tuple, palmR: number = 24): ILoftComposition => union(
    11.4,
    union(9.5, part("palm", fineBall(palmR, [0, -18, 0], 1.2)), part("thumb", fineBall(3, [-21, -2, 0], 1.2))),
    part("index", fineBall(3, [-7, 7, 0], 1.2)),
    part("ring", fineBall(3, [9.5, 6.2, 0], 1.2)),
    part("pinky", fineBall(3, pinkyAt, 1.2)),
  );
  const hasPairEdge = (surface: ILoftMesh, aName: string, bName: string): boolean => {
    const aIdx: number = surface.parts.indexOf(aName);
    const bIdx: number = surface.parts.indexOf(bName);
    if (aIdx < 0 || bIdx < 0) return false;
    for (let f = 0; f < surface.indices.length; f += 3) {
      const o0 = surface.owners[surface.indices[f]!]!;
      const o1 = surface.owners[surface.indices[f + 1]!]!;
      const o2 = surface.owners[surface.indices[f + 2]!]!;
      const hasA = o0 === aIdx || o1 === aIdx || o2 === aIdx;
      const hasB = o0 === bIdx || o1 === bIdx || o2 === bIdx;
      if (hasA && hasB) return true;
    }
    return false;
  };
  const handBefore = handLike([20.2, -0.5, 0]);
  const handMesh = contourLoftComposition(handBefore);
  assert.equal(hasPairEdge(handMesh, "ring", "pinky"), false);
  const handNet = prepareLoftSkinNet(handMesh, handBefore);
  const handChanged = handLike([20.2, -0.5, 0], 24.02);
  assert.equal(hasPairEdge(contourLoftComposition(handChanged), "ring", "pinky"), false);
  assert.deepEqual(
    findAddedLoftJoins(handNet, handChanged, carryLoftSkinNet(handNet, handChanged).positions).added,
    [],
  );
  const handBridged = handLike([15.0, 2.0, 0], 24.02);
  assert.ok(
    findAddedLoftJoins(handNet, handBridged, carryLoftSkinNet(handNet, handBridged).positions).added.some(
      ([a, b]) => (a === "ring" && b === "pinky") || (a === "pinky" && b === "ring"),
    ),
  );

  // 7. Uncertain / inside-winding control: face entirely inside other solid (distance to boundary > 0, negative winding)
  // MUST fail closed and report added join.
  const insidePos = legMesh.positions.slice();
  const vA = legNet.indices[0]!;
  const vB = legNet.indices[1]!;
  const vC = legNet.indices[2]!;
  // Center of `right` ball in legBefore is [28.5, 0, 0] with radius 10; triangle around center has distance ~10 > 0 to boundary.
  insidePos.set([28.4, 0, 0], 3 * vA);
  insidePos.set([28.6, 0.2, 0], 3 * vB);
  insidePos.set([28.5, 0, 0.2], 3 * vC);
  assert.deepEqual(findAddedLoftJoins(legNet, legBefore, insidePos).added, [["left", "right"]]);

  // 8. Nested parallel union counterexample: union(R, union(R, X, Y1), union(R, -X, Y2))
  // with orthogonal normals pulls a full R/3 = 0.3333R (exceeding sequential 0.3298R).
  // At s = 0.331R, actual readLoftComposition is negative with all four leaves tied at 1/4,
  // so Rule 3 MUST fail closed; well above R/3 + asymmetric bound it certifies separation.
  const nestedRadius: number = 6;
  const nestedFour = (s: number, baseR: number = 4): ILoftComposition => union(
    nestedRadius,
    union(
      nestedRadius,
      part("left", fineBall(baseR, [-(baseR + s), 0, 0], 0.8)),
      part("lowL", fineBall(baseR, [0, -(baseR + s), -0.01], 0.8)),
    ),
    union(
      nestedRadius,
      part("right", fineBall(baseR, [baseR + s, 0, 0], 0.8)),
      part("lowR", fineBall(baseR, [0, -(baseR + s), 0.01], 0.8)),
    ),
  );
  const nestedCritical = nestedFour(0.331 * nestedRadius);
  const criticalReading = readLoftComposition(nestedCritical, 0, 0, 0, Infinity);
  assert.ok(criticalReading !== null && criticalReading.distance < 0);
  assert.equal(criticalReading.parts.length, 4);
  for (const entry of criticalReading.parts)
    assert.ok(Math.abs(entry.weight - 0.25) < 0.02, `expected ~0.25 tie weight, got ${entry.weight}`);
  const nestedBefore = nestedFour(2.85);
  const nestedBeforeMesh = contourLoftComposition(nestedBefore);
  assert.equal(hasPairEdge(nestedBeforeMesh, "left", "right"), false);
  const nestedNet = prepareLoftSkinNet(nestedBeforeMesh, nestedBefore);
  const nestedCriticalResult = findAddedLoftJoins(
    nestedNet,
    nestedCritical,
    carryLoftSkinNet(nestedNet, nestedCritical).positions,
  );
  assert.ok(
    nestedCriticalResult.added.some(([a, b]) => (a === "left" && b === "right") || (a === "right" && b === "left")),
  );
  const nestedApart = nestedFour(2.82, 4.01);
  const nestedApartResult = findAddedLoftJoins(
    nestedNet,
    nestedApart,
    carryLoftSkinNet(nestedNet, nestedApart).positions,
  );
  assert.ok(
    !nestedApartResult.added.some(([a, b]) => (a === "left" && b === "right") || (a === "right" && b === "left")),
  );

  // 9. Lower leaves inside a nested peer group need not own >= 1/2 after folds:
  // union(R, union(R, peerA, peerB), union(R, left, right)) with peerA/peerB closer
  // than s must NOT clamp peerA/peerB up to s and MUST fail closed.
  const nestedLowerPeers = (peerY: number, s: number = 1.6): ILoftComposition => union(
    6,
    union(
      6,
      part("peerA", fineBall(3, [-0.6, peerY, 0], 0.8)),
      part("peerB", fineBall(3, [0.6, peerY, 0], 0.8)),
    ),
    union(
      6,
      part("left", fineBall(3, [-(3 + s), 0, 0], 0.8)),
      part("right", fineBall(3, [3 + s, 0, 0], 0.8)),
    ),
  );
  const lowerPeersBefore = nestedLowerPeers(-11.0, 1.6);
  const lowerPeersNet = prepareLoftSkinNet(contourLoftComposition(lowerPeersBefore), lowerPeersBefore);
  const lowerPeersBridge = nestedLowerPeers(-3.8, 1.58);
  const lowerPeersResult = findAddedLoftJoins(
    lowerPeersNet,
    lowerPeersBridge,
    carryLoftSkinNet(lowerPeersNet, lowerPeersBridge).positions,
  );
  assert.ok(
    lowerPeersResult.added.some(([a, b]) => (a === "left" && b === "right") || (a === "right" && b === "left")),
  );
});

test("prepareLoftSkinNet excludes distant stands before consulting pair widths in declaration order", () => {
  const body = part("body", ball(5, [0, 0, 0]));
  const mesh = contourLoftComposition(body);
  const first = part("first", ball(3, [7, 0, 0]));
  const last = part("last", ball(3, [0, 0, -7]));
  const base = prepareLoftSkinNet(mesh, union(0.5, body, first, last));
  assert.ok(base.near.includes(1) && base.near.includes(2));
  const reads = [8, 16].map((n) => {
    let probes = 0;
    const far = Array.from({ length: n }, (_, i) => {
      const solid = ball(2, [50 + 5 * i, 0, 0]);
      return part(String(i), {
        ...solid,
        get detail() { ++probes; return solid.detail; },
      });
    });
    const children = [body, ...far.slice(0, n / 2), first, ...far.slice(n / 2), last];
    const net = prepareLoftSkinNet({ ...mesh, parts: children.map((p) => p.name) }, union(0.5, ...children));
    assert.deepEqual(net.starts, base.starts);
    assert.deepEqual(net.near, base.near.map((i) => i === 0 ? 0 : i + i * (n / 2)));
    assert.deepEqual(net.places, base.places);
    assert.deepEqual(net.walks, base.walks);
    return probes;
  });
  assert.ok(reads[0]! <= 8 * 8 && reads[1]! <= 8 * 16, JSON.stringify(reads));
});

test("prepareLoftSkinNet and carryLoftSkinNet traverse the composition tree once instead of rebuilding dense tables", () => {
  const children: readonly ILoftComposition[] = [
    part("body", ball(5, [0, 0, 0])),
    part("arm", ball(3, [6, 0, 0])),
    part("far", ball(3, [50, 0, 0])),
  ];
  let treeReads: number = 0;
  const tree: ILoftComposition = {
    type: "union",
    radius: 0.5,
    get children(): readonly ILoftComposition[] {
      ++treeReads;
      return children;
    },
  };
  const mesh = contourLoftComposition(tree);
  treeReads = 0;
  const net = prepareLoftSkinNet(mesh, tree);
  assert.equal(treeReads, 1, `expected prepareLoftSkinNet to traverse tree once, got ${treeReads}`);
  treeReads = 0;
  const carried = carryLoftSkinNet(net, tree);
  assert.equal(carried.lost.length, 0);
  assert.equal(treeReads, 1, `expected carryLoftSkinNet to traverse tree once, got ${treeReads}`);
});

test("cell-only lookups in prepareLoftSkinNet and symmetric carryLoftSkinNet avoid full standOnLoft vertex interpolation", () => {
  const side: ILoftSolid = ball(3, [6, 0, 0]);
  const bodyBase: ILoftSolid = ball(5, [0, 0, 0]);
  const makeTree = (bodySolid: ILoftSolid): ILoftComposition => union(
    0.5,
    part("body", bodySolid),
    part("left", side),
    part("right", side, reflectLoftFrame(null)),
  );
  const refTree: ILoftComposition = makeTree(bodyBase);
  const mesh: ILoftMesh = contourLoftComposition(refTree, true);
  const netRef: ILoftSkinNet = prepareLoftSkinNet(mesh, refTree, true);
  const carryRef = carryLoftSkinNet(netRef, refTree);

  // Count how many times solid.normals is accessed during prepareLoftSkinNet (E8 removes 1 full placeOnStand/standOnLoft per vertex).
  let normalReads: number = 0;
  const countedBody: ILoftSolid = {
    ...bodyBase,
    get normals(): Float64Array {
      ++normalReads;
      return bodyBase.normals;
    },
  };
  const countedTree: ILoftComposition = makeTree(countedBody);
  const netGot: ILoftSkinNet = prepareLoftSkinNet(mesh, countedTree, true);
  const bodyVerts: number = Array.from(netGot.owners.subarray(0, netGot.count)).filter((o) => o === 0).length;
  assert.ok(bodyVerts > 50);
  // Pre-fix baseline: prepareLoftSkinNet read body.normals 737 times (including 1 full placeOnStand per body vertex = 207);
  // cellOnStand drops that by 207 reads to 530 (< 600), and carryLoftSkinNet drops 207 opposite-side reads as well.
  const prepReads: number = normalReads;
  normalReads = 0;
  const carryGot = carryLoftSkinNet(netGot, countedTree);
  const carryReads: number = normalReads;
  assert.deepEqual(carryGot, carryRef);
  assert.ok(
    prepReads < 600,
    `expected < 600 normals reads during prepareLoftSkinNet (pre-fix 737), got ${prepReads}`,
  );
  assert.ok(
    carryReads < 6 * bodyVerts,
    `expected bounded normals reads during symmetric carryLoftSkinNet, got ${carryReads}`,
  );
});

test("carrying a limb rim across a trunk turn seam keeps every crossing without inventing a separated join", () => {
  const trunkWithTurn = (topRadius: number): ILoftComposition.IPart => part("trunk", prepareLoftSolid({
    detail: DETAIL,
    start: [0, -14, 0],
    end: [0, 14, 0],
    rows: [7, 7, 7, topRadius, topRadius - 1].map((wide, i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple =>
      [wide * cos(Math.PI * j / 8), -10 + 5 * i, wide * sin(Math.PI * j / 8)])),
    turns: [{ row: 2, points: [4] }],
  }));
  const tree = (limbY: number, topRadius: number): ILoftComposition => union(
    1,
    trunkWithTurn(topRadius),
    rod("limb", 2.5, [2, limbY, 0], [13, limbY + 1, 0]),
  );
  // In `from`, the limb enters below the turn seam (y = 0); in `to`, it shifts across the turn seam to y = 2.5.
  const { net } = carry(tree(-1.5, 5.8), tree(2.5, 5.2), false, true);
  assert.ok(net.rims.length > 0);
  // Negative control: moving the limb completely clear of the trunk still reports lost crossings.
  const separated = carryLoftSkinNet(net, union(
    1,
    trunkWithTurn(5.2),
    rod("limb", 2.5, [15, 2.5, 0], [26, 3.5, 0]),
  ));
  assert.ok(separated.lost.length > 0);
});

test("findAddedLoftJoins certifies shared-skin holds via local BVH bounds, uses 3-vector coupling and fails closed on local peer hold drops", () => {
  const fineBall = (radius: number, at: AutoMovieVector3Tuple, detail: number): ILoftSolid => {
    const rings: number = 14;
    const around: number = 28;
    return prepareLoftSolid({
      detail,
      rows: Array.from({ length: rings - 1 }, (_, i) => {
        const level: number = (Math.PI * (i + 1)) / rings;
        const wide: number = radius * sin(level);
        return Array.from({ length: around }, (_, j): AutoMovieVector3Tuple => [
          at[0] + wide * cos((2 * Math.PI * j) / around),
          at[1] - radius * cos(level),
          at[2] + wide * sin((2 * Math.PI * j) / around),
        ]);
      }),
      start: [at[0], at[1] - radius, at[2]],
      end: [at[0], at[1] + radius, at[2]],
    });
  };
  const handLike = (pinkyAt: AutoMovieVector3Tuple, palmR: number = 24): ILoftComposition => union(
    11.4,
    union(9.5, part("palm", fineBall(palmR, [0, -18, 0], 1.2)), part("thumb", fineBall(3, [-21, -2, 0], 1.2))),
    part("index", fineBall(3, [-7, 7, 0], 1.2)),
    part("ring", fineBall(3, [9.5, 6.2, 0], 1.2)),
    part("pinky", fineBall(3, pinkyAt, 1.2)),
  );
  // 1. Shared-skin composition (all leaves carry `holds: Float64Array`, matching Human):
  // previously dead code on Human because `part.holds === undefined` skipped Rule 3 & Rule 4.
  const before = shareLoftSkin(handLike([20.2, -0.5, 0]));
  const beforeMesh = contourLoftComposition(before);
  const net = prepareLoftSkinNet(beforeMesh, before);
  const changed = shareLoftSkin(handLike([20.2, -0.5, 0], 24.02));
  assert.deepEqual(
    findAddedLoftJoins(net, changed, carryLoftSkinNet(net, changed).positions).added,
    [],
  );

  // 2. Remote hold drop (only far vertices of palm at y < -20 drop to 0) is pruned by BVH
  // and still certifies the separated ring/pinky web.
  const mutatePalmHolds = (
    node: ILoftComposition,
    drop: (x: number, y: number, z: number) => boolean,
  ): ILoftComposition => {
    if (node.type === "part") {
      if (node.name !== "palm") return node;
      const pos = node.solid.positions;
      const holds = new Float64Array(node.holds ?? new Float64Array(pos.length / 3).fill(1));
      for (let v: number = 0; v < holds.length; ++v) {
        if (drop(pos[3 * v]!, pos[3 * v + 1]!, pos[3 * v + 2]!)) holds[v] = 0.25;
      }
      return { ...node, holds };
    }
    return { ...node, children: node.children.map((c) => mutatePalmHolds(c, drop)) };
  };
  const remoteDrop = mutatePalmHolds(changed, (_x, y) => y < -20);
  assert.deepEqual(
    findAddedLoftJoins(net, remoteDrop, carryLoftSkinNet(net, remoteDrop).positions).added,
    [],
  );

  // 3. Local peer hold drop right in the tight 3-vector coupled band (~0.260 * width,
  // where unit hold certifies via 3-vector coupling but hold < 1 can exceed 0.258 * width)
  // MUST fail closed when palm drops its hold locally, while remote hold drops still certify.
  const tightHand = (palmR: number = 24): ILoftComposition => union(
    11.4,
    part("palm", fineBall(palmR, [14.6, -21.0, 0], 1.0)),
    part("ring", fineBall(3, [9.5, 6.2, 0], 1.0)),
    part("pinky", fineBall(3, [19.8, 0.2, 0], 1.0)),
  );
  const tightBefore = tightHand(24);
  const tightNet = prepareLoftSkinNet(contourLoftComposition(tightBefore), tightBefore);
  const tightUnit = mutatePalmHolds(tightHand(24.02), () => false);
  const tightRemote = mutatePalmHolds(tightHand(24.02), (_x, y) => y < -30);
  const tightLocal = mutatePalmHolds(tightHand(24.02), (_x, y) => y > -6);
  const tightCarried = carryLoftSkinNet(tightNet, tightUnit).positions;
  assert.deepEqual(findAddedLoftJoins(tightNet, tightUnit, tightCarried).added, []);
  assert.deepEqual(findAddedLoftJoins(tightNet, tightRemote, tightCarried).added, []);
  assert.ok(
    findAddedLoftJoins(tightNet, tightLocal, tightCarried).added.some(
      ([a, b]) => (a === "ring" && b === "pinky") || (a === "pinky" && b === "ring"),
    ),
  );

  // 4. Positive control: bridged ring/pinky with shared-skin holds still reports.
  const bridged = shareLoftSkin(handLike([15.0, 2.0, 0], 24.02));
  assert.ok(
    findAddedLoftJoins(net, bridged, carryLoftSkinNet(net, bridged).positions).added.some(
      ([a, b]) => (a === "ring" && b === "pinky") || (a === "pinky" && b === "ring"),
    ),
  );

  // 5. Foot-like ancestor peer strictly above `lca` (`union(R_foot, foot, union(R_toes, ...))`),
  // nested `lastTargetChild` digit (`union(R_toes, bigtoe, union(R_nail, indextoe, indextoeNail))`),
  // and nested `firstTargetChild` with `R_sub > width` (`union(R_hand, union(R_thumb, palm, thumb), index)`):
  const footLike = (footR: number = 18): ILoftComposition => union(
    6.5,
    part("foot", fineBall(footR, [0, -16, 0], 1.0)),
    union(
      4.2,
      part("bigtoe", fineBall(2.2, [-4.5, 4.0, 0], 1.0)),
      part("indextoe", fineBall(2.2, [4.5, 4.0, 0], 1.0)),
    ),
  );
  const footBefore = shareLoftSkin(footLike(18));
  const footNet = prepareLoftSkinNet(contourLoftComposition(footBefore), footBefore);
  const footChanged = shareLoftSkin(footLike(18.02));
  assert.deepEqual(
    findAddedLoftJoins(footNet, footChanged, carryLoftSkinNet(footNet, footChanged).positions).added,
    [],
  );

  // Nested `lastTargetChild` with `R_sub = 0.5 * width` (`bigtoe/indextoeNail`-like): separated
  // pair at ~0.27 * width certifies under `R_sub/12 + base*width`, while bridged pair still reports.
  const toeSolid = (x: number): ILoftSolid => {
    const rings: number = 14;
    const around: number = 28;
    const rx: number = 2.4;
    const ry: number = 6.5;
    const cy: number = 7.5;
    return prepareLoftSolid({
      detail: 1.0,
      rows: Array.from({ length: rings - 1 }, (_, i) => {
        const level: number = (Math.PI * (i + 1)) / rings;
        const wide: number = rx * sin(level);
        return Array.from({ length: around }, (_, j): AutoMovieVector3Tuple => [
          x + wide * cos((2 * Math.PI * j) / around),
          cy - ry * cos(level),
          wide * sin((2 * Math.PI * j) / around),
        ]);
      }),
      start: [x, cy - ry, 0],
      end: [x, cy + ry, 0],
    });
  };
  const toeNailLike = (nailAt: AutoMovieVector3Tuple, footR: number = 18): ILoftComposition => union(
    6.5,
    part("foot", fineBall(footR, [0, -16, 0], 1.0)),
    union(
      6.0,
      part("bigtoe", toeSolid(-4.5)),
      union(
        3.0,
        part("indextoe", toeSolid(4.5)),
        part("indextoeNail", fineBall(1.2, nailAt, 1.0)),
      ),
    ),
  );
  const toeNailBefore = toeNailLike([2.3, 11.6, 0.6], 18);
  const toeNailNet = prepareLoftSkinNet(contourLoftComposition(toeNailBefore), toeNailBefore);
  const toeNailSep = toeNailLike([2.3, 11.6, 0.6], 18.02);
  assert.deepEqual(
    findAddedLoftJoins(toeNailNet, toeNailSep, carryLoftSkinNet(toeNailNet, toeNailSep).positions).added,
    [],
  );
  const toeNailBridged = toeNailLike([-1.1, 11.6, 0.6], 18.02);
  assert.ok(
    findAddedLoftJoins(toeNailNet, toeNailBridged, carryLoftSkinNet(toeNailNet, toeNailBridged).positions).added.some(
      ([a, b]) => (a === "bigtoe" && b === "indextoeNail") || (a === "indextoeNail" && b === "bigtoe"),
    ),
  );

  // Nested `firstTargetChild` with `R_sub = 1.5 * width` (`thumb/index`-like) AND nested
  // `thumbNail` inside `digit(thumb)` (`R_nail << R_thumb`): `checkTargetClear` uses `R_nail`
  // rather than `R_thumb`, certifying separated pair while bridged pair still reports.
  const thumbLike = (indexAt: AutoMovieVector3Tuple, palmR: number = 24): ILoftComposition => union(
    10.0,
    union(
      15.0,
      part("palm", fineBall(palmR, [0, -19, 0], 1.2)),
      union(
        2.5,
        part("thumb", fineBall(3.5, [-11.0, 2.0, 0], 1.2)),
        part("thumbNail", fineBall(1.0, [-20.0, 14.0, 0], 1.2)),
      ),
    ),
    part("index", fineBall(3.0, indexAt, 1.2)),
  );
  const thumbBefore = thumbLike([2.5, 6.5, 0], 24);
  const thumbNet = prepareLoftSkinNet(contourLoftComposition(thumbBefore), thumbBefore);
  const thumbSep = thumbLike([2.5, 6.5, 0], 24.02);
  assert.deepEqual(
    findAddedLoftJoins(thumbNet, thumbSep, carryLoftSkinNet(thumbNet, thumbSep).positions).added,
    [],
  );
  const thumbBridged = thumbLike([-4.5, 4.5, 0], 24.02);
  assert.ok(
    findAddedLoftJoins(thumbNet, thumbBridged, carryLoftSkinNet(thumbNet, thumbBridged).positions).added.some(
      ([a, b]) => (a === "thumb" && b === "index") || (a === "index" && b === "thumb"),
    ),
  );

  // Multi-peer pre-target unit-hold dominance (`union(R, palm, middle, ring, pinky)`):
  // when both `palm` and `middle` stay active before `ring/pinky` with unit holds (`holds === undefined`),
  // `preTargetUnitHoldPullRatio(alpha)` certifies a ~0.283 * width web (below any-hold 0.285)
  // while a bridged web still reports.
  const multiPeerHand = (pinkyAt: AutoMovieVector3Tuple, palmR: number = 24): ILoftComposition => union(
    11.4,
    part("palm", fineBall(palmR, [0, -18, 0], 1.0)),
    part("middle", fineBall(3, [-3.0, 8.0, 0], 1.0)),
    part("ring", fineBall(3, [9.5, 6.2, 0], 1.0)),
    part("pinky", fineBall(3, pinkyAt, 1.0)),
  );
  const multiBefore = multiPeerHand([20.0, -0.5, 0], 24);
  const multiNet = prepareLoftSkinNet(contourLoftComposition(multiBefore), multiBefore);
  const multiSep = multiPeerHand([20.0, -0.5, 0], 24.02);
  assert.deepEqual(
    findAddedLoftJoins(multiNet, multiSep, carryLoftSkinNet(multiNet, multiSep).positions).added,
    [],
  );
  const multiBridged = multiPeerHand([15.0, 2.0, 0], 24.02);
  assert.ok(
    findAddedLoftJoins(multiNet, multiBridged, carryLoftSkinNet(multiNet, multiBridged).positions).added.some(
      ([a, b]) => (a === "ring" && b === "pinky") || (a === "pinky" && b === "ring"),
    ),
  );

  // 6. Stateless `lowerBoundLoftHold` retains no cross-call state across in-place
  // hold mutation or distinct solid topology, and `stopBelow > 0` returns 0 <= true min.
  const solidA = fineBall(3, [0, 0, 0], 1.0);
  const solidB = fineBall(4, [0, 0, 0], 1.0);
  const mutableHolds = new Float64Array(solidA.positions.length / 3).fill(1);
  const partA = part("a", solidA);
  assert.equal(lowerBoundLoftHold(partA, mutableHolds, 0, 0, 0, 10, 0), 1);
  mutableHolds[0] = 0.6;
  mutableHolds[1] = 0.2;
  // Without module cache, in-place mutation is observed immediately:
  assert.equal(lowerBoundLoftHold(partA, mutableHolds, 0, 0, 0, 10, 0), 0.2);
  // Threshold early-exit (`stopBelow = 0.8`) returns 0 <= trueMin (never 0.6 > 0.2):
  const stopped = lowerBoundLoftHold(partA, mutableHolds, 0, 0, 0, 10, 0.8);
  assert.equal(stopped, 0);
  // Prepared immutable minima per solid match exact queries independently:
  const minimaA = prepareLoftHoldMinima(solidA, mutableHolds);
  assert.equal(lowerBoundLoftHold(partA, mutableHolds, 0, 0, 0, 10, 0, minimaA), 0.2);
  const partB = part("b", solidB);
  const holdsB = new Float64Array(solidB.positions.length / 3).fill(1);
  holdsB[0] = 0.4;
  const minimaB = prepareLoftHoldMinima(solidB, holdsB);
  assert.equal(lowerBoundLoftHold(partB, holdsB, 0, 0, 0, 10, 0, minimaB), 0.4);
});
