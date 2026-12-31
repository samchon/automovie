import { vclose } from "@automovie/config";
import type {
  IAutoMovieCombinePhysicalMassProperties, IAutoMovieModelOutput, IAutoMovieModelPart, IAutoMovieQuaternion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { stackTestRings } from "../test/model/stackTestRings";
import { addScaled, distance, scale } from "../vectors/vector3";
import { ModelIssues } from "./ModelIssues";
import { modelFills } from "./modelFills";
import { resolveFillOutput } from "./resolveFillOutput";

const DENSITY: number = 1000;

/** Half a percent of the largest extent of a room, which two mixed rows may miss a centre by. */
const REACH: number = 0.005;

/** Shares that lie closer together where little is in the room. */
const SHARES: readonly number[] = Array.from({ length: 401 }, (_, i) => (i / 400) ** 2);

const turnZ = (degrees: number): IAutoMovieQuaternion =>
  ({ x: 0, y: 0, z: Math.sin(degrees * Math.PI / 360), w: Math.cos(degrees * Math.PI / 360) });

function part(
  id: string, geometry: IAutoMovieModelPart["geometry"], degrees: number = 0,
): IAutoMovieModelPart {
  return {
    id, name: id, material: null, attachedBone: null, geometry,
    transform: { translation: { x: 1, y: 2, z: 3 }, rotation: turnZ(degrees), scale: { x: 1, y: 1, z: 1 } },
  };
}

const box = (width: number, height: number, depth: number): IAutoMovieModelPart["geometry"] =>
  ({ type: "primitive", shape: { type: "box", width, height, depth } });

/** A square pyramid 0.3 m high that stands on its apex at the origin. */
const pyramid: IAutoMovieModelPart["geometry"] = {
  type: "mesh",
  mesh: {
    positions: [0, 0, 0, -0.1, 0.3, -0.1, 0.1, 0.3, -0.1, 0.1, 0.3, 0.1, -0.1, 0.3, 0.1],
    indices: new Uint32Array([1, 4, 3, 1, 3, 2, 4, 1, 0, 3, 4, 0, 2, 3, 0, 1, 2, 0]),
    normals: null, uvs: null, skin: null,
  },
};

const filled = (
  id: string, stated: { readonly density?: number; readonly mass?: number } = { density: DENSITY }, share: number = 0.3,
): IAutoMovieModelOutput => ({ channel: `fill ${id}`, factor: 1, to: { type: "fill", part: id, share, ...stated } });

function table(room: IAutoMovieModelPart) {
  const issues = new ModelIssues();
  const [fill] = modelFills({ parts: [room], outputs: [filled(room.id)] }, issues);
  assert.deepEqual(issues.errors, []);
  return fill!;
}

/** Center of a square of side 0.2 turned by an angle, filled up to a share within its lowest corner. */
function corner(degrees: number): (share: number) => IAutoMovieVector3 | null {
  const [sin, cos] = [Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180)];
  return (share) => {
    // The surface cuts the legs p and q off the two sides, and p q / 2 is the area below it.
    const height: number = 0.2 * Math.sqrt(2 * share * sin * cos);
    const [p, q] = [height / sin, height / cos];
    if (Math.max(p, q) > 0.2) return null;
    const [x, y] = [p / 3 - 0.1, q / 3 - 0.1];
    return { x: 1 + x * cos - y * sin, y: 2 + x * sin + y * cos, z: 3 };
  };
}

