import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedMass, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { frameMotion } from "../frame-moving/frameMotion";
import { playSteps } from "../leg-solving/playSteps";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMassStretch } from "./IMassStretch";
import { wantDepartures } from "./wantDepartures";

const TOLERANCE = 1e-3;
const [HEIGHT, HALF, APART] = [0.52, 0.2, 0.3];
const [OFF, MEETS, PARTS, ON, END] = [0.65, 0.85, 0.9, 1.05, 1.55];

test.each([
  { name: "x", masses: [40, 40] }, { name: "x", masses: [40, 120] }, { name: "z", masses: [120, 40] },
] as const)("two masses of $masses kg that stand apart along $name hold together in the air without a push", ({ name, masses }): void => {
  // 0.1 m is left between what touches, and the common centre stays.
  const gap: number = 0.1;
  const [one, two] = masses;
  const ways: readonly number[] = [gap * two / (one + two), -gap * one / (one + two)];
  const { groups } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: masses.map((mass, body) => jump(body, mass, name, body * APART, [
      [MEETS, body * APART + ways[body]!], [PARTS, body * APART + ways[body]!],
    ])),
  }).value;
  const apart = (second: number): number => at(groups[1]!.masses, name, second) - at(groups[0]!.masses, name, second);
  for (const second of [OFF, MEETS, 0.875, PARTS, ON])
    near(apart(second), APART - gap, TOLERANCE, `apart at ${second} s`);
  for (const { missed } of groups) assert.ok(missed.every((one) => one <= TOLERANCE), String(missed));
});

test("a flight that goes with something leaves where its straight way begins", (): void => {
  const { masses, missed } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    // At 0.1 m/s the feet that land at 0.12 m can still stop the mass within their 0.2 m.
    groups: [jump(0, 40, "x", 0, [[MEETS, 0.1], [PARTS, 0.105]])],
  }).value.groups[0]!;
  assert.ok(missed.every((one) => one <= TOLERANCE), String(missed));
  near(at(masses, "x", OFF), 0.08, TOLERANCE, "departure");
});

test.each([-1, 1])("a turning contact projects the known flight height before fitting departure %i", (sign) => {
  const group = jump(0, 40, "x", 0, []);
  const flight = [MEETS, PARTS].map((second, statement) => {
    const x = sign * (0.08 + (second - OFF) * 0.1);
    const y = HEIGHT + (9.81 * (second - OFF) * (ON - second)) / 2;
    const direction = { x: 0.8, y: statement === 0 ? -0.6 : 0.6, z: 0 };
    return {
      second, statement, rank: 1, weight: 1,
      along: [{ direction, place: direction.x * x + direction.y * y }],
    };
  });
  const { masses, missed } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: [{ ...group, wishes: [...group.wishes, ...flight] }],
  }).value.groups[0]!;
  near(at(masses, "x", OFF), 0.08 * sign, TOLERANCE, "departure");
  assert.ok(missed.every((one) => one <= TOLERANCE), String(missed));
});

test("a place alone is met, and two beyond the feet are neared as far as these bear", (): void => {
  const leaves = (places: readonly (readonly [number, number])[]) => {
    const { masses, missed } = AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
      groups: [jump(0, 40, "x", 0, places)],
    }).value.groups[0]!;
    return { from: at(masses, "x", OFF), missed: Math.max(...missed.slice(0, places.length)) };
  };
  const alone: number = leaves([[MEETS, 0.1]]).missed;
  assert.ok(alone <= TOLERANCE, String(alone));
  const beyond = leaves([[MEETS, 0.5], [PARTS, 0.5]]);
  assert.ok(beyond.from > HALF / 2 && beyond.from <= HALF + TOLERANCE, String(beyond.from));
  assert.ok(beyond.missed > TOLERANCE, "what the feet do not bear stays missed");
});

