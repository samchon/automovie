import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { standWalker } from "../test/human-travel/standWalker";
import { readLocomote } from "./readLocomote";

type Props = Extract<IHumanAction.Part, { type: "stepLocomote" }>["props"];

const goal = { x: 0, y: 0, z: 4 };

function read(props: Partial<Props>, seconds?: number): ReturnType<typeof readLocomote> {
  return readLocomote({ type: "stepLocomote", props: { mode: "walk", start: "start", end: "end", path: [goal], ...props } }, standWalker(), seconds);
}
function route(...input: Parameters<typeof read>) {
  const result = read(...input);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return { ...result.value.part.props, fastest: result.value.fastest };
}

test("who moves backward or sideways keeps the entered heading", () => {
  for (const mode of ["backpedal", "shuffle"] as const) {
    const { facing, arrivalFacing } = route({ mode });
    assert.deepEqual([facing, arrivalFacing], ["entry", "entry"]);
  }
  assert.deepEqual([route({}).facing, route({}).arrivalFacing], [undefined, "path"]);
});

test("a run takes its speed from its window and flies", () => {
  // 4 m in 1 s on a 0.9 m leg: v^2 / (g h).
  const { pace } = route({ mode: "run" }, 1);
  assert.ok(pace && "froude" in pace && nclose(pace.froude, 16 / (9.80665 * 0.9), 1e-9));
  for (const seconds of [undefined, 1, 20]) {
    const { pace: own } = route({ mode: "run" }, seconds);
    assert.ok(own?.duty !== undefined && own.duty < 0.5);
  }
});

test("water and sand slow the walk with their depth, and a window may slow it further", () => {
  function speed(medium: Props["medium"]): number {
    const { pace, fastest } = route({ medium });
    assert.ok(fastest && pace && "froude" in pace);
    return Math.sqrt(pace.froude / 0.25);
  }
  assert.ok(nclose(speed([{ type: "water", depth: 0.36 }]), 1 / 2, 1e-12));
  assert.ok(nclose(speed([{ type: "sand", depth: 0.09 }]), 1 / 1.2, 1e-12));
  assert.equal(route({}).fastest, false);
});

test("a straight way starts at the root, and the places before the last lie on the way", () => {
  const { target } = route({ path: undefined, straight: { azimuth: 90, distance: 2 } });
  assert.ok("type" in target && target.type === "world" && vclose(target.transform.position, { x: 2, y: 0, z: 0 }, 1e-12));
  assert.equal(route({ path: [{ x: 0, y: 0, z: 1 }, goal] }).via?.length, 1);
});

test("a way of moving without a law is named", () => {
  for (const [props, field] of [[{ mode: "hop" }, "mode"], [{ entry: "moving" }, "entry"], [{ path: undefined }, "path"]] as const) {
    const refused = read(props);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors[0]!.segments, ["props", field]);
  }
});
