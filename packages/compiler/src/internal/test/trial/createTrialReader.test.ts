import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../../records/createDatabase";
import { read } from "../read";
import type { ITrialReader } from "./ITrialReader";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import { atMoment } from "./atMoment";
import { createCyclicStrideStaging } from "./createCyclicStrideStaging";
import { createHandoverStaging } from "./createHandoverStaging";
import { createReachRig } from "./createReachRig";
import { createRowRig } from "./createRowRig";
import { createTrialReader } from "./createTrialReader";
import { distance } from "./distance";
import { goalOnPlace } from "./goalOnPlace";
import { momentAt } from "./momentAt";
import { near } from "./near";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { restsOnGround } from "./restsOnGround";
import { within } from "./within";

test.each([0, 1, 2, 8, 16])("trial declarations read %i hinge names once in link order", (count) => {
  const names = Array.from({ length: count }, (_, i) => "joint/" + i);
  const reads: number[] = [];
  const hinges = names.map((id) => id);
  for (const [i, id] of names.entries())
    Object.defineProperty(hinges, i, { get() { reads.push(i); return id; } });
  const rig = createRowRig("arm", hinges, { speed: 4 });
  const links = ["root", ...names.map((id) => id + "Link")];
  assert.deepEqual(rig.links.map(({ id }) => id), links);
  assert.deepEqual(rig.joints!.map(({ id, parent, child }) => [id, parent, child]),
    names.map((id, i) => [id, links[i], links[i + 1]]));
  assert.deepEqual(reads, names.map((_, i) => i));
});

test.each([8, 16])("trial declarations own both joint rotations for %i independent arms", (count) => {
  const arms = Array.from({ length: count }, (_, i) => createReachRig(String(i), ["x", "y"], 0.3, 30));
  const rotations = arms.flatMap((arm) => arm.joints!.map(({ frame }) => frame.rotation));
  for (const rotation of rotations) assert.deepEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
  assert.equal(new Set(rotations).size, 2 * count);
  for (const arm of arms) {
    assert.deepEqual(arm.joints!.map(({ frame }) => frame.position), [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0.3 }]);
    assert.deepEqual(arm.links.map(({ id }) => id), ["root", "h0Link", "h1Link"]);
  }
});

test.each([8, 16])("trial declarations own the starting poses of %i independent arms", (count) => {
  const starts = Array.from({ length: count }, () => stage(0.3).bodies[0]!.start!);
  const places = starts.map((start) => start.place);
  for (const place of places)
    assert.deepEqual(place, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  assert.equal(new Set(places).size, count);
  const original = stage(0.3);
  const changed = stage(0.1);
  assert.notDeepEqual(original.statements, changed.statements);
  assert.deepEqual(original.bodies, changed.bodies);
});

/**
 * Two independent arms that reach for a place at the same moment, each by a pose that is solved. Only the
 * place of the first changes between variants.
 */
function stage(x: number): IAutoMovieStaging {
  const reach = (id: string, across: number) => goalOnPlace(`${id} reaches`, atMoment("turn"), onBody(id, "tip"), { x: across, y: 0, z: 0.4 });
  return {
    ...TRIAL_SETTING, id: "paired", end: atMoment("end"),
    bodies: ["pointer", "arm"].map((id) => placeBody(id, createReachRig(id, ["y", "y"], 0.3, 30), {}, true)),
    statements: [momentAt("begin", 0), momentAt("turn", 1), momentAt("end", 2), reach("pointer", x), reach("arm", 0.2)],
  };
}

/** Observe the same compiler boundary the trial opens before preparing its player. */
function compile(inputs: readonly IAutoMovieStaging[]) {
  const executed: string[] = [];
  const db = createDatabase({
    observe(event) {
      if (event.type === "execute") executed.push(event.name);
    },
  });
  try {
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => assert.fail("The trial declares its rigs in place."),
    });
    return inputs.map((staging) => {
      executed.length = 0;
      const result = read(db, (context) => run(context, { staging }));
      const count = (pass: string) => executed.filter((name) => name === `stagingCompilation.${pass}`).length;
      return {
        result,
        work: {
          played: count("played"), report: count("report"), poses: count("pose"), rigs: count("canonicalRig"),
        },
      };
    });
  } finally {
    db.close();
  }
}

