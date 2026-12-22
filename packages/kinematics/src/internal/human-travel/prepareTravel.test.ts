import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { prepareTravel } from "./prepareTravel";

type Input = Parameters<typeof prepareTravel>[0];

const ENTRY: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: Q.identity() };
const PART: ITravelRequest["part"] = { type: "travel", props: { start: "start", end: "end", arrivalFacing: "path",
  target: { type: "world", transform: { ...ENTRY, position: { x: 1, y: 0, z: 3 } } } } };
const CALL: IPerformanceCall = { stance: (_: string, root: IAutoMovieRigidTransform) => standWalker(root) } as Partial<IPerformanceCall> as IPerformanceCall;

function prepare(rest: Partial<Input> = {}): ReturnType<typeof prepareTravel> {
  return prepareTravel({ part: PART, performer: "a", entry: ENTRY, start: 0, cues: [], call: CALL, ...rest });
}

test("a route is planned from the entered place and fills its window", () => {
  const prepared = prepare({ window: { from: 1, until: 5 } });
  assert.ok(prepared.success);
  const { route, travel } = prepared.value;
  assert.equal(route, PART);
  assert.equal(travel.seconds, 4);
  assert.ok(vclose(travel.entry.position, ENTRY.position, 1e-12) && vclose(travel.exit.position, { x: 1, y: 0, z: 3 }, 1e-9));
});

test("a locomotion over given places is walked as a route", () => {
  const prepared = prepare({ part: { type: "stepLocomote", props: { mode: "walk", start: "start", end: "end", path: [{ x: 1, y: 0, z: 4 }] } } });
  assert.ok(prepared.success);
  assert.equal(prepared.value.route.type, "travel");
  assert.ok(nclose(prepared.value.travel.exit.position.z, 4, 1e-9));
});

test("the variation of the steps follows its seed alone", () => {
  function lands(seed?: string): number[] {
    const prepared = prepare({ seed });
    assert.ok(prepared.success);
    // A gait that states no scatter varies the seconds of its steps, and not their places.
    return prepared.value.travel.footfalls.map(({ time }) => time);
  }
  assert.deepEqual(lands("one"), lands("one"));
  assert.notDeepEqual(lands("one"), lands("two"));
  assert.notDeepEqual(lands("one"), lands());
});

test("a route without a place, a body or an ordered window names what it misses", () => {
  function kind(rest: Partial<Input>): string {
    const prepared = prepare(rest);
    assert.ok(!prepared.success);
    return prepared.errors[0]!.kind;
  }
  assert.equal(kind({ entry: undefined }), "reference");
  assert.equal(kind({ call: undefined }), "reference");
  assert.equal(kind({ window: { from: 3, until: 2.5 } }), "timing");
});