test("two mixed rows keep the center within half a percent of the room, where even rows do not", (): void => {
  const rows: readonly (readonly [
    string, IAutoMovieModelPart["geometry"], number, number, (share: number) => IAutoMovieVector3 | null,
  ])[] = [
    ["straight", box(0.2, 0.4, 0.1), 0, 0.4, (share) => ({ x: 1, y: 1.8 + 0.2 * share, z: 3 })],
    // Similar pyramids up to a share s have heights as its cube root.
    ["on its apex", pyramid, 0, 0.3, (share) => ({ x: 1, y: 2 + 0.75 * 0.3 * Math.cbrt(share), z: 3 })],
    // The base lies at the bottom, 0.3 m below the apex. The empty tip is taken off the whole.
    ["on its base", pyramid, 180, 0.3, (share) => {
      const tip: number = 0.3 - 0.75 * 0.3 * Math.cbrt(1 - share);
      return { x: 1, y: 1.7 + (0.3 / 4 - (1 - share) * tip) / share, z: 3 };
    }],
    ["on an edge", box(0.2, 0.2, 0.1), 45, 0.2, corner(45)],
    ["leaning", box(0.2, 0.2, 0.1), 30, 0.2, corner(30)],
  ];
  for (const [name, geometry, degrees, extent, exact] of rows) {
    const fill = table(part("room", geometry, degrees));
    const known: ReadonlyMap<number, IAutoMovieVector3> = new Map(
      fill.rows.map(({ share, mass }) => [share, mass.centerOfMass]),
    );
    const resting: IAutoMovieVector3 | null = exact(0.3);
    if (resting) assert.ok(vclose(known.get(0.3)!, resting, 1e-8), name);
    const even: Map<number, IAutoMovieVector3> = new Map();
    for (let i: number = 1; i <= 8; ++i) {
      const place: IAutoMovieVector3 | null = exact(i / 8);
      if (place) even.set(i / 8, place);
    }
    assert.ok(greatest(known, exact) <= REACH * extent + 1e-8, `${name}: ${greatest(known, exact)}`);
    assert.ok(greatest(even, exact) > REACH * extent, `${name}: ${greatest(even, exact)}`);
  }
});

test("a room that bends aside and back between two rows gets rows of its own there", (): void => {
  // Every section has the same area, so shares and heights rise alike. Its middle goes 0.05 m to
  // one side, to the other and back, and stands in the middle again at both shares of the even squares.
  const bends: readonly (readonly [share: number, middle: number])[] = [
    [0, 0], [16 / 225, 0], [19 / 225, 0.05], [22 / 225, -0.05], [25 / 225, 0], [1, 0],
  ];
  const fill = table(part("room", {
    type: "mesh",
    mesh: {
      ...stackTestRings(bends.map(([share, middle]) => [0.4 * share - 0.2, middle, 0.1, 0.05])),
      normals: null, uvs: null, skin: null,
    },
  }));
  const exact = (share: number): IAutoMovieVector3 => {
    let sum: number = 0;
    for (let i: number = 1; i < bends.length; ++i) {
      const [[low, from], [high, to]] = [bends[i - 1]!, bends[i]!];
      const end: number = Math.min(share, high);
      if (end > low) sum += (end - low) * (from + (to - from) * (end - low) / (high - low) / 2);
    }
    return { x: 1 + sum / share, y: 1.8 + 0.2 * share, z: 3 };
  };
  const known: ReadonlyMap<number, IAutoMovieVector3> = new Map(
    fill.rows.map(({ share, mass }) => [share, mass.centerOfMass]),
  );
  // The control has exact centers at the rows that a straight room gets.
  const squares: ReadonlyMap<number, IAutoMovieVector3> = new Map(
    Array.from({ length: 15 }, (_, i) => [(i + 1) ** 2 / 225, exact((i + 1) ** 2 / 225)]),
  );
  const extent: number = 0.4;
  assert.ok(greatest(known, exact) <= REACH * extent + 1e-8, `${greatest(known, exact)}`);
  assert.ok(greatest(squares, exact) > 1.5 * REACH * extent, `${greatest(squares, exact)}`);
  // Away from the bend the rows stay those of a straight room.
  assert.equal(fill.rows.filter(({ share }) => share > 0.12).length, 11);
});