test("independent trial sessions solve afresh while repeated declarations in one session retain their poses", (): void => {
  const inputs = [stage(0.3), stage(0.3), stage(0.1), stage(0.1)];
  const independent = inputs.flatMap((input) => compile([structuredClone(input)]));
  const shared = compile(structuredClone(inputs));
  assert.deepEqual(shared.map(({ result }) => result), independent.map(({ result }) => result));
  assert.notDeepEqual(shared[0]!.result.value?.motion, shared[2]!.result.value?.motion);
  const cold = { played: 1, report: 1, poses: 2, rigs: 2 };
  const repeated = { played: 0, report: 0, poses: 0, rigs: 0 };
  assert.deepEqual(independent.map(({ work }) => work), inputs.map(() => cold));
  assert.deepEqual(shared.map(({ work }) => work), [cold, repeated, { ...cold, poses: 1, rigs: 0 }, repeated]);
});

test("trial report and reverse seeks retain independent playback after the database closes", (): void => {
  const inputs = [stage(0.1), stage(0.3)];
  const shared = compile(structuredClone(inputs));
  for (const [index, input] of inputs.entries()) {
    const calls: [number, string][] = [];
    const reader = createTrialReader(input, (second, side) => calls.push([second, side]));
    const { result } = shared[index]!;
    assert.ok(result.value);
    assert.deepEqual(reader.compiled, result.value);
    assert.deepEqual(reader.findings, result.success ? [] : result.errors.map((finding) => JSON.stringify(finding)));
    assert.deepEqual(reader.warnings, (result.warnings ?? []).map((finding) => JSON.stringify(finding)));
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value.motion });
    assert.ok(prepared.success);
    const seconds = [0, ...within(0, reader.end, 100), reader.end];
    for (const second of [...seconds].reverse())
      for (const side of ["left", "right"] as const) {
        const sample: IAutoMovieStagedSample = prepared.value.read({ second, side, rates: true });
        for (const [body, { id, rig }] of result.value.motion.bodies.entries()) {
          const placed: IAutoMovieStagedSample["bodies"][number] | undefined = sample.bodies[body];
          assert.ok(placed?.type === "present" && placed.rates);
          for (const [j, { of, axis }] of rig.coordinates.entries()) {
            assert.equal(reader.rate(id, `${of}.${axis}`, second, side), placed.rates[j]);
            if (side === "right") assert.equal(reader.value(id, `${of}.${axis}`, second), placed.values[j]);
          }
        }
      }
    assert.deepEqual(calls, [...seconds].reverse().flatMap((second) => [[second, "left"], [second, "right"]]));
  }
});

/** Metres and degrees that every staging of the trial allows. */
const NEAR: number = 0.005;
const TURN: number = 1;

/** Degrees of an axis of a frame from the vertical. */
function tilt(frame: IAutoMovieRigidTransform, axis: IAutoMovieVector3): number {
  return (Math.acos(Math.min(1, Math.max(-1, AutoMovieGeometryQuaternion.rotateVector(frame.rotation, axis).y))) * 180) / Math.PI;
}

/** Metres per second of a part, from where it is a millisecond before and behind. */
function speedOf(reader: ITrialReader, body: string, part: string | null, second: number): number {
  const step: number = 0.001;
  return distance(reader.frame(body, part, second + step).position, reader.frame(body, part, second - step).position) / (2 * step);
}

function onlySpan(reader: ITrialReader, relation: string): IAutoMovieMotionInterval {
  const [span, ...others] = reader.spans(relation);
  assert.ok(span !== undefined && others.length === 0, `${relation} holds once`);
  return span;
}

