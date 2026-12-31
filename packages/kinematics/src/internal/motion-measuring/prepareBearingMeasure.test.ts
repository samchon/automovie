import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { standCurve } from "../curve-writing/standCurve";
import { preparePhaseContacts } from "../mass-movement/preparePhaseContacts";
import { easedPieces } from "../path-timing/easedPieces";
import { easedStep } from "../path-timing/easedStep";
import { acceptStaged } from "../test/acceptStaged";
import { partedLoad } from "../test/partedLoad";
import { playSquat } from "../test/playSquat";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { createContext } from "./createContext";
import { keepBearings } from "./keepBearings";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { sourceEffort } from "./sourceEffort";
import { sourceLoad } from "./sourceLoad";
import { sourcePower } from "./sourcePower";
import { sourceSupport } from "./sourceSupport";

function pointLoad(
  place: playStated.ICurve,
  statements: readonly IAutoMovieStagingStatement[] = [],
): playStated.IPlayed {
  const carrier: IAutoMovieRig = createBlockRig({
    id: "base", mass: 5, half: { x: 0.5, y: 0.5, z: 0.5 },
    sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } } }],
  });
  const load: IAutoMovieRig = createBlockRig({
    id: "box", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 },
    sites: [
      { id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } },
      {
        id: "rest",
        frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
      },
    ],
  });
  return playStated({
    end: 2,
    instants: { push: 0.503, letGo: 0.507 },
    bodies: [
      { id: "base", fixed: true, rig: carrier, place },
      { id: "box", rig: load, by: { body: "base", relation: "rests" }, place: [0, 0.6, 0] },
    ],
    statements: [{
      type: "relation", id: "rests", meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody("base", "top"), b: onBody("box", "rest"),
    }, ...statements],
  });
}

test("a point carries an elevated load at peak speed but cannot supply a tipping moment", (): void => {
  const timing = easedPieces(easedStep(0.5), 0, 1, 0, 1, 2);
  const path: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.from(timing.times),
    coefficients: Float64Array.from(timing.times.slice(1).flatMap((_, piece) => [
      ...timing.coefficients.slice(4 * piece, 4 * piece + 4), 0.5, 0, 0, 0, 0, 0, 0, 0,
    ])),
  };
  const eased: playStated.IPlayed = pointLoad(path);
  for (const played of [eased, pointLoad([[0, 0.5, Number.EPSILON], 0.5, 0]), eased]) {
    const reader: AutoMovieKinematicsLoadReading.IReader = AutoMovieKinematicsLoadReading.prepare(played);
    for (const second of [1, 0.5, 1.5, 1])
      for (const side of ["right", "left"] as const) {
        const reading = reader.read(second, side);
        assert.deepEqual(reading, AutoMovieKinematicsLoadReading.read({ ...played, second, side }));
        const [contact] = reading;
        if (played === eased && second !== 1) {
          assert.deepEqual(contact, { type: "unknown", missing: "contacts that can bear what relation rests holds" });
          continue;
        }
        // The symmetric speed peak has zero acceleration. The point need only bear the weight.
        assert.ok(contact?.type === "loaded");
        assert.ok(Math.abs(contact.force.y - 19.62) <= 1e-10);
        assert.ok(Math.abs(contact.force.x) <= 1e-10);
        assert.ok(Math.abs(contact.point.y - 1) <= 1e-10);
      }
  }
});

