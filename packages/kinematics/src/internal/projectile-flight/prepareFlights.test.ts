import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRelease } from "./IRelease";
import type { looseRelease } from "./looseRelease";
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

function place(props: IRelease["props"], close: number = 3, defaults: Reader.IAction["defaults"] = [], drag = false,
  loose?: Parameters<typeof looseRelease>[1],
  grip?: { carry: (filmSecond: number) => Frame; centre?: Frame["position"] },
  thrower?: Pick<IPerformanceSnapshot["performers"][number], "seed" | "profile">): {
  result: ReturnType<typeof prepareFlights>;
  samples: () => number;
} {
  let samples: number = 0;
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "match" },
    timing: {
      interval: { start: 0, end: 6 }, actions: [row], performers: ["server"],
      calls: [{ index: 0, ordinal: 2, action: "serve" }], events: [], cues: [], interactions: [], tracks: [],
      humans: [{ row: { ...row, defaults }, parts: [loose ? { type: "custodyLoose", props: loose }
        : { type: "custodyLaunch", props }] }],
    },
    performers: thrower ? [{ id: "server", source: { type: "placement", path: ["server"], iterations: [] }, ...thrower }] : [],
    environment: undefined, simulations: [], groupContacts: [], forces: [],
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
    function actor(id: string, x: number): Reader.ISubject {
      return {
        id, root: { rotation: frame.rotation, position: { x, y: 1, z: 0 } }, motion: null, placement: null,
        bones: null, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
        travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
      };
    }
    return { success: true, value: {
      filmSecond, performers: [actor("server", 0), actor("runner", 2 * filmSecond)],
      shapes: [], flights: [], inHand: [], effects: [], groupContacts: [],
    } };
  }, undefined, {
    declarations: snapshot.props, sites: new Map([["ball", new Map([
      ["tail", frame], ["tip", { ...frame, position: { x: 0, y: 0, z: 2 } }],
    ])]]),
    bodies: drag ? new Map([["ball", { body: {
      mass: 1, centerOfMass: frame.position, drag: { coefficient: 1, area: 0.1 },
    }, sphere: { centre: frame.position, radius: 0.1 } }]])
      : grip?.centre ? new Map([["ball", { body: { mass: 1, centerOfMass: grip.centre } }]]) : undefined,
    carrier: (subject, site, instant) => {
      if (subject !== "server" || site !== "gripRight") return undefined;
      if (grip) return grip.carry(instant.filmSecond);
      return loose || instant.side === "left"
        ? { position: { x: instant.filmSecond, y: 2, z: 1 }, rotation: frame.rotation } : undefined;
    },
  });
  return { result: prepareFlights(snapshot, reader), samples: () => samples };
}

test("a loose prop inherits the moving grip and leaves along its measured axis", () => {
  const props = { prop: "ball", time: "release", speed: 4, side: "right" } as const;
  for (const line of [{ from: "tail", to: "tip" }, { line: { type: "own", from: "tail", to: "tip" } }] as const) {
    const { result } = place(direct, 3, [], false, { ...props, ...line });
    assert.ok(result.success);
    assert.ok(vclose(result.value.interactions[0]!.velocity!, { x: 1, y: 0, z: 4 }, 0));
    assert.equal(result.value.read({ filmSecond: 3, side: "left" }).length, 0);
    assert.ok(vclose(result.value.read({ filmSecond: 4 })[0]!.state.position,
      { x: 4, y: 2 - Gravity.STANDARD / 2, z: 5 }, 0));
  }
  for (const to of ["tail", "absent"])
    assert.ok(!place(direct, 3, [], false, { ...props, from: "tail", to }).result.success);
});

test("retained drag slows a free throw and an aim against it still arrives", () => {
  const { result } = place(direct, 3, [], true);
  assert.ok(result.success);
  const hit = result.value.read({ filmSecond: 4 })[0]!.state;
  assert.ok(hit.position.x > 3 && hit.position.x < 5 && hit.velocity.x > 0 && hit.velocity.x < 2);
  const receipt = result.value.releases.get(result.value.interactions[0]!.id);
  assert.ok(receipt?.dragSpeedBound && receipt.dragSpeedBound >= 2);
  const aimed = place({ ...direct,
    aim: { type: "target", duration: 1, tolerance: 0, target: { type: "world", transform: frame } },
  }, 3, [], true);
  assert.ok(aimed.result.success);
  // The correction stops within the refinement of a drawn frame, one millimetre.
  assert.ok(vclose(aimed.result.value.read({ filmSecond: 4 })[0]!.state.position, frame.position, 1e-3));
});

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