test("the inertia of a widening room follows its formula between two rows", (): void => {
  const fill = table(part("room", pyramid));
  // The middle of the room lies 0.15 m above the apex.
  const middle: IAutoMovieVector3 = { x: 1, y: 2.15, z: 3 };
  // A pyramid of height h whose half width is h / 3 has 3 h² / 5 - 2 (0.15) (3 h / 4) + 0.15² along
  // its axis about the middle and h² / 45 across it, for each kilogram.
  const exact = (share: number): number => {
    const height: number = 0.3 * Math.cbrt(share);
    return 0.6 * height * height - 0.225 * height + 0.0225 + height * height / 45;
  };
  const turned = (mass: IAutoMovieCombinePhysicalMassProperties.IPart): number =>
    mass.mass === 0 ? 0 : preparePhysicalInertiaTensor([mass])([mass], middle)[0]![0]! / mass.mass;
  const miss = (rows: readonly (readonly [share: number, inertia: number])[]): number => {
    let most: number = 0;
    for (const share of SHARES.slice(1)) {
      const at: number = Math.max(1, rows.findIndex(([each]) => each >= share));
      const [[low, first], [high, last]] = [rows[at - 1]!, rows[at]!];
      const way: number = (share - low) / (high - low);
      most = Math.max(most, Math.abs(((1 - way) * low * first + way * high * last) / share - exact(share)));
    }
    return most;
  };
  // Inertia about one axis is the sum of two squares of distances, and each of them changes by at
  // most twice the reach of the room for each metre that the contents move.
  const allowed: number = 2 * 2 * Math.hypot(0.1, 0.15, 0.1) * REACH * 0.3;
  assert.ok(miss(fill.rows.map(({ share, mass }) => [share, turned(mass)])) <= allowed + 1e-9);
  assert.ok(miss(Array.from({ length: 9 }, (_, i) => [i / 8, i === 0 ? 0 : exact(i / 8)])) > allowed);
});

test("the inertia of two mixed rows follows the center that they miss", (): void => {
  const fill = table(part("room", box(0.2, 0.4, 0.1)));
  const floor: IAutoMovieVector3 = { x: 1, y: 1.8, z: 3 };
  const bodies: readonly IAutoMovieCombinePhysicalMassProperties.IPart[] = fill.rows.map(({ mass }) => mass);
  const about = (index: number): number =>
    bodies[index]!.mass === 0 ? 0 : preparePhysicalInertiaTensor([bodies[index]!])([bodies[index]!], floor)[0]![0]!;
  let most: number = 0;
  for (const share of SHARES.slice(1)) {
    const at: number = Math.max(1, fill.rows.findIndex((row) => row.share >= share));
    const [a, b] = [fill.rows[at - 1]!, fill.rows[at]!];
    const way: number = (share - a.share) / (b.share - a.share);
    const mass: number = 8 * share;
    // A box of depth d filled to a height h has m (h² / 3 + d² / 12) about the X axis of its floor.
    const exact: number = mass * ((0.4 * share) ** 2 / 3 + 0.01 / 12);
    const miss: number = Math.abs((1 - way) * about(at - 1) + way * about(at) - exact);
    // No part of the contents lies higher in the mixture than the whole height, and the square of
    // a height changes by at most twice that height for each metre.
    assert.ok(miss <= 2 * 0.4 * REACH * 0.4 * mass + 1e-9, `${share}: ${miss}`);
    most = Math.max(most, miss);
  }
  assert.ok(most > 1e-6);
});