test.each(["knot", "placement"])("a contact and the mass it bears use the same side of an internal %s", (cut): void => {
  const basis = pointLoad({
    kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(
      0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
    ),
  });
  const { motion } = basis;
  const played = cut === "knot" ? basis : {
    ...basis,
    motion: {
      ...motion,
      curves: [
        ...motion.curves,
        standCurve("place", [0, 0.5, 0], { start: 0, end: 1 }),
        standCurve("place", [1, 0.5, 0], { start: 1, end: 2 }),
      ],
      bodies: motion.bodies.map((body, index) => index !== 0 ? body : {
        ...body,
        placements: [0, 1].map((start) => ({
          ...body.placements[0]!, interval: { start, end: start + 1 }, place: motion.curves.length + start,
        })),
      }),
    },
  };
  assert.equal(played.schedule.phases.length, 1);
  const context = createContext(played, null);
  const measure = prepareBearingMeasure(context);
  const full = preparePhaseContacts({
    staging: context.staging, schedule: context.schedule, pieces: context.pieces,
    bodies: Int32Array.of(1), phase: 0, slips: false,
  });
  const loads = AutoMovieKinematicsLoadReading.prepare(played);
  for (const side of ["right", "left", "right", "left"] as const) {
    const x: number = side === "left" ? 0 : 1;
    const contacts = measure.contactsAt(0, 1, 1, side);
    assert.ok(contacts.success);
    assert.equal(contacts.value[0]!.corners[0]!.x, x);
    const anchored = full.readAt(1, side);
    assert.ok(anchored.success);
    assert.deepEqual(contacts.value, anchored.value.map(({ at }) => at));
    assert.deepEqual(contacts.warnings, anchored.warnings);
    const bearing = measure.bearing([1], 1, side, 1e-4);
    assert.ok(!("type" in bearing));
    assert.equal(bearing.contacts[0]!.corners[0]!.x, x);
    const [contact] = loads.read(1, side);
    assert.ok(contact?.type === "loaded");
    assert.equal(contact.point.x, x);
    assert.ok(Math.abs(contact.force.y - 19.62) <= 1e-10);
  }
});

test.each([8, 16])("%i effort and reserve samples share solid preparation across separate contact readers", (count) => {
  const block = (id: string): IAutoMovieRig => {
    const rig = createBlockRig({
      id, mass: 2, half: { x: 0.5, y: 0.5, z: 0.5 },
      sites: [{ id: "face", frame: TRIAL_ORIGIN }],
    });
    return {
      ...rig,
      sites: [{ ...rig.sites![0]!, surface: { type: "solid", solid: rig.links[0]!.solids[0]!.id } }],
    };
  };
  const played = playStated({
    end: 1,
    bodies: [
      { id: "base", fixed: true, rig: block("base"), place: [0, 0, 0] },
      { id: "box", rig: block("box"), place: [0, 1, 0] },
    ],
    statements: [{
      type: "relation", id: "rests", meet: "frames", during: spanOf(atMoment("start")),
      a: onBody("base", "face"), b: onBody("box", "face"),
      hold: { y: { type: "held", value: 1 } },
    }],
  });
  const context = createContext(played, null);
  const forms = new Set<unknown>();
  let selections = 0;
  const measure = prepareBearingMeasure({
    ...context,
    prepareSolids: (props, temporary) => {
      ++selections;
      const result = context.prepareSolids!(props, temporary);
      for (const row of result.value.cores) for (const core of row) forms.add(core);
      return result;
    },
  });
  assert.equal(selections, 0);
  for (let i = 0; i < count; ++i) {
    const second = i % 2 ? i / count : 1 - i / count;
    const side = i % 2 ? "right" : "left";
    const contact = measure.contactsAt(0, 1, second, side);
    assert.ok(contact.success);
    assert.equal(contact.value[0]!.corners.length, 4);
    const reserve = measure.reserve([1], second, side, 1e-4, true);
    assert.ok(typeof reserve === "number" && Math.abs(reserve - 0.5) < 1e-9);
  }
  assert.equal(selections, 2);
  assert.equal(forms.size, 2);
});

test("the first overload follows the acceleration of the carrier even between drawn pictures", (): void => {
  const start = 0.503;
  const end = 0.507;
  const duration = end - start;
  const played = pointLoad({
    kind: "place", width: 3, times: Float64Array.of(0, start, end, 2),
    coefficients: Float64Array.of(
      0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0.5, 0, 0.5, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0.5 + duration * duration / 2, duration, 0, 0, 0, 0, 0, 0,
    ),
  });
  const context = createContext(played, null);
  const normal = sourceLoad(context, played.numberOf("rests"), "normal", played.motion.interval);
  const reader = AutoMovieKinematicsLoadReading.prepare(played);
  for (const [second, side, acceleration] of [
    [end, "right", 0], [start, "right", 1], [start, "left", 0], [end, "left", 1],
    [start, "right", 1], [end, "right", 0],
  ] as const) {
    const expected = 2 * (9.81 + acceleration);
    const [load] = reader.read(second, side);
    assert.ok(load?.type === "loaded");
    assert.ok(Math.abs(load.force.y - expected) <= 1e-10);
    const value = normal.read(second, side);
    assert.equal(value.type, "range");
    assert.ok(Math.abs(value.first - expected) <= 1e-10);
  }
  for (const [from, to, second] of [
    [0, 2, start], [0, start, null], [start, end, start], [end, 2, null],
  ] as const)
    assert.deepEqual(AutoMovieKinematicsLoadReading.over({
      ...played, relation: 0, interval: { start: from, end: to }, most: 20,
    }), { second, missing: null });
});