test("a timed pass leads a moving root while the prop spins about its local axis", () => {
  const { result, samples } = place({ ...direct,
    attitude: { kind: "spin", axis: { x: 0, y: 0, z: 1 }, rate: 90 },
    aim: { type: "target", target: { type: "root", entity: "runner" }, tolerance: 0, duration: 2 },
  });
  assert.ok(result.success);
  const state = result.value.read({ filmSecond: 5 })[0]!.state;
  assert.ok(vclose(state.position, { x: 10, y: 1, z: 0 }, 1e-12));
  assert.ok(qclose(state.rotation!, { x: 0, y: 0, z: 1, w: 0 }, 1e-12));
  assert.equal(samples(), 2);
});

test("an authored velocity in the launch frame rotates once and includes no extra carrier impulse", () => {
  const { result, samples } = place({ ...direct, aim: {
    type: "velocity", velocity: { x: 3, y: 0, z: 0 },
    frame: { type: "world", transform: { position: frame.position, rotation: { x: 0, y: 1, z: 0, w: 0 } } },
  } });
  assert.ok(result.success);
  const state = result.value.read({ filmSecond: 3 })[0]!.state;
  assert.ok(vclose(state.velocity, { x: -3, y: 0, z: 0 }, 1e-12));
  assert.equal(result.value.interactions[0]!.impulse, null);
  assert.equal(samples(), 1);
});

test("a dropped prop keeps the grip's velocity and turns about its own mass centre", () => {
  // The grip moves at 1 m/s along +X, turns a quarter revolution a second about
  // +Z and passes the identity at the release. The mass sits 0.5 m along +X.
  const turn = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const rate = Math.PI / 2, centre = { x: 0.5, y: 0, z: 0 };
  const carry = (filmSecond: number): Frame => ({
    position: { x: filmSecond, y: 2, z: 1 }, rotation: turn(90 * (filmSecond - 3)),
  });
  const inherit: IRelease["props"] = { ...direct, aim: { type: "inherit" } };
  const { result } = place(inherit, 3, [], false, undefined, { carry, centre });
  assert.ok(result.success);
  // Every material point leaves with v + omega x r.
  assert.ok(vclose(result.value.interactions[0]!.velocity!, { x: 1, y: rate * 0.5, z: 0 }, 1e-9));
  for (const after of [2, 0, 0.5]) {
    const { position, rotation } = result.value.read({ filmSecond: 3 + after })[0]!.state;
    assert.ok(qclose(rotation!, turn(90 * after), 1e-9));
    const mass = V.add(position, Q.rotateVector(rotation!, centre));
    assert.ok(vclose(mass, { x: 3.5 + after,
      y: 2 + rate * 0.5 * after - Gravity.STANDARD * after ** 2 / 2, z: 1 }, 1e-8));
  }
  const still = place(inherit, 3, [], false, undefined, { carry: () => frame });
  assert.ok(still.result.success);
  assert.ok(vclose(still.result.value.read({ filmSecond: 4 })[0]!.state.position,
    { x: 0, y: -Gravity.STANDARD / 2, z: 0 }, 1e-12));
});

