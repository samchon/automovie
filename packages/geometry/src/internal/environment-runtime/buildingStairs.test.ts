import type { IAutoMovieEnvironmentStair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { measureFaceArea3d } from "./measureFaceArea3d";
import { planLinkRoute } from "./planLinkRoute";

const HALL = { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } } as const;

/** Two storeys of one room, three metres apart, with one flight of 16 steps. */
function built(stair: Pick<IAutoMovieEnvironmentStair, "run"> & Partial<IAutoMovieEnvironmentStair>,
  hall = { ...HALL, outline: { ...HALL.outline, width: 6, depth: 4 } }, turned = false,
): { state: IEnvironmentState; faults: EnvironmentFault[] } {
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard",
    ...(turned ? { frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } } : {}), entries: [
    { type: "place", id: "house", place: {}, content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
      levels: [{ id: "low", height: 2.8, rooms: [hall] }, { id: "high", height: 3, rooms: [hall] }],
      stairs: [{ id: "rise", from: { level: "low", room: "hall" }, to: { level: "high", room: "hall" }, width: 0.8, steps: { count: 16 }, ...stair }] } }] } },
  digestTestContent, (fault) => { faults.push(fault); });
  return { state, faults };
}
const near = (measured: number, expected: number): boolean => Math.abs(measured - expected) <= 1e-9;

const UPPER = "yard/house/high/hall";
const LARGE = { ...HALL, outline: { ...HALL.outline, width: 8, depth: 7 } };
const winding = (z: number): IAutoMovieEnvironmentStair["run"] => ({
  type: "between", from: { x: 1, z: 1 }, to: { x: 5, z },
  over: [{ x: 6, z: 1 }, { x: 6, z: 5 }, { x: 2, z: 5 }, { x: 2, z }],
});

test("rejects a stair ending outside its named floor", () => {
  for (const x of [3, 5.6, 7, 3]) {
    const { state, faults } = built({ run: { type: "between", from: { x, z: 1 }, to: { x, z: 3 } } });
    assert.equal(state.links.length, x === 3 ? 2 : 0);
    assert.equal(state.portals.length, x === 3 ? 2 : 0);
    assert.equal(state.layers[0]!.elements.filter((e) => e.kind === "tread").length, 16);
    if (x === 3) assert.deepEqual(faults, []);
    else for (const side of ["from", "to"])
      assert.ok(faults.some((f) => f.segments.at(-1) === side));
  }
});

test("matches stair support to the cut in its layer", () => {
  for (const turned of [false, true, false]) {
    const { state, faults } = built({ headroom: 2, run: { type: "between", from: { x: 1, z: 1 }, to: { x: 5, z: 1 } } }, undefined, turned);
    assert.deepEqual(faults, []);
    const frames = new Map(state.layout.spaces.flatMap((s) => s.frame ? [[s.id, s.frame] as const] : []));
    const ground = environmentGround(state.patches, new Set([UPPER]), frames);
    assert.ok(ground({ spaceId: UPPER, x: 1.125, z: turned ? -1 : 1, below: turned ? -3 : 3 }));
    assert.equal(ground({ spaceId: UPPER, x: 2.125, z: turned ? -1 : 1, below: turned ? -3 : 3 }), null);
    assert.equal(state.links[0]!.sections.filter((s) => s.surfaceId !== null).length, 16);
    assert.equal(state.patches.filter((p) => p.support.spaceId.endsWith("/stairs/rise")).length, 16);
  }
});

test("checks the minimum going after splitting a flight", () => {
  for (const [split, minimumGoing, bad] of [[1.3, 0.39, 2], [2.7, 0.39, 1], [2, 0.4, 0], [1.3, 2.7 / 7, 0]] as const) {
    const { state, faults } = built({ steps: { count: 10, minimumGoing },
      run: { type: "between", from: { x: 0.5, z: 1 }, over: [{ x: 0.5 + split, z: 1 }], to: { x: 4.5, z: 1 } } });
    assert.equal(state.links.length, bad ? 0 : 2);
    assert.equal(state.layers[0]!.elements.filter((e) => e.kind === "tread").length, 10);
    if (bad) assert.match(faults[0]!.message, new RegExp("leg " + bad + ".*0.385.*short"));
    else assert.deepEqual(faults, []);
  }
});

test("keeps the slab island inside a winding stair", () => {
  for (const z of [1.6, 2.1, 1.6]) {
    const { state, faults } = built({ run: winding(z), thickness: 0.25 }, LARGE);
    assert.deepEqual(faults, []);
    const ground = environmentGround(state.patches, new Set([UPPER]));
    assert.ok(ground({ spaceId: UPPER, x: 4, z: 3 }));
    assert.equal(ground({ spaceId: UPPER, x: 5, z: 1 }), null);
    const floor = state.rooms.find((r) => r.spaceId === UPPER)!.faces.find((f) => f.kind === "floor")!;
    const removed = floor.openings.reduce((sum, o) => sum + measureFaceArea3d(o.outline, floor.normal), 0);
    // The return's outer mitre is at x = 1.6. Its overlap extends to x = 5.
    const overlap = (5 - 1.6) * Math.max(0, 1.4 - (z - 0.4));
    assert.ok(near(removed, (5 + 4 + 4 + 5 - z + 3) * 0.8 - overlap), String(removed));
  }
});

