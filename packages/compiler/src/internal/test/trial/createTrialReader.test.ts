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
import type { TrialVariant } from "./TrialVariant";
import { answersOf } from "./answersOf";
import { atMoment } from "./atMoment";
import { createHorseWalk } from "./createHorseWalk";
import { createPersonGlass } from "./createPersonGlass";
import { createPersonWalk } from "./createPersonWalk";
import { createReachRig } from "./createReachRig";
import { createRowRig } from "./createRowRig";
import { createTrialReader } from "./createTrialReader";
import { trialPieces } from "./trialPieces";
import { distance } from "./distance";
import { goalOnPlace } from "./goalOnPlace";
import { measureOverhang } from "./measureOverhang";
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

const VARIANTS: readonly TrialVariant[] = ["base", "bare"];

/** Two people. Speed, step and period follow from a Froude number of 0.25 and a step of `1.2 Fr^(1/4)` hip heights. */
const PEOPLE = [
  { stature: 1.75, mass: 70, speed: 1.508, step: 0.787, period: 1.044 },
  { stature: 1.55, mass: 52, speed: 1.419, step: 0.697, period: 0.982 },
] as const;

/** Two horses. The first is the measured one, and speed and period of the second scale with the root of the height. */
const HORSES = [
  { withers: 1.655, speed: 1.5, period: 0.904, stride: 1.356 },
  { withers: 1.42, speed: 1.389, period: 0.837, stride: 1.163 },
] as const;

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

for (const { stature, mass, speed, step, period } of PEOPLE) {
  test(`walks with equal steps, stature ${stature}`, (): void => {
    for (const variant of VARIANTS) {
      const reader = createTrialReader(createPersonWalk(stature, mass, variant));
      near(reader.end, 2.5 * period, 0.003, "end");
      const heels = TRIAL_SIDES.flatMap(({ side }) => [`${side}Heel`, ...(side === "left" ? ["leftHeelAfter"] : [])].flatMap((relation) => {
        const places = restsOnGround(reader, relation, "person", `${side}Heel`);
        return reader.spans(relation).map(({ start }, index) => ({ side, start, place: places[index]! }));
      })).sort((one, two) => one.start - two.start);
      assert.deepEqual(heels.map(({ side }) => side), ["left", "right", "left", "right", "left"]);
      heels.forEach(({ start, place }, index) => {
        near(start, (index * period) / 2, 0.003, `landing ${index}`);
        near(place.z - heels[0]!.place.z, index * step, 2 * NEAR, `step ${index}`);
      });
      for (const relation of ["leftToes", "rightToes", "rightToesBefore", "leftToesAfter"])
        restsOnGround(reader, relation, "person", relation.startsWith("left") ? "leftToes" : "rightToes", variant);

      // Each foot stands for 0.62 of a pass, so both stand for 2 x 0.62 - 1.
      const both = within(0, 2 * period, 1000).filter((second) => {
        const standing = reader.relations(second);
        return TRIAL_SIDES.every(({ side }) => standing.some((relation) => relation.startsWith(side)));
      });
      near(both.length / 1000, 0.24, 0.01, "share with both feet on the ground");

      near((reader.mass(["person"], reader.end).z - reader.mass(["person"], 0).z) / reader.end, speed, 0.01, "mean speed of the mass");
      const cut = onlySpan(reader, "rightToesBefore").end;
      near(cut, 0.12 * period, 0.003, "release of the preceding step");
      assert.ok(reader.relations(cut / 2).includes("rightToesBefore"));
      assert.ok(!reader.relations(cut).includes("rightToesBefore"));
      for (const second of within(0, reader.end, 200)) {
        const overhang = measureOverhang(reader, ["person"], second);
        if (!(overhang <= 0.02)) assert.fail(JSON.stringify({
          stature, variant, second, cut, overhang, holding: reader.relations(second),
          mass: [second - 0.005, second, second + 0.005].map((at) => reader.mass(["person"], at)),
          pieces: trialPieces(reader, "person", second, ["leftHip.x", "leftKnee.bend", "rightKnee.bend"]),
        }));
      }
      assert.ok(answersOf(reader, "balanced").every((outcome) => outcome === "met"));
    }
  });

  test(`hands a glass from hand to hand, stature ${stature}`, (): void => {
    const holders: readonly string[] = ["tableA", "rightHolds", "leftHolds", "tableB"];
    for (const variant of VARIANTS) {
      const reader = createTrialReader(createPersonGlass(stature, mass, variant));
      for (const [second, expected] of [
        [0.6, ["tableA"]], [1.235, ["tableA", "rightHolds"]], [1.8, ["rightHolds"]], [2.5, ["rightHolds", "leftHolds"]],
        [3.5, ["leftHolds"]], [4.405, ["leftHolds", "tableB"]], [5, ["tableB"]],
      ] as const) heldBy(reader, second, holders, expected);
      changesWithoutJump(reader, "glass", holders);

      // The middle of the glass lies its radius before the palm, and 2 cm along it above one hand and below the other.
      for (const [relation, side] of [["rightHolds", "right"], ["leftHolds", "left"]] as const) {
        const { start, end } = onlySpan(reader, relation);
        for (const second of within(start, end, 60)) {
          const glass = reader.frame("glass", null, second).position;
          const palm = reader.frame("person", `${side}Palm`, second).position;
          const actual = distance(glass, palm);
          const expected = Math.hypot(0.035, 0.02);
          const detail = Math.abs(actual - expected) <= NEAR ? "" : JSON.stringify({
            variant, glass, palm, pieces: trialPieces(reader, "person", second, ["leftElbow.roll", "rightElbow.roll"]),
          });
          near(actual, expected, NEAR, `${relation} at ${second} ${detail}`);
        }
      }
      const edge: number = 0.146 * stature;
      for (const [second, x, y, z] of [[0, 0, 0.7675, 0.3], [2.36, 0, 0.92, 0.25], [reader.end, 0.15, 0.7675, 0.3]] as const)
        assert.ok(distance(reader.frame("glass", null, second).position, { x, y, z: edge + z }) <= NEAR, `the glass at ${second}`);
      for (const second of within(1.21, 4.43, 100)) assert.ok(tilt(reader.frame("glass", null, second), { x: 0, y: 1, z: 0 }) <= TURN, `the glass leans at ${second}`);

      // Murphy, Sunnerhagen, Johnels and Willén 2006, table 2: means and deviations of 20 people.
      const reach: readonly number[] = within(0.03, 1.2, 300);
      const speeds: readonly number[] = reach.map((second) => speedOf(reader, "person", "rightPalm", second));
      const greatest: number = Math.max(...speeds);
      const peaks = speeds.filter((value, index) => index > 0 && value > (speeds[index - 1] ?? 0) && value >= (speeds[index + 1] ?? Infinity) && value > 0.1 * greatest);
      assert.equal(peaks.length, 1, "the hand speeds up once");
      near((reach[speeds.indexOf(greatest)] ?? 0) / 1.21, 0.343, 0.057, "share of the reach at the greatest speed");
      const shoulder = reader.frame("person", "rightUpperArm", 0).position;
      for (const second of within(0, reader.end, 200))
        assert.ok(distance(reader.frame("person", "rightUpperArm", second).position, shoulder) <= 0.076 + NEAR, `the shoulder at ${second}`);
      if (variant === "base") {
        near(greatest, 0.551, 0.078, "greatest speed of the hand");
        near(reader.value("person", "rightShoulder.x", 1.21), 48.9, 5.1 + TURN, "upper arm at the grasp");
        near(reader.value("person", "rightElbow.bend", 1.21), 42.5, 7.3 + TURN, "elbow at the grasp");
        const [arm, elbow] = ["rightShoulder.x", "rightElbow.bend"].map((name) => reach.map((second) => reader.value("person", name, second)));
        assert.ok(arm !== undefined && elbow !== undefined && correlate(arm, elbow) <= -0.95, "shoulder and elbow move nearly in proportion");
      }
      assert.ok(answersOf(reader, "balanced").every((outcome) => outcome === "met"));
    }
  });
}

