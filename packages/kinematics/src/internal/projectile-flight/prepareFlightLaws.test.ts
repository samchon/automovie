import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMotionFlightBounce as Bounce,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightPlane as Plane,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionProgram } from "../program/IMotionProgram";
import { executeProgram } from "../program/executeProgram";
import { prepareFlightLaws } from "./prepareFlightLaws";

const program: IMotionProgram = {
  id: "throw",
  parameters: [
    { type: "flightLaunch", name: "ball" },
    { type: "flightPlane", name: "floor" },
    { type: "flightBounce", name: "surface" },
  ],
  commands: [
    { type: "solve", id: "start", law: { type: "flightLaunch", launch: "ball" } },
    { type: "solve", id: "land", law: { type: "flightImpact", flight: "start", plane: "floor" } },
    { type: "solve", id: "rise", law: { type: "flightContinuation", impact: "land", bounce: "surface" } },
  ],
  children: [[], [], []],
  outputs: ["start", "land", "rise"],
};
const ball: Launch = {
  origin: { x: 0, y: 6, z: 0 }, velocity: { x: 7, y: 0, z: 0 },
  gravity: { x: 0, y: -10, z: 0 }, radius: 1, scope: { start: 4, end: 9 },
};
const floor: Plane = {
  id: "court", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 2, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
};
const surface: Bounce = { restitution: 0.5, friction: 1, gyration: 2 / 5 };

function solve(launch: Launch, plane: Plane, bounce?: Bounce): NonNullable<ReturnType<typeof executeProgram>["value"]> {
  const result = executeProgram(program, [
    { type: "flightLaunch", name: "ball", value: launch },
    { type: "flightPlane", name: "floor", value: plane },
    ...(bounce ? [{ type: "flightBounce" as const, name: "surface", value: bounce }] : []),
  ], { evaluate: prepareFlightLaws() });
  assert.ok(result.success);
  return result.value;
}

test("the return arc ends with the incoming rate and reads independently of seek order", () => {
  const [start, land, rise] = solve(ball, floor, surface);
  assert.ok(start?.type === "flightLaunch" && start.value.success);
  assert.ok(land?.type === "flightImpact" && land.value.success && land.value.value);
  assert.ok(rise?.type === "flightContinuation" && rise.value.success && rise.value.value);
  const flight = rise.value.value;
  assert.ok(nclose(land.value.value.time, 5, 0));
  assert.ok(vclose(land.value.value.point, { x: 7, y: 0, z: 0 }, 0));
  assert.ok(nclose(flight.interval.end, 6, 0));
  // A 2/5 solid sphere spends 2 m/s of the 7 m/s incident slip on spin.
  assert.ok(vclose(flight.at(9).velocity, { x: 5, y: -5, z: 0 }, 1e-12));
  assert.ok(vclose(flight.spin, { x: 0, y: 0, z: -5 }, 1e-12));
  assert.ok(nclose(flight.at(5.5).position.y, 2.25, 0));
  flight.after.velocity.y = 0;
  assert.ok(nclose(flight.at(4).velocity.y, 5, 0));
  assert.ok(nclose(start.value.value.at(5).velocity.y, -10, 0));
  assert.ok(vclose(start.value.value.at(0).position, ball.origin, 0));
});

test("impact uses the moving plane and caps sliding impulse by relative normal speed", () => {
  const [, land, rise] = solve({ ...ball, origin: { x: 0, y: 7, z: 0 } },
    { ...floor, velocity: { x: 0, y: 1, z: 0 } }, { ...surface, friction: 1 / 16 });
  assert.ok(land?.type === "flightImpact" && land.value.success && land.value.value);
  assert.ok(nclose(land.value.value.time, 5, 0));
  assert.ok(nclose(land.value.value.point.y, 1, 0));
  assert.ok(rise?.type === "flightContinuation" && rise.value.success && rise.value.value);
  assert.ok(nclose(rise.value.value.after.velocity.y, 6.5, 0));
  assert.ok(nclose(rise.value.value.after.velocity.x, 5.96875, 0));
});

test("a miss never reads bounce inputs, penetration and overflow retain their stage", () => {
  const [, miss, empty] = solve({ ...ball, scope: { start: 4, end: 5 - 4 * Number.EPSILON } }, floor);
  assert.ok(miss?.type === "flightImpact" && miss.value.success && miss.value.value === null);
  assert.ok(empty?.type === "flightContinuation" && empty.value.success && empty.value.value === null);
  for (const [launch, stage] of [
    [{ ...ball, radius: 7 }, "land"],
    [{ ...ball, velocity: { x: Number.MAX_VALUE, y: 0, z: 0 } }, "start"],
  ] as const) {
    const [, , failure] = solve(launch, floor);
    assert.ok(failure?.type === "flightContinuation" && !failure.value.success);
    assert.deepEqual(failure.value.errors[0]!.occurrence?.path, [stage]);
  }
});

test("separation at entry is followed through to terminal contact", () => {
  const [, land] = solve({ ...ball, origin: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 5, z: 0 },
    scope: { start: 4, end: 5 } }, floor, surface);
  assert.ok(land?.type === "flightImpact" && land.value.success && land.value.value);
  assert.ok(nclose(land.value.value.time, 5, 0));
  assert.ok(nclose(land.value.value.before.velocity.y, -5, 0));
});

test("a nested receive keeps its producer's moving plane and separates the two occurrence paths", () => {
  const receiver: IMotionProgram = {
    id: "return",
    parameters: [{ name: "hit", type: "flightImpact" }, { name: "pair", type: "flightBounce" }],
    commands: [
      { type: "receive", id: "incoming", input: "hit", kind: "flightImpact" },
      { type: "solve", id: "outgoing", law: { type: "flightContinuation", impact: "incoming", bounce: "pair" } },
    ],
    outputs: ["incoming", "outgoing"], children: [[], []],
  };
  const caller: IMotionProgram = {
    ...program, outputs: ["reflect"], children: [[], [], [receiver]],
    commands: [...program.commands.slice(0, 2), {
      type: "call", id: "reflect", definition: { type: "reference", target: "program", id: receiver.id },
      bindings: [{ type: "slot", slot: "land", target: "hit" }, { type: "input", source: "surface", target: "pair" }],
    }],
  };
  const result = executeProgram(caller, [
    { type: "flightLaunch", name: "ball", value: { ...ball, origin: { x: 0, y: 7, z: 0 } } },
    { type: "flightPlane", name: "floor", value: { ...floor, velocity: { x: 0, y: 1, z: 0 } } },
    { type: "flightBounce", name: "surface", value: surface },
  ], { evaluate: prepareFlightLaws() });
  assert.ok(result.success);
  const [hit, rise] = result.value;
  assert.ok(hit?.type === "flightImpact" && hit.value.success && hit.value.value);
  assert.ok(rise?.type === "flightContinuation" && rise.value.success && rise.value.value);
  assert.deepEqual(hit.occurrence.path, ["land"]);
  assert.deepEqual(rise.occurrence.path, ["reflect", "outgoing"]);
  assert.ok(nclose(rise.value.value.after.velocity.y, 6.5, 1e-12));
});