test("measures stair clearance at partially overlapping edges", () => {
  for (const z of [1.6, 1.8, 2.1, 1.6]) {
    const { state, faults } = built({ run: winding(z), headroom: 2.1, thickness: 0.25 }, LARGE);
    const step = state.patches.find((p) => p.support.surfaceId.endsWith("/step4"))!;
    assert.equal(state.links.length, 2);
    for (const { from, to } of state.links) {
      const route = planLinkRoute({ graph: { portals: state.portals, links: state.links }, from, to,
        body: { shapes: [{ id: "load", kind: "box", material: "wood", halfExtents: { x: 0.4, y: 1.05, z: 0.4 },
          transform: { position: { x: 0, y: 1.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
          contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.4, step: 0.2, gap: 0.2 } });
      assert.equal(route.success, z !== 1.6, JSON.stringify(route));
    }
    if (z === 1.6) {
      assert.equal(step.headroom, 1.8125);
      assert.ok(faults.some((f) => f.message.includes("step4")));
      for (const link of state.links) assert.ok(link.sections.some((s) => s.height! < 2.1));
    } else {
      assert.deepEqual(faults, []);
      assert.ok(step.headroom! >= 2.1);
    }
  }
});

test("a flight winds round three bends in even steps", () => {
  const { state, faults } = built({ run: { type: "between", from: { x: 2, z: 1 }, to: { x: 2, z: 1.5 },
    over: [{ x: 4, z: 1, radius: 0.9 }, { x: 4, z: 3, radius: 0.9 }, { x: 2, z: 3, radius: 0.9 }] } });
  assert.deepEqual(faults, []);
  const { sections } = state.links[0]!;
  assert.deepEqual(sections.map(({ kind }) => kind), Array<string>(16).fill("tread"));
  for (const [i, { points }] of sections.entries()) assert.ok(near(points.at(-1)!.y, 3 * (i + 1) / 16), String(i));
  for (let i = 1; i < sections.length; ++i) {
    const [a, b] = [sections[i - 1]!.points.at(-1)!, sections[i]!.points[0]!];
    assert.ok(near(a.x, b.x) && near(a.y, b.y) && near(a.z, b.z), String(i));
  }
  const [foot, head] = state.portals.filter(({ kind }) => kind === "stair").map(({ frame }) => frame.position);
  assert.ok(near(foot!.x, 2) && near(foot!.z, 1) && near(head!.x, 2) && near(head!.z, 1.5) && near(head!.y, 3));
});

test("each step of a flight keeps its own height, and steps that miss the climb are stretched alike", () => {
  const run = { type: "between", from: { x: 1, z: 1 }, to: { x: 5, z: 1 } } as const;
  const climbs = ({ state }: ReturnType<typeof built>): number[] => state.links[0]!.sections.map(({ points }) => points.at(-1)!.y - points[0]!.y);
  // Seventeen steps of 0.17 m and a last one of 0.11 m climb the 3 m between the floors.
  const rises: number[] = [...Array<number>(17).fill(0.17), 0.11];
  const uneven = built({ run, steps: { rises, maximumRiser: 0.17 } });
  assert.deepEqual(uneven.faults, []);
  const measured: number[] = climbs(uneven);
  assert.equal(measured.length, 18);
  for (const [i, climb] of measured.entries()) assert.ok(near(climb, rises[i]!), `${i}: ${climb}`);
  const short = built({ run, steps: { rises: [1, 0.5] } });
  assert.equal(short.faults.length, 1);
  const shortClimbs: number[] = climbs(short);
  assert.deepEqual(shortClimbs.map((climb) => near(climb, 2) ? 2 : near(climb, 1) ? 1 : climb), [2, 1]);
  assert.match(short.faults[0]!.message, /stretched alike/u);
  // A step without a height is none, so the count lays them alike.
  const flat = built({ run, steps: { rises: [1, 0], count: 4 } });
  assert.deepEqual([flat.faults.length, climbs(flat).length], [1, 4]);
});

test("a corner of a flight is a level landing", () => {
  const { state, faults } = built({ run: { type: "between", from: { x: 1, z: 1 }, to: { x: 4, z: 3 }, over: [{ x: 4, z: 1 }] } });
  assert.deepEqual(faults, []);
  const kinds = state.links[0]!.sections.map(({ kind }) => kind);
  assert.equal(kinds.filter((kind) => kind === "tread").length, 16);
  const at = kinds.indexOf("level");
  assert.deepEqual(kinds.slice(at, at + 3), ["level", "level", "tread"]);
});

test("a flight over itself keeps the room that its thickness leaves, and tells when it leaves none", () => {
  const over = [[4, 1], [4, 3], [2, 3], [2, 1], [4, 1]].map(([x, z]) => ({ x: x!, z: z!, radius: 0.9 }));
  const run = { type: "between", from: { x: 2.5, z: 1 }, to: { x: 4, z: 2.5 }, over } as const;
  const open = built({ run, thickness: 0.25 });
  assert.deepEqual(open.faults, []);
  const heights = open.state.links[0]!.sections.map(({ height }) => height!);
  assert.ok(Math.min(...heights) > 1.5 && Math.min(...heights) < 2.8 - 3 / 16);
  assert.equal(built({ run }).faults.length, 1);
});