test("a crouched jump meets both ends of a lasting flight contact within tolerance", (): void => {
  // Exact Social chestBump geometry: crouch at 0.4 s (x = 0, y = 0.4), takeoff at 0.65 s,
  // lasting airborne contact at 0.85..0.90 s at x = 0.05 m (APART = 0.30, gap = 0.10, equal masses),
  // landing at 1.05 s, end at 1.55 s, support half-width 0.13 m (walker hips ±0.10 + sole 0.03).
  const footHalf = 0.13;
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = [{
    at: {
      relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
        x: x! * footHalf, y: 0, z: z! * footHalf,
      })),
    },
    moves: null,
  }];
  const { masses, missed } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: [{
      bodies: Int32Array.of(0),
      end: null,
      start: { centre: { x: 0, y: HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      wishes: [
        // Crouch low at 0.4 s: x = 0, y = 0.4
        { statement: 0, second: 0.4, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0 }, { direction: { x: 0, y: 1, z: 0 }, place: 0.4 }] },
        { statement: -1, second: OFF, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
        // Lasting flight contact at 0.85 and 0.90 s at x = 0.05
        { statement: 1, second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] },
        { statement: 2, second: PARTS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] },
        { statement: -1, second: ON, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
      ],
      phases: [[0, OFF], [OFF, ON], [ON, END]].map(([start, end], phase) => ({
        mass: 20, applied: [], inner: null, phase, interval: { start: start!, end: end! }, contacts: phase === 1 ? [] : contacts,
      })),
    }],
  }).value.groups[0]!;
  near(at(masses, "x", OFF), 0.05, TOLERANCE, "takeoff x");
  near(at(masses, "x", MEETS), 0.05, TOLERANCE, "meets x");
  near(at(masses, "x", PARTS), 0.05, TOLERANCE, "parts x");
  assert.ok(missed[2]! <= TOLERANCE && missed[3]! <= TOLERANCE, `flight misses: ${Array.from(missed)}`);
});

test("near-parallel directions are not merged and stay invariant under common world translation", (): void => {
  const angle: number = 0.001;
  const c: number = AutoMovieGeometryMath.cos(angle);
  const s: number = AutoMovieGeometryMath.sin(angle);
  const a = { x: 1, y: 0, z: 0 };
  const b = { x: c, y: 0, z: s };
  const zAxis = { x: 0, y: 0, z: 1 };
  const runAt = (zShift: number) => {
    const zPos: number = 10 + zShift;
    const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = [{
      at: {
        relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
          x: x! * HALF, y: 0, z: zPos + z! * HALF,
        })),
      },
      moves: null,
    }];
    const res = AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
      groups: [{
        bodies: Int32Array.of(0), end: null,
        start: { centre: { x: 0, y: HEIGHT, z: zPos }, velocity: { x: 0, y: 0, z: 0 } },
        wishes: [
          { statement: 0, second: MEETS, rank: 1, weight: 1, along: [{ direction: a, place: 0 }, { direction: zAxis, place: zPos }] },
          { statement: 1, second: PARTS, rank: 1, weight: 1, along: [{ direction: b, place: zPos * s }, { direction: zAxis, place: zPos }] },
          { statement: -1, second: OFF, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
          { statement: -1, second: ON, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
        ],
        phases: [[0, OFF], [OFF, ON], [ON, END]].map(([start, end], phase) => ({
          mass: 40, applied: [], inner: null, phase, interval: { start: start!, end: end! }, contacts: phase === 1 ? [] : contacts,
        })),
      }],
    });
    return res;
  };
  const far = runAt(0);
  const origin = runAt(-10);
  assert.equal(far.success, true);
  assert.equal(origin.success, true);
  assert.deepEqual(far.warnings ?? [], origin.warnings ?? []);
  near(at(far.value.groups[0]!.masses, "x", OFF), 0, TOLERANCE, "far takeoff x stays 0");
  near(at(origin.value.groups[0]!.masses, "x", OFF), 0, TOLERANCE, "origin takeoff x stays 0");
  for (let i: number = 0; i < far.value.groups[0]!.missed.length; ++i)
    near(far.value.groups[0]!.missed[i]!, origin.value.groups[0]!.missed[i]!, 1e-9, `miss ${i}`);

  // Control: exact opposite collinear directions (1,0,0) and (-1,0,0) still synthesize departure.
  const opposite = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: [{
      ...jump(0, 40, "x", 0, []),
      wishes: [
        { statement: 0, second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.1 }] },
        { statement: 1, second: PARTS, rank: 1, weight: 1, along: [{ direction: { x: -1, y: 0, z: 0 }, place: -0.105 }] },
        { statement: -1, second: OFF, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
        { statement: -1, second: ON, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
      ],
    }],
  }).value.groups[0]!;
  near(at(opposite.masses, "x", OFF), 0.08, TOLERANCE, "opposite collinear departure");
});