/** A body is at the same place on both sides of every begin and end of the relations that hold it. */
function changesWithoutJump(reader: ITrialReader, body: string, relations: readonly string[]): void {
  const at = (second: number, side: AutoMovieCompilerSide): IAutoMovieRigidTransform => reader.frame(body, null, second, side);
  for (const second of relations.flatMap((relation) => reader.spans(relation).flatMap(({ start, end }) => [start, end]))) {
    if (second <= 0 || second >= reader.end) continue;
    const [before, after] = [at(second, "left"), at(second, "right")] as const;
    assert.ok(distance(before.position, after.position) <= 1e-6, `${body} jumps at ${second}`);
    for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }])
      assert.ok(distance(AutoMovieGeometryQuaternion.rotateVector(before.rotation, axis), AutoMovieGeometryQuaternion.rotateVector(after.rotation, axis)) <= 1e-6, `${body} turns over at ${second}`);
  }
}

/** Exactly these of the named relations hold at a second. */
function heldBy(reader: ITrialReader, second: number, among: readonly string[], expected: readonly string[]): void {
  assert.deepEqual(reader.relations(second).filter((id) => among.includes(id)).sort(), [...expected].sort(), `holders at ${second}`);
}

test("cyclic biped holds equal ground steps with authored travel and clean release", (): void => {
  const period: number = 1.0;
  const speed: number = 0.6;
  const step: number = 0.3;
  const reader: ITrialReader = createTrialReader(createCyclicStrideStaging("biped"));
  assert.deepEqual(reader.findings, []);
  near(reader.end, 2.5 * period, 0.003, "end");
  const pads = TRIAL_SIDES.flatMap(({ side }) => [`${side}Pad`, ...(side === "left" ? ["leftPadAfter"] : [])].flatMap((relation) => {
    const places = restsOnGround(reader, relation, "walker", `${side}Pad`);
    return reader.spans(relation).map(({ start }, index) => ({ side, start, place: places[index]! }));
  })).sort((one, two) => one.start - two.start);
  assert.deepEqual(pads.map(({ side }) => side), ["left", "right", "left", "right", "left"]);
  pads.forEach(({ start, place }, index) => {
    near(start, (index * period) / 2, 0.003, `landing ${index}`);
    near(place.z - pads[0]!.place.z, index * step, 2 * NEAR, `step ${index}`);
  });
  restsOnGround(reader, "rightPadBefore", "walker", "rightPad");

  // Each pad stands for 0.62 of a pass, so both stand for 2 x 0.62 - 1 = 0.24.
  const both = within(0, 2 * period, 1000).filter((second) => {
    const standing = reader.relations(second);
    return TRIAL_SIDES.every(({ side }) => standing.some((relation) => relation.startsWith(side)));
  });
  near(both.length / 1000, 0.24, 0.01, "share with both pads on the ground");

  for (const second of within(0, reader.end, 50))
    near(reader.frame("walker", null, second).position.z, speed * second, NEAR, `root z at ${second}`);
  const cut: number = onlySpan(reader, "rightPadBefore").end;
  near(cut, 0.12 * period, 0.003, "release of the preceding step");
  assert.ok(reader.relations(cut / 2).includes("rightPadBefore"));
  assert.ok(!reader.relations(cut).includes("rightPadBefore"));
});