test("a room is prepared once for its channels, and one without a weight never", (): void => {
  for (const count of [3, 6]) {
    let prepared: number = 0;
    const parts: readonly IAutoMovieModelPart[] = Array.from({ length: 2 * count }, (_, i) => ({
      ...part(`room ${i}`, box(0.2, 0.4, 0.1)),
      get geometry(): IAutoMovieModelPart["geometry"] {
        ++prepared;
        return box(0.2, 0.4, 0.1);
      },
    }));
    // The first half is weighed through three channels, the other half only drawn.
    const outputs: readonly IAutoMovieModelOutput[] = parts.flatMap(({ id }, i) =>
      i < count ? [filled(id), filled(id, {}), filled(id, {})] : [filled(id, {})]);
    prepared = 0;
    const issues = new ModelIssues();
    const fills = modelFills({ parts, outputs: [...outputs] }, issues);
    assert.deepEqual(issues.errors, []);
    assert.equal(fills.length, count);
    assert.equal(prepared, count);
    // Each row is one cut. Even rows need a hundred to keep half a percent of a straight room.
    for (const { rows, channels } of fills) assert.deepEqual([rows.length, channels.length], [17, 3]);
  }
});

test("depths of one room share its preparation", (): void => {
  let prepared: number = 0;
  const room: IAutoMovieModelPart = {
    ...part("room", box(0.2, 0.4, 0.1)),
    get geometry(): IAutoMovieModelPart["geometry"] {
      ++prepared;
      return box(0.2, 0.4, 0.1);
    },
  };
  const read = (rooms?: Parameters<typeof resolveFillOutput>[4]): readonly number[] => {
    prepared = 0;
    const issues = new ModelIssues();
    return [0.1, 0.3, 0.1].map((depth) =>
      resolveFillOutput(room, { type: "fill", part: "room", depth, mass: 1 }, [], issues, rooms)!.share);
  };
  const shared: readonly number[] = read(new Map());
  assert.equal(prepared, 1);
  assert.deepEqual(read(), shared);
  assert.equal(prepared, 3);
  for (const [i, share] of [0.25, 0.75, 0.25].entries()) assert.ok(Math.abs(shared[i]! - share) <= 1e-12);
});

test("an edited room and its return give the table of a fresh one", (): void => {
  const scene = (height: number, stated: { readonly density?: number; readonly mass?: number }) => {
    const issues = new ModelIssues();
    const fills = modelFills({ parts: [part("room", box(0.2, height, 0.1), 30)], outputs: [filled("room", stated)] }, issues);
    assert.deepEqual(issues.errors, []);
    return fills;
  };
  const first = scene(0.4, { density: DENSITY });
  const [taller, heavier] = [scene(0.5, { density: DENSITY }), scene(0.4, { density: 2 * DENSITY })];
  assert.notDeepEqual(taller, first);
  // Only the masses follow a density. The shares and centers stay.
  for (const [i, { share, mass }] of heavier[0]!.rows.entries()) {
    const before = first[0]!.rows[i]!;
    assert.deepEqual([share, mass.centerOfMass], [before.share, before.mass.centerOfMass]);
    assert.equal(mass.mass, 2 * before.mass.mass);
  }
  assert.deepEqual(scene(0.4, { density: DENSITY }), first);
  assert.deepEqual(scene(0.5, { density: DENSITY }), taller);
});

/** The greatest miss of the centers mixed from the known ones, metres. */
function greatest(
  known: ReadonlyMap<number, IAutoMovieVector3>, exact: (share: number) => IAutoMovieVector3 | null,
): number {
  const places: readonly (readonly [number, IAutoMovieVector3])[] = [...known]
    .filter(([share]) => share > 0).sort(([a], [b]) => a - b);
  let most: number = 0;
  for (const share of SHARES.slice(1, -1)) {
    const place: IAutoMovieVector3 | null = exact(share);
    const at: number = places.findIndex(([each]) => each >= share);
    if (!place || at < 0) continue;
    const [high, last] = places[at]!;
    // Nothing lies in the room at 0, so the next row alone gives the center there.
    if (at === 0) {
      most = Math.max(most, distance(last, place));
      continue;
    }
    const [low, first] = places[at - 1]!;
    const way: number = (share - low) / (high - low);
    const mass: number = (1 - way) * low + way * high;
    const mixed: IAutoMovieVector3 = addScaled(scale(first, (1 - way) * low / mass), last, way * high / mass);
    most = Math.max(most, distance(mixed, place));
  }
  return most;
}