test("equal-rank conflicting horizontal wishes produce order-independent departures", (): void => {
  const build = (swapped: boolean) => {
    const pair: readonly AutoMovieKinematicsMassMovement.IWish[] = [
      { statement: 0, second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.02 }] },
      { statement: 1, second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.10 }] },
    ];
    const wishes: readonly AutoMovieKinematicsMassMovement.IWish[] = [
      ...(swapped ? [pair[1]!, pair[0]!] : [pair[0]!, pair[1]!]),
      { statement: 2, second: PARTS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.08 }] },
      { statement: -1, second: OFF, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
      { statement: -1, second: ON, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
    ];
    return AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
      groups: [{ ...jump(0, 40, "x", 0, []), wishes }],
    }).value.groups[0]!;
  };
  const first = build(false);
  const second = build(true);
  for (const t of [OFF, MEETS, PARTS, ON])
    near(at(first.masses, "x", t), at(second.masses, "x", t), 1e-12, `x at ${t} s`);
  assert.deepEqual(Array.from(first.missed).sort((a, b) => a - b), Array.from(second.missed).sort((a, b) => a - b));
});

test.each([32, 64, 128])("a contact at %i ulps from an axis keeps its flight and its projected speed", (ulps) => {
  const slope = ulps * Number.EPSILON;
  const stretches: IMassStretch[] = [0, 1].map((phase) => ({
    begin: phase, end: phase + 1, holders: [], pushes: [], joins: [], law: phase ? "free" : "borne",
    source: {
      phase, interval: { start: phase, end: phase + 1 }, mass: 40, contacts: [], inner: null, applied: [],
    },
  }));
  const heights = [1, 2].map((second) => ({
    second, rank: 1, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: second }],
  }));
  const wishes = [0.25, 0.75].map((dt) => {
    const y = 1 + dt + 4 * dt * (1 - dt);
    const velocity = 1 + 4 * (1 - 2 * dt);
    return {
      second: 1 + dt, rank: 1, weight: 1,
      along: [{ direction: { x: 1, y: slope, z: 0 }, place: 2 + dt + slope * y, rate: 1 + slope * velocity }],
    };
  });
  const { departures, wants } = wantDepartures({ base: null, stretches, wants: [...wishes, ...heights] }, 1e-12, 8);
  assert.equal(departures.length, 1);
  assert.equal(departures[0]!.along[0]!.place, 2);
  for (const [index, dt] of [0.25, 0.75].entries()) {
    const row = wants[index]!.along[0]!;
    assert.equal(row.place, 2 + dt);
    assert.equal(row.direction.y, 0);
    assert.equal(row.rate, 1);
  }
  const level = wishes.map(({ second }, i) => ({
    second, rank: 1, weight: 1,
    along: [{ direction: { x: i ? -slope : 0, y: 0, z: 1 }, place: 2 + second - 1 }],
  }));
  const group = wantDepartures({ base: null, stretches, wants: level }, 1e-12, 8);
  assert.equal(group.departures.length, ulps <= 64 ? 1 : 0);
  if (ulps <= 64) {
    const { direction, place } = group.departures[0]!.along[0]!;
    assert.equal(direction.z * place, 2);
  }
});

test.each([32, 64])("each of %i flights visits only its own wishes after ordering", (count) => {
  let reads = 0;
  const stretches: IMassStretch[] = [];
  const wants = [];
  for (let i = 0; i < count; ++i) {
    for (const phase of [0, 1]) {
      const begin = i * 2 + phase;
      const end = begin + 1;
      stretches.push({
        begin, end, law: phase === 0 ? "borne" : "free", holders: [], pushes: [], joins: [],
        source: { mass: 40, phase, interval: { start: begin, end }, contacts: [], inner: null, applied: [] },
      });
    }
    for (const dt of [0.25, 0.75]) {
      const time = 2 * i + 1 + dt;
      wants.push({
        get second() { ++reads; return time; },
        rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: i + dt }],
      });
    }
  }
  const { departures } = wantDepartures({ base: null, wants: wants.reverse(), stretches }, 1e-12, 9.81);
  assert.equal(departures.length, count);
  for (const [i, row] of departures.entries()) {
    assert.equal(row.second, i * 2 + 1);
    assert.equal(row.along[0]!.place, i);
  }
  // One time read per wish, followed by a bounded number at each end and inside the flight.
  assert.ok(reads <= 6 * wants.length, `${reads} time reads for ${count} flights`);
});