test("an applied force opens a short interval of a standing load while an impulse leaves both sides readable", (): void => {
  const place = [0, 0.5, 0];
  const exert = { at: onBody("box"), in: TRIAL_WORLD };
  const plain = pointLoad(place);
  const forced = pointLoad(place, [{
    type: "influence", id: "press", when: spanOf(atMoment("push"), atMoment("letGo")),
    law: { type: "force", ...exert, force: { x: 0, y: -3, z: 0 } },
  }]);
  const struck = pointLoad(place, [{
    type: "influence", id: "tap", when: { type: "moment", at: atMoment("push") },
    law: { type: "impulse", ...exert, impulse: { x: 0, y: -3, z: 0 } },
  }]);
  const quiet = AutoMovieKinematicsLoadReading.read({ ...plain, second: 0.503, side: "right" });
  assert.ok(quiet[0]?.type === "loaded");
  assert.ok(Math.abs(quiet[0].force.y - 19.62) <= 1e-10);
  const missing: string = "force of press";
  for (const played of [plain, forced, struck, forced, plain]) {
    const reader: AutoMovieKinematicsLoadReading.IReader = AutoMovieKinematicsLoadReading.prepare(played);
    for (const second of [0.503, 0.507, 0.505, 0.507, 0.503]) {
      for (const side of ["left", "right"] as const) {
        const inside = second === 0.505 || (second === 0.503) === (side === "right");
        const expected = played === forced && inside ? [{ type: "unknown", missing }] : quiet;
        assert.deepEqual(reader.read(second, side), expected);
        assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...played, second, side }), expected);
      }
    }
    for (const [start, end, inside] of [[0, 0.503, false], [0.507, 2, false], [0, 2, true], [0.503, 0.507, true]] as const)
      assert.deepEqual(AutoMovieKinematicsLoadReading.over({ ...played, relation: 0, interval: { start, end }, most: 20 }), {
        second: null, missing: played === forced && inside ? missing : null,
      });
  }
});

test("a push on a carried box reaches the lower contact and the reserve of the stack", (): void => {
  const [base, box] = pointLoad([0, 0.5, 0]).staging.bodies;
  const played = playStated({
    end: 2, instants: { push: 0.503, letGo: 0.507 },
    bodies: [
      { id: "base", fixed: true, rig: base!.rig.rig, place: [0, 0.5, 0] },
      { id: "lower", rig: box!.rig.rig, by: { body: "base", relation: "rests" }, place: [0, 0.6, 0] },
      { id: "upper", rig: box!.rig.rig, by: { body: "lower", relation: "stacked" }, place: [0, 0.2, 0] },
    ],
    statements: [
      {
        type: "relation", id: "rests", meet: "surfaces", during: spanOf(atMoment("start")),
        a: onBody("base", "top"), b: onBody("lower", "rest"),
      },
      {
        type: "relation", id: "stacked", meet: "surfaces", during: spanOf(atMoment("start")),
        a: onBody("lower", "top"), b: onBody("upper", "rest"),
      },
      {
        type: "influence", id: "press", when: spanOf(atMoment("push"), atMoment("letGo")),
        law: { type: "force", at: onBody("upper"), in: TRIAL_WORLD, force: { x: 0, y: -3, z: 0 } },
      },
    ],
  });
  const context = createContext(played, null);
  const { interval } = played.motion;
  const normal = sourceLoad(context, played.numberOf("rests"), "normal", interval);
  const support = sourceSupport(context, Int32Array.of(1), interval, 1e-4);
  for (const source of [normal, support]) {
    assert.ok(source.cuts.includes(0.503) && source.cuts.includes(0.507));
    for (const [second, side] of [[0.503, "right"], [0.507, "left"], [0.505, "right"]] as const)
      assert.deepEqual(source.read(second, side), { type: "open", halve: false, missing: "force of press" });
    for (const [second, side] of [[0.507, "right"], [0.503, "left"]] as const) {
      const value = source.read(second, side);
      assert.equal(value.type, "range");
      assert.ok(Math.abs(value.first - (source === normal ? 4 * 9.81 : 0)) <= 1e-10);
    }
  }
  assert.deepEqual(AutoMovieKinematicsLoadReading.over({ ...played, relation: 0, interval, most: 40 }), {
    second: null, missing: "force of press",
  });
});