test("a missing handoff, an unobserved carry and an unmeasured target decline before flight", () => {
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

test("a pass without an authored radius takes a sourced one and otherwise the film's own contact distance", () => {
  const pass: IRelease["props"] = { ...direct,
    aim: { type: "target", duration: 1, target: { type: "world", transform: frame } } };
  const use: Reader.IAction["defaults"][number] = {
    key: "contact.touch", unit: "m", value: 0, overridden: false,
    source: { type: "derived", formula: "Target radius minus equal ball radius", from: [] },
  };
  for (const invalid of [
    { ...use, unit: "s" },
    { ...use, source: { type: "provisional", missing: "distance" } },
    { ...use, source: { type: "cited", citation: " " } },
  ] as const) {
    const { result } = place(pass, 3, [invalid]);
    assert.ok(!result.success);
  }
  // Without a seed the thrower hits the point, however wide the target is.
  for (const value of [0, 1]) {
    const { result } = place(pass, 3, [{ ...use, value }]);
    assert.ok(result.success);
    assert.ok(vclose(result.value.read({ filmSecond: 4 })[0]!.state.position, frame.position, 1e-12));
  }
  const seeded = place(pass, 3, [], false, undefined, undefined,
    { seed: "a", profile: { proficiency: { type: "level", level: "novice" } } }).result;
  assert.ok(seeded.success);
  const miss = V.length(V.subtract(seeded.value.read({ filmSecond: 4 })[0]!.state.position, frame.position));
  assert.ok(miss > 0 && miss <= Film.FILM_SITE * (1 + 1e-9));
});

test("a seeded thrower misses inside the target by the same way every time", () => {
  const pass: IRelease["props"] = { ...direct,
    aim: { type: "target", duration: 1, tolerance: 0.01, target: { type: "world", transform: frame } } };
  const arrive = (seed: string): Frame["position"] => {
    const { result } = place(pass, 3, [], false, undefined, undefined,
      { seed, profile: { proficiency: { type: "level", level: "novice" } } });
    assert.ok(result.success);
    return result.value.read({ filmSecond: 4 })[0]!.state.position;
  };
  const miss = V.length(arrive("a"));
  assert.ok(miss > 0 && miss <= 0.01 * (1 + 1e-9));
  assert.deepEqual(arrive("a"), arrive("a"));
  assert.notDeepEqual(arrive("b"), arrive("a"));
});

test("two timed returns meet the socket on the left and restore custody on the right", () => {
  // The hand may take the ball where it left it, or walk on beside it. The
  // surface is the ground of the feet, or a level frame that the push names.
  for (const { step, surface } of [{ step: 0 }, { step: 0.25 }, { step: 0, surface: 0.25 }, { step: 0.25, surface: 0.25 }])
    returns(step, surface);
});

function returns(step: number, surface: number | undefined): void {
  const named = surface === undefined ? {} : { surface: { type: "world" as const, transform: { ...frame,
    position: { x: 0, y: surface, z: 0 } } } };
  const action: Reader.IAction = { ...row, instants: ["send", "take", "again", "held"].map((name, index) =>
    ({ name, filmSecond: 2.25 + index / 2 })) };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "returns" },
    timing: {
      interval: { start: 0, end: 6 }, actions: [action], performers: ["server"],
      calls: [{ index: 0, ordinal: 2, action: "serve" }], events: [], cues: [], interactions: [], tracks: [],
      humans: [{ row: action, parts: [
        { type: "custodyLaunch", props: { ...direct, time: "send", aim: { type: "rebound", time: "take", ...named } } },
        { type: "custodyLaunch", props: { ...direct, time: "again", start: "take", aim: { type: "rebound", time: "held", ...named } } },
      ] }],
    },
    performers: [], environment: undefined, simulations: [], groupContacts: [], forces: [],
    props: [{ id: "ball", points: {}, frame, held: { subject: "server", side: "right", site: "handle" } }],
  };
  // The hand moves on by one step during each flight and rests while it holds.
  const hand = (filmSecond: number): Frame["position"] => {
    const flown = Math.max(0, Math.min(1, 2 * (filmSecond - 2.25))) + Math.max(0, Math.min(1, 2 * (filmSecond - 3.25)));
    return { x: 1 + step * flown, y: 1.25, z: 2 };
  };
  const reader = preparePerformanceReader({
    actions: [action], events: [], cues: [], interactions: [], simulations: [],
    custody: [{ start: 0, end: 2.25 }, { start: 2.75, end: 3.25 }, { start: 3.75, end: 6 }]
      .map((interval) => ({ prop: "ball", carrier: "server", site: "gripRight", bone: "rightHand" as const,
        interval, moving: false, frame })),
    contacts: [{ performer: "server", action: "serve", part: "leftFoot", counterpart: null,
      start: 2, end: 4, kind: "bear", support: { kind: "ground", height: 0.25 } }],
  }, snapshot.timing.interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [{ id: "server", root: frame, motion: null, placement: null,
      bones: null, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
      travel: [], layers: [], coverage: null, surfaces: [], bindings: [] }],
    shapes: [], flights: [], inHand: [], effects: [], groupContacts: [],
  } }), undefined, {
    declarations: snapshot.props, sites: new Map([["ball", new Map([["handle", frame]])]]),
    bodies: new Map([["ball", { body: { mass: 1, centerOfMass: frame.position, restitution: 1 },
      sphere: { centre: frame.position, radius: 0.125, tangentialFriction: 0.5 },
      inertia: () => ({ success: true, value: 2 / 5 }) }]]),
    carrier: (_id, _site, { filmSecond }) => ({ position: hand(filmSecond), rotation: frame.rotation }),
  });
  const result = prepareFlights(snapshot, reader);
  assert.ok(result.success);
  assert.deepEqual(result.value.interactions.map(({ kind }) => kind), ["release", "contact", "release", "contact"]);
  for (const filmSecond of [3.75, 2.75, 3.75]) {
    assert.equal(result.value.read({ filmSecond, side: "right" }).length, 0);
    const arrival = result.value.read({ filmSecond, side: "left" });
    assert.equal(arrival.length, 1);
    // A sideways return also divides by the share of speed that rubbing leaves.
    assert.ok(vclose(arrival[0]!.state.position, hand(filmSecond), step ? 1e-12 : 64 * Number.EPSILON));
    assert.ok(arrival[0]!.state.velocity.y > 0);
    const impact = result.value.read({ filmSecond: filmSecond - 0.25 });
    assert.ok(nclose(impact[0]!.state.position.y, 0.375, 32 * Number.EPSILON));
  }
}