test("airborne holders, impulses and applied forces break isolated-flight departure synthesis", (): void => {
  const stretch = (
    begin: number,
    end: number,
    law: "borne" | "free",
    more: Partial<Pick<IMassStretch, "holders" | "pushes"> & Pick<IMassStretch["source"], "applied">> = {},
  ): IMassStretch => ({
    begin, end, law,
    holders: more.holders ?? [],
    joins: [],
    pushes: more.pushes ?? [],
    source: {
      mass: 40, phase: 0, interval: { start: begin, end }, contacts: [], inner: null,
      applied: more.applied ?? [],
    },
  });
  const wants = [
    { second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.1 }] },
    { second: PARTS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.15 }] },
  ];
  const { departures } = wantDepartures({
    base: null,
    wants,
    stretches: [
      stretch(0, OFF, "borne"),
      stretch(OFF, ON, "free"),
      stretch(ON, END, "borne"),
    ],
  }, 1e-12, 9.81);
  assert.equal(departures.length, 1);
  assert.equal(departures[0]!.second, OFF);
  near(departures[0]!.along[0]!.place, -0.1, 1e-12, "isolated takeoff x");
  // Airborne holder active throughout flight => not isolated, no departure synthesized.
  assert.deepEqual(
    wantDepartures({ base: null, wants, stretches: [stretch(0, OFF, "borne"), stretch(OFF, ON, "free", { holders: [1] }), stretch(ON, END, "borne")] }, 1e-12, 9.81).departures,
    [],
  );
  // Staggered holder release before MEETS leaves only post-release segment free; takeoff stretch was held => no departure.
  assert.deepEqual(
    wantDepartures({ base: null, wants, stretches: [stretch(0, OFF, "borne"), stretch(OFF, 0.75, "free", { holders: [1] }), stretch(0.75, ON, "free"), stretch(ON, END, "borne")] }, 1e-12, 9.81).departures,
    [],
  );
  // Mid-flight impulse between MEETS and PARTS splits the free flight so neither side has two wishes.
  assert.deepEqual(
    wantDepartures({ base: null, wants, stretches: [
      stretch(0, OFF, "borne"), stretch(OFF, 0.875, "free"),
      stretch(0.875, ON, "free", { pushes: [{ statement: 0, impulse: { x: 5, y: 0, z: 0 }, at: TRIAL_ORIGIN.position }] }),
      stretch(ON, END, "borne"),
    ] }, 1e-12, 9.81).departures,
    [],
  );
  // Applied external force during flight prevents isolated departure synthesis.
  assert.deepEqual(
    wantDepartures({ base: null, wants, stretches: [
      stretch(0, OFF, "borne"),
      stretch(OFF, ON, "free", { applied: [{
        statement: 0, moment: null,
        force: { kind: "place", width: 3, times: Float64Array.of(OFF, ON),
          coefficients: Float64Array.of(5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
      }] }),
      stretch(ON, END, "borne"),
    ] }, 1e-12, 9.81).departures,
    [],
  );
});