test.each([1, 4])("everybody who asks for one of %i stacked groups at an instant shares its load", (count): void => {
  const [base, box] = pointLoad([0, 0.5, 0]).staging.bodies;
  const layers = Array.from({ length: count }, (_, index) => index);
  const played = playStated({
    end: 1,
    bodies: [
      { id: "base", fixed: true, rig: base!.rig.rig, place: [0, 0.5, 0] },
      ...layers.map((index) => ({
        id: `box-${index}`, rig: box!.rig.rig,
        by: { body: index ? `box-${index - 1}` : "base", relation: `rests-${index}` },
        place: [0, index ? 0.2 : 0.6, 0] as const,
      })),
    ],
    statements: layers.map((index): IAutoMovieStagingStatement => ({
      type: "relation", id: `rests-${index}`, meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody(index ? `box-${index - 1}` : "base", "top"), b: onBody(`box-${index}`, "rest"),
    })),
  });
  const context = createContext(played, null);
  const measure = prepareBearingMeasure(context);
  const all = layers.map((index) => index + 1);
  for (const [second, side] of [[0.5, "right"], [0.25, "left"], [0.5, "right"]] as const) {
    const shared = measure.bearing([1], second, side, 1e-4);
    // Whatever part of the stack is named beside its lowest box, the same boxes are carried.
    for (const asked of [all, [...all].reverse(), [1, count]])
      assert.equal(measure.bearing(asked, second, side, 1e-4), shared);
    assert.ok(!("type" in shared));
    assert.deepEqual([...shared.bodies], all);
    assert.ok(Math.abs(shared.loads![0]!.force.y - 2 * count * 9.81) <= 1e-9);
    // Another resolution, another group and another reader each have an answer of their own.
    assert.notEqual(measure.bearing([1], second, side, 1e-3), shared);
    assert.deepEqual(prepareBearingMeasure(context).bearing([1], second, side, 1e-4), shared);
    if (count > 1) {
      const upper = measure.bearing([count], second, side, 1e-4);
      assert.ok(!("type" in upper));
      assert.deepEqual([...upper.bodies], [count]);
      assert.ok(Math.abs(upper.loads![0]!.force.y - 2 * 9.81) <= 1e-9);
    }
  }
});

test("the report distinguishes a load before a push, through it and after it", (): void => {
  const aim = {
    type: "measure", measure: { type: "load", relation: "rests", part: "normal" },
    within: { least: 19.62, most: 19.62 }, tolerance: 0.001,
  } as const;
  const played = pointLoad([0, 0.5, 0], [
    {
      type: "influence", id: "press", when: spanOf(atMoment("push"), atMoment("letGo")),
      law: { type: "force", at: onBody("box"), in: TRIAL_WORLD, force: { x: 0, y: -3, z: 0 } },
    },
    { type: "goal", id: "before", aim, when: { type: "moment", at: atMoment("push") } },
    { type: "goal", id: "during", aim, when: spanOf(atMoment("push"), atMoment("letGo")) },
    { type: "goal", id: "end", aim, when: { type: "moment", at: atMoment("letGo") } },
    { type: "goal", id: "after", aim, when: spanOf(atMoment("letGo")) },
  ]);
  const report = acceptStaged(AutoMovieKinematicsStagingReporting.report({
    ...played, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
  }));
  const answers = (id: string) => report.statements[played.numberOf(id)]!.answers;
  for (const id of ["before", "after"]) {
    const kept = answers(id);
    assert.deepEqual(kept.map(({ outcome }) => outcome.type), ["met"]);
  }
  for (const [id, start] of [["during", 0.503], ["end", 0.507]] as const)
    assert.deepEqual(answers(id).map(({ outcome, interval, worst }) => ({ outcome, interval, worst })), [{
      outcome: { type: "untested", missing: "force of press" },
      interval: { start, end: 0.507 }, worst: null,
    }]);
});