test("hands an object from holder to holder without jump and tracks curves and speed", (): void => {
  const holders: readonly string[] = ["tableA", "rightHolds", "leftHolds", "tableB"];
  const reader: ITrialReader = createTrialReader(createHandoverStaging());
  assert.deepEqual(reader.findings, []);
  for (const [second, expected] of [
    [0.5, ["tableA"]], [1.02, ["tableA", "rightHolds"]], [1.5, ["rightHolds"]], [2.1, ["rightHolds", "leftHolds"]],
    [2.7, ["leftHolds"]], [3.17, ["leftHolds", "tableB"]], [3.6, ["tableB"]],
  ] as const) heldBy(reader, second, holders, expected);
  changesWithoutJump(reader, "glass", holders);

  const expectedDistance: number = Math.hypot(0.035, 0.02);
  for (const [relation, body] of [["rightHolds", "rightHand"], ["leftHolds", "leftHand"]] as const) {
    const { start, end } = onlySpan(reader, relation);
    for (const second of within(start, end, 40)) {
      const glass = reader.frame("glass", null, second).position;
      const palm = reader.frame(body, "palm", second).position;
      near(distance(glass, palm), expectedDistance, NEAR, `${relation} at ${second}`);
    }
  }
  for (const [second, x, y, z] of [[0, 0, 0.7675, 0.3], [2.0, 0, 0.92, 0.25], [reader.end, 0.15, 0.7675, 0.3]] as const)
    assert.ok(distance(reader.frame("glass", null, second).position, { x, y, z }) <= NEAR, `glass at ${second}`);
  for (const second of within(1.0, 3.2, 80))
    assert.ok(tilt(reader.frame("glass", null, second), { x: 0, y: 1, z: 0 }) <= TURN, `glass leans at ${second}`);

  const reach: readonly number[] = within(0.05, 0.95, 90);
  const speeds: readonly number[] = reach.map((second) => speedOf(reader, "rightHand", "palm", second));
  const greatest: number = Math.max(...speeds);
  const peaks = speeds.filter((value, index) =>
    index > 0 && value > (speeds[index - 1] ?? 0) && value >= (speeds[index + 1] ?? Infinity) && value > 0.1 * greatest);
  assert.equal(peaks.length, 1, "the carrier speeds up once during reach");
  near(reader.moment("grasp"), 1.0, 1e-9, "grasp moment");
  near(reader.value("rightHand", "wrist.bend", 1.0), 30, 1e-6, "authored wrist bend at grasp");
  near(reader.rate("rightHand", "wrist.bend", 0.5, "right"), 45, 1e-4, "authored wrist bend peak rate");
});

test("overlapping four-pad cycle keeps two or three contacts on the ground along an authored path", (): void => {
  const period: number = 1.0;
  const speed: number = 0.6;
  const stride: number = speed * period;
  const order = ["leftFore", "rightHind", "rightFore", "leftHind"] as const;
  const reader: ITrialReader = createTrialReader(createCyclicStrideStaging("quadruped"));
  assert.deepEqual(reader.findings, []);
  order.forEach((leg, index) =>
    near(onlySpan(reader, `${leg}Stands`).start, (index * period) / 4, 0.002, `landing of ${leg}`));
  const standing: readonly number[] = within(0, period, 500).map((second) => reader.relations(second).length);
  assert.ok(standing.every((count) => count === 2 || count === 3), "two or three contacts on the ground");
  near(standing.reduce((sum, count) => sum + count, 0) / 500, 2.44, 0.02, "mean contacts on the ground");

  const placeOf = (relation: string): number =>
    restsOnGround(reader, relation, "carrier", `${relation.replace(/(Before|Stands|After)$/, "")}Pad`)[0]!.z;
  for (const [before, after] of [
    ["leftHindBefore", "leftHindStands"],
    ["rightForeBefore", "rightForeStands"],
    ["leftForeStands", "leftForeAfter"],
    ["rightHindStands", "rightHindAfter"],
  ] as const) {
    near(placeOf(after) - placeOf(before), stride, 2 * NEAR, `stride to ${after}`);
  }
  for (const second of within(0, reader.end, 60))
    near(reader.frame("carrier", null, second).position.z, speed * second, NEAR, `carrier at ${second}`);

  const peakFold: number = Math.max(
    ...within(0.11 * period, 0.5 * period, 60).map((second) => reader.value("carrier", "rightForeKnee.bend", second)),
  );
  near(peakFold, 68, 2, "authored knee fold during swing");
});