test("composed staging carries both ends of an airborne contact from the relation to mass wishes", (): void => {
  const floor = createBlockRig({
    id: "floor", half: { x: 2, y: 0.1, z: 2 }, mass: null,
    sites: [{
      id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } },
      patch: { x: 2, z: 2 },
    }],
  });
  const jumper = (id: string) => {
    const body = createBlockRig({
      id: `${id}Torso`, half: { x: 0.15, y: 0.25, z: 0.15 }, mass: 38,
      sites: [
        { id: "front", frame: { ...TRIAL_ORIGIN, position: { x: 0.15, y: 0, z: 0 } } },
        { id: "back", frame: { ...TRIAL_ORIGIN, position: { x: -0.15, y: 0, z: 0 } } },
      ],
    });
    const foot = createBlockRig({
      id: `${id}Foot`, half: { x: 0.2, y: 0.02, z: 0.2 }, mass: 2,
      sites: [{
        id: "sole", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.02, z: 0 } },
        patch: { x: 0.2, z: 0.2 },
      }],
    });
    return {
      ...body, id,
      links: [...body.links, ...foot.links],
      joints: [{
        id: "leg", parent: `${id}TorsoBody`, child: `${id}FootBody`,
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.25, z: 0 } },
        motion: {
          type: "axes" as const,
          axes: [
            { id: "shift", motion: "slide" as const, direction: { x: 1, y: 0, z: 0 }, range: { least: -0.2, most: 0.2 }, rest: 0 },
            { id: "bend", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -0.2, most: 0.2 }, rest: 0 },
          ],
        },
      }],
      sites: [...(body.sites ?? []), ...(foot.sites ?? [])],
    };
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "airContact", end: atMoment("end"),
    bodies: [
      placeBody("floor", floor, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.1, z: 0 } } }, true),
      placeBody("a", jumper("a"), { place: { ...TRIAL_ORIGIN, position: { x: -0.2, y: 0.27, z: 0 } } }),
      placeBody("b", jumper("b"), { place: { ...TRIAL_ORIGIN, position: { x: 0.2, y: 0.27, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("off", 0.4), momentAt("meets", 0.55), momentAt("parts", 0.65), momentAt("on", 0.8), momentAt("end", 1.2),
      { type: "relation", id: "aStand1", meet: "frames", during: spanOf(atMoment("begin"), atMoment("off")), a: onBody("floor", "top"), b: onBody("a", "sole"), hold: { x: { type: "held", value: -0.2 }, z: { type: "held", value: 0 } } },
      { type: "relation", id: "bStand1", meet: "frames", during: spanOf(atMoment("begin"), atMoment("off")), a: onBody("floor", "top"), b: onBody("b", "sole"), hold: { x: { type: "held", value: 0.2 }, z: { type: "held", value: 0 } } },
      { type: "relation", id: "aStand2", meet: "frames", during: spanOf(atMoment("on"), atMoment("end")), a: onBody("floor", "top"), b: onBody("a", "sole"), hold: { x: { type: "open" }, z: { type: "held", value: 0 } } },
      { type: "relation", id: "bStand2", meet: "frames", during: spanOf(atMoment("on"), atMoment("end")), a: onBody("floor", "top"), b: onBody("b", "sole"), hold: { x: { type: "open" }, z: { type: "held", value: 0 } } },
      {
        type: "relation", id: "airMeet", meet: "frames", during: spanOf(atMoment("meets"), atMoment("parts")),
        a: onBody("a", "front"), b: onBody("b", "back"),
        hold: { x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  };
  const prepared = timeStaging(staging);
  let fits = 0;
  const played = playSteps({
    ...prepared,
    passes: {
      ...prepared.passes,
      moveMass: (name, args) => {
        ++fits;
        return prepared.passes.moveMass(name, args);
      },
    },
  }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(fits > 0);
  assert.equal(played.type, "played");
  const { timed, movement } = played;
  const meet = timed.staging.statements.find(({ statement }) => statement.id === "airMeet")!;
  for (const second of [0.55, 0.6, 0.65]) {
    const read = frameMotion(timed, movement.pieces, meet.frames.slice(0, 2), second, second === 0.65 ? "left" : "right");
    assert.ok(read.success, JSON.stringify(read));
    near(read.value[1]!.at.position.x - read.value[0]!.at.position.x, 0, 5e-3, `air contact x gap at ${second} s after ${fits} mass fits`);
  }
});

/** Stand, fly and stand again, with places that are wanted in the air. */
function jump(
  body: number,
  mass: number,
  name: "x" | "z",
  place: number,
  places: readonly (readonly [second: number, place: number])[],
): AutoMovieKinematicsMassMovement.IGroup {
  const unit = { x: 0, y: 0, z: 0, [name]: 1 };
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = [{
    at: {
      relation: body, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
        x: x! * HALF + unit.x * place, y: 0, z: z! * HALF + unit.z * place,
      })),
    },
    moves: null,
  }];
  const up = (second: number): AutoMovieKinematicsMassMovement.IWish => ({
    statement: -1, second, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }],
  });
  return {
    bodies: Int32Array.of(body), end: null,
    start: { centre: { ...unit, [name]: place, y: HEIGHT }, velocity: { x: 0, y: 0, z: 0 } },
    wishes: [
      ...places.map(([second, wanted], statement) => ({
        statement, second, rank: 1, weight: 1, along: [{ direction: unit, place: wanted }],
      })),
      up(OFF), up(ON),
    ],
    phases: [[0, OFF], [OFF, ON], [ON, END]].map(([start, end], phase) => ({
      mass, applied: [], inner: null, phase, interval: { start: start!, end: end! }, contacts: phase === 1 ? [] : contacts,
    })),
  };
}

const at = (masses: readonly IAutoMovieResolvedMass[], name: "x" | "z", second: number): number =>
  evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[name === "x" ? 0 : 2]!;