test("support excludes a detached subtree from both the weight and its moment", (): void => {
  const measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(partedLoad());
  for (const [second, side, kg] of [
    [1, "left", 8], [0.5, "left", 10], [0.5, "right", 8], [0, "right", 10], [1, "left", 8],
  ] as const) {
    const found: IBearing | IMeasureOpen = measure.bearing([1], second, side, 1e-4);
    assert.ok(!("type" in found));
    const load: AutoMovieKinematicsMassSupport.ILoad = found.loads![0]!;
    assert.ok(Math.abs(load.force.y - kg * 9.81) <= 1e-10);
    assert.ok(Math.abs(load.point.x - (kg === 8 ? 0 : 0.2)) <= 1e-10);
    const reserve: number | IMeasureOpen = measure.reserve([1], second, side, 1e-4, true);
    assert.ok(typeof reserve === "number" && Math.abs(reserve - (kg === 8 ? 0.5 : 0.3)) <= 1e-10);
  }
});

test("neither the order of the seconds nor another question between them changes a load or a reserve", (): void => {
  const { kept, fresh } = readEveryOrder(
    () => {
      const measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(partedLoad());
      return ({ second, side, ask }) => {
        if (ask === "loads") return measure.bearing([1], second, side, 1e-4);
        return ask === "contacts" ? measure.contactsAt(0, 1, second, side) : measure.reserve([1], second, side, ask, false);
      };
    },
    ([[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]] as const).flatMap(([second, side]) =>
      (["loads", "contacts", 1e-4, 1e-2] as const).map((ask) => ({ second, side, ask }))),
  );
  assert.deepEqual(kept, fresh);
});

test("normal and tangential readings share one bearing per second, side and resolution", (): void => {
  const played = playSquat();
  const context = createContext(played, null);
  const measure = prepareBearingMeasure(context);
  const calls: [number, string, number][] = [];
  const shared = keepBearings({
    ...measure,
    bearing: (bodies, second, side, resolution) => {
      calls.push([second, side, resolution]);
      return measure.bearing(bodies, second, side, resolution);
    },
  });
  const statement = played.numberOf("stands");
  const { interval } = played.motion;
  const normal = sourceLoad(context, statement, "normal", interval, shared);
  const across = sourceLoad(context, statement, "across", interval, shared);
  const { distance } = played.staging.staging.tolerance;
  for (const [second, side] of [[1, "left"], [1, "right"], [0.5, "right"], [1, "left"]] as const) {
    const load = normal.read(second, side);
    const shear = across.read(second, side);
    assert.equal(load.type, "range");
    assert.equal(shear.type, "range");
    assert.equal(shear.first, 0);
    assert.ok(Math.abs(load.first - (3 * 9.81 + (second === 1 ? 2.25 : 0))) <= 1e-10);
    for (const resolution of [distance, distance / 2, distance])
      assert.deepEqual(shared.bearing(Int32Array.of(1), second, side, resolution),
        prepareBearingMeasure(context).bearing([1], second, side, resolution));
  }
  assert.deepEqual(calls, [
    [1, "left", distance], [1, "left", distance / 2],
    [1, "right", distance], [1, "right", distance / 2],
    [0.5, "right", distance], [0.5, "right", distance / 2],
  ]);
});

test("a sustained force opens only its own side of each cut on the same pose", (): void => {
  const played = playSquat();
  const plain: IMeasureContext = createContext(played, null);
  const during = { start: 0.5, end: 1.5 };
  const changed: IMeasureContext = {
    ...plain,
    influences: [{ name: "outside push", bodies: new Set([1]), during }],
  };
  const prepare = (context: IMeasureContext) => {
    const measure = prepareBearingMeasure(context);
    const { interval } = context.motion;
    return [
      sourceLoad(context, played.numberOf("stands"), "normal", interval, measure),
      sourcePower(context, 1, interval, measure),
      sourceSupport(context, Int32Array.of(1), interval, context.staging.staging.tolerance.distance),
      sourceEffort(context, { body: 1, coordinates: Int32Array.of(0), shares: null }, interval),
    ];
  };
  const control = prepare(plain);
  for (const order of [["left", "right"], ["right", "left"]] as const) {
    const readers = prepare(changed);
    for (const [index, source] of readers.entries()) {
      for (const second of [during.start, during.end, during.start]) {
        assert.ok(source.cuts.includes(second));
        for (const side of order) {
          const expected = control[index]!.read(second, side);
          assert.equal(expected.type, "range");
          const actual = source.read(second, side);
          if ((second === during.start) === (side === "right"))
            assert.deepEqual(actual, { type: "open", missing: "outside push", halve: false });
          else assert.deepEqual(actual, expected);
        }
      }
    }
  }
});
