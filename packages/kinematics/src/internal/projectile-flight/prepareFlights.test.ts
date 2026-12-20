import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRelease } from "./IRelease";
import { prepareFlights } from "./prepareFlights";

const frame: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const row: Reader.IAction = {
  performer: "server", action: "serve", program: "serve", role: null, overlay: null,
  occurrence: { root: "serve", path: ["stroke"], iterations: [] },
  entry: 2, entryBase: null, exitBase: null, defaults: [], variations: [],
  interval: { start: 2, end: 4 }, decisive: 3, requested: undefined,
  instants: [{ name: "release", filmSecond: 3 }], events: [],
};
const direct: IRelease["props"] = {
  prop: "ball", sides: ["right"], time: "release",
  aim: { type: "velocity", velocity: { x: 2, y: 0, z: 0 } },
};

function place(props: IRelease["props"], close: number = 3) {
  let samples: number = 0;
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "match" },
    timing: {
      interval: { start: 0, end: 6 }, actions: [row], performers: ["server"],
      calls: [{ index: 0, ordinal: 2, action: "serve" }], events: [], cues: [], interactions: [], tracks: [],
      humans: [{ row, parts: [{ type: "custodyLaunch", props }] }],
    },
    performers: [], environment: undefined, simulations: [], groupContacts: [], forces: [],
    props: [{ id: "ball", points: {}, frame, held: { subject: "server", side: "right", site: "handle" } }],
  };
  const reader = preparePerformanceReader({
    actions: [row], events: [], cues: [], interactions: [], simulations: [],
    custody: [{ prop: "ball", carrier: "server", site: "gripRight", bone: "rightHand",
      interval: { start: 0, end: close }, moving: false, frame }],
    contacts: [{ performer: "server", action: "serve", part: "leftHand", counterpart: "ball",
      start: 2, end: close, kind: "grip", support: { kind: "prop", subject: "ball" } }],
  }, snapshot.timing.interval, ({ filmSecond }) => {
    samples++;
    return { success: true, value: {
      filmSecond, performers: [], shapes: [], flights: [], inHand: [], effects: [], groupContacts: [],
    } };
  }, undefined, {
    declarations: snapshot.props, sites: new Map(),
    carrier: (subject, site, instant) => subject === "server" && site === "gripRight" && instant.side === "left"
      ? { position: { x: instant.filmSecond, y: 2, z: 1 }, rotation: frame.rotation } : undefined,
  });
  return { result: prepareFlights(snapshot, reader), samples: () => samples };
}

test("a two-hand release retains one world frame and one film occurrence through arbitrary seeks", () => {
  const { result, samples } = place({ ...direct, sides: ["left", "right"] });
  assert.ok(result.success);
  const { launches, interactions, read } = result.value;
  assert.equal(launches.length, 1);
  assert.equal(interactions.length, 1);
  assert.equal(interactions[0]!.actionIndex, 2);
  assert.ok(nclose(interactions[0]!.filmSecond, 3, 0));
  assert.ok(nclose(launches[0]!.launch.time, 1, 0));
  assert.equal(read({ filmSecond: 3, side: "left" }).length, 0);
  assert.equal(read({ filmSecond: 2 }).length, 0);
  launches[0]!.launch.velocity.x = 42;
  const later = read({ filmSecond: 5 })[0]!.state;
  assert.ok(vclose(later.position, { x: 7, y: 2 - 2 * Gravity.STANDARD, z: 1 }, 1e-12));
  later.position.x = 11;
  assert.ok(vclose(read({ filmSecond: 3, side: "right" })[0]!.state.position, { x: 3, y: 2, z: 1 }, 0));
  assert.ok(nclose(read({ filmSecond: 5 })[0]!.state.position.x, 7, 0));
  assert.equal(samples(), 1);
});

test("a timed pass leads the arrival while the prop spins about its local axis", () => {
  const position = { x: 9, y: 4, z: -2 };
  const { result } = place({ ...direct,
    attitude: { kind: "spin", axis: { x: 0, y: 0, z: 1 }, rate: 90 },
    aim: { type: "target", target: { type: "world", transform: { ...frame, position } }, tolerance: 0, duration: 2 },
  });
  assert.ok(result.success);
  const state = result.value.read({ filmSecond: 5 })[0]!.state;
  assert.ok(vclose(state.position, position, 1e-12));
  assert.ok(qclose(state.rotation!, { x: 0, y: 0, z: 1, w: 0 }, 1e-12));
});

test("a missing handoff, unmeasured inheritance and pending scatter decline before flight", () => {
  const cases = [
    place(direct, 4),
    place({ ...direct, aim: { type: "inherit" } }),
    place({ ...direct, aim: { type: "angle", target: { type: "world", transform: frame }, elevation: 45 } }),
  ];
  for (const { result } of cases) {
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.producer, "motion.flight");
  }
});