for (const { withers, speed, period, stride } of HORSES) {
  test(`walks with two or three hooves on the ground, withers ${withers}`, (): void => {
    const order = [["left", "Fore"], ["right", "Hind"], ["right", "Fore"], ["left", "Hind"]] as const;
    for (const variant of VARIANTS) {
      const reader = createTrialReader(createHorseWalk(withers, variant));
      order.forEach(([side, place], index) => near(onlySpan(reader, `${side}${place}Stands`).start, (index * period) / 4, 0.002, `landing of ${side}${place}`));
      const standing: readonly number[] = within(0, period, 1000).map((second) => reader.relations(second).length);
      assert.ok(standing.every((count) => count === 2 || count === 3), "two or three hooves");
      near(standing.reduce((sum, count) => sum + count, 0) / 1000, 2.44, 0.02, "hooves on the ground");

      const placeOf = (relation: string): number => restsOnGround(reader, relation, "horse", relation.replace(/(Before|Stands|After)$/, "Hoof"))[0]!.z;
      for (const [before, after] of [["leftHindBefore", "leftHindStands"], ["rightForeBefore", "rightForeStands"], ["leftForeStands", "leftForeAfter"], ["rightHindStands", "rightHindAfter"]] as const) {
        const to = placeOf(after);
        const from = placeOf(before);
        const detail = Math.abs(to - from - stride) <= 2 * NEAR ? "" : JSON.stringify({
          variant, from, to, landings: [before, after].map((relation) => {
            const { start, end } = reader.spans(relation)[0]!;
            return { relation, start, end, trunk: reader.frame("horse", null, start).position };
          }),
        });
        near(to - from, stride, 2 * NEAR, `stride to ${after} ${detail}`);
      }
      for (const second of within(0, reader.end, 100)) near(reader.frame("horse", null, second).position.z, speed * second, 0.01, `the trunk at ${second}`);

      // The right fore hoof swings from 0.097 to 0.5 of the pass. Back and others: the carpus folds by 68.7 with a deviation of 5.7.
      if (variant === "base")
        near(Math.max(...within(0.097 * period, 0.5 * period, 100).map((second) => reader.value("horse", "rightForeCarpus.fold", second))), 68.7, 5.7, "fold of the carpus");
    }
  });
}

/** Pearson's coefficient of two lists of equal length. */
function correlate(one: readonly number[], other: readonly number[]): number {
  const mean = (list: readonly number[]): number => list.reduce((sum, value) => sum + value, 0) / list.length;
  const [first, second]: readonly [number, number] = [mean(one), mean(other)];
  const sum = (read: (index: number) => number): number => one.reduce((total, _, index) => total + read(index), 0);
  const [a, b] = [(index: number): number => (one[index] ?? 0) - first, (index: number): number => (other[index] ?? 0) - second] as const;
  return sum((index) => a(index) * b(index)) / Math.sqrt(sum((index) => a(index) ** 2) * sum((index) => b(index) ** 2));
}
