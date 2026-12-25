import type { IAutoMovieEnvironmentStair } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentLayout } from "./environmentLayout";

const HALL = { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } } as const;

/** Two storeys of one room, three metres apart, with one flight of 16 steps. */
function built(stair: Pick<IAutoMovieEnvironmentStair, "run"> & Partial<IAutoMovieEnvironmentStair>): { state: IEnvironmentState; faults: EnvironmentFault[] } {
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
    { type: "place", id: "house", place: {}, content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
      levels: [{ id: "low", height: 2.8, rooms: [HALL] }, { id: "high", height: 3, rooms: [HALL] }],
      stairs: [{ id: "rise", from: { level: "low", room: "hall" }, to: { level: "high", room: "hall" }, width: 0.8, steps: { count: 16 }, ...stair }] } }] } },
  digestTestContent, (fault) => { faults.push(fault); });
  return { state, faults };
}
const near = (measured: number, expected: number): boolean => Math.abs(measured - expected) <= 1e-9;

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
  assert.deepEqual(climbs(short).map((climb) => near(climb, 2) || near(climb, 1)), [true, true]);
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
