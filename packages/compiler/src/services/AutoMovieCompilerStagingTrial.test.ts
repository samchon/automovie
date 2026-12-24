import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createExcavatorGrade } from "../internal/test/trial/createExcavatorGrade";
import { createExcavatorHold } from "../internal/test/trial/createExcavatorHold";
import { createExcavatorPipe } from "../internal/test/trial/createExcavatorPipe";
import { createHorseHold } from "../internal/test/trial/createHorseHold";
import { createHorseStick } from "../internal/test/trial/createHorseStick";
import { createHorseWalk } from "../internal/test/trial/createHorseWalk";
import { createPersonGlass } from "../internal/test/trial/createPersonGlass";
import { createPersonHold } from "../internal/test/trial/createPersonHold";
import { createPersonStrike } from "../internal/test/trial/createPersonStrike";
import { createPersonWalk } from "../internal/test/trial/createPersonWalk";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { measureOverhang } from "../internal/test/trial/measureOverhang";
import { readExcavatorAngles } from "../internal/test/trial/readExcavatorAngles";
import { readRig } from "../internal/test/trial/readRig";
import { TRIAL_SIDES } from "../internal/test/trial/TRIAL_SIDES";
import type { TrialSide } from "../internal/test/trial/TrialSide";
import type { TrialVariant } from "../internal/test/trial/TrialVariant";

/*
 * Three bodies with three tasks each: something is held, contacts begin and end,
 * something changes its holder. A strike from two footholds comes last.
 *
 * Every expected number is measured on the played motion and follows from the
 * declaration, from a law or from a published measurement. None is an output of the
 * engine. The rigs are plain ones, so no result says that a motion looks natural.
 */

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

const MACHINES: readonly number[] = [1, 0.5];

/** Metres by which the front foothold of the strike is moved. */
const FOOTHOLDS: readonly number[] = [0, 0.2];

/** Metres and degrees that every staging of the trial allows. */
const NEAR: number = 0.005;
const TURN: number = 1;

const ALL: readonly IAutoMovieStaging[] = [
  ...VARIANTS.flatMap((variant) => [
    ...PEOPLE.flatMap(({ stature, mass }) => [
      createPersonHold(stature, mass, variant), createPersonWalk(stature, mass, variant), createPersonGlass(stature, mass, variant),
    ]),
    ...HORSES.flatMap(({ withers }) => [
      createHorseHold(withers, variant), createHorseWalk(withers, variant),
      createHorseStick(withers, variant, "left"), createHorseStick(withers, variant, "right"),
    ]),
    ...MACHINES.flatMap((scale) => [createExcavatorHold(scale, variant), createExcavatorGrade(scale, variant), createExcavatorPipe(scale, variant)]),
  ]),
  ...PEOPLE.flatMap(({ stature, mass }) => FOOTHOLDS.map((forward) => createPersonStrike(stature, mass, forward))),
];

const opened: Map<IAutoMovieStaging, ITrialReader> = new Map();

/** The reader of one of all, compiled once. */
function open(staging: IAutoMovieStaging): ITrialReader {
  const reader: ITrialReader = opened.get(staging) ?? createTrialReader(staging);
  opened.set(staging, reader);
  return reader;
}

/** Some seconds of an interval, evenly apart, without its ends. */
function within(start: number, end: number, count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => start + ((index + 1) * (end - start)) / (count + 1));
}

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} instead of ${expected} within ${tolerance}`);
}

function distance(one: IAutoMovieVector3, other: IAutoMovieVector3): number {
  return Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
}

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

/** A part stays at one place on the ground for as long as each hold of its relation lasts. Its places are returned. */
function restsOnGround(reader: ITrialReader, relation: string, body: string, site: string): readonly IAutoMovieVector3[] {
  const spans = reader.spans(relation);
  assert.ok(spans.length > 0, `${relation} never holds`);
  return spans.map(({ start, end }) => {
    const middle: IAutoMovieVector3 = reader.frame(body, site, (start + end) / 2).position;
    near(middle.y, 0, NEAR, `${relation} lies on the ground`);
    for (const second of [start, ...within(start, end, 40)])
      assert.ok(distance(reader.frame(body, site, second).position, middle) <= NEAR, `${relation} slips at ${second}`);
    return middle;
  });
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

/** What one reader shows on one side, the other shows on the other side. Both may be the same reader. */
function mirrors(one: ITrialReader, other: ITrialReader, body: string, count: number): void {
  const rig = readRig(one.staging, body);
  const [symmetry] = rig.symmetries ?? [];
  const [resolved] = one.compiled.motion.bodies.filter(({ id }) => id === body);
  assert.ok(symmetry !== undefined && resolved !== undefined);
  for (const second of within(0, one.end, count)) {
    near(one.frame(body, null, second).position.x, -other.frame(body, null, second).position.x, NEAR, `root of the ${body} at ${second}`);
    for (const { of, axis } of resolved.rig.coordinates) {
      const partner: string = symmetry.parts.find(({ from }) => from === of)?.to ?? of;
      const factor: number = symmetry.values.find(({ coordinate }) => coordinate.of === of && coordinate.axis === axis)?.factor ?? 1;
      near(one.value(body, `${of}.${axis}`, second), factor * other.value(body, `${partner}.${axis}`, second), TURN, `mirrored ${of}.${axis} at ${second}`);
    }
  }
}

function answersOf(reader: ITrialReader, statement: string): readonly string[] {
  const answers = reader.compiled.report.statements
    .filter(({ statement: address }) => address.path.at(-1) === statement)
    .flatMap((row) => row.answers.map(({ outcome }) => outcome.type));
  assert.ok(answers.length > 0, `${statement} has an answer`);
  return answers;
}

function hoovesStand(reader: ITrialReader, withers: number): void {
  for (const { side, sign } of TRIAL_SIDES) for (const [place, z] of [["Fore", 0.4065], ["Hind", -0.4065]] as const) {
    const [rests] = restsOnGround(reader, `${side}${place}Stands`, "horse", `${side}${place}Hoof`);
    assert.ok(rests !== undefined);
    near(rests.x, sign * 0.105 * withers, NEAR, `${side}${place} stands under its limb`);
    near(rests.z, z * withers, NEAR, `${side}${place} stands under its limb`);
  }
}

describe("Trial of the core", (): void => {
  test("every rig is admitted and every staging is read", (): void => {
    for (const staging of ALL) {
      const rigs: Record<string, IAutoMovieResolvedRig> = {};
      for (const { id } of staging.bodies) {
        const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: readRig(staging, id) });
        assert.ok(admitted.success, `${id} of ${staging.id}`);
        rigs[id] = admitted.value;
      }
      assert.ok(AutoMovieKinematicsStagingReading.read({ staging, rigs }).success, staging.id);
    }
  });

  test("every contact, way and demand is met, and no field stays unread", (): void => {
    for (const staging of ALL) {
      const reader = open(staging);
      for (const [id, statement] of reader.statements)
        if (statement.type === "relation" || statement.type === "path" || (statement.type === "goal" && statement.rank === 100))
          assert.ok(answersOf(reader, id).every((outcome) => outcome === "met"), `${id} of ${staging.id}`);
      for (const { statement, unread } of reader.compiled.report.statements)
        assert.deepEqual(unread, [], `${statement.path.join("/")} of ${staging.id}`);
    }
  });

  test("no coordinate leaves its range on the way", (): void => {
    for (const staging of ALL) {
      const reader = open(staging);
      for (const { id, rig } of reader.compiled.motion.bodies) for (const { of, axis, least, most } of rig.coordinates)
        for (const second of [0, ...within(0, reader.end, 100), reader.end]) {
          const value: number = reader.value(id, `${of}.${axis}`, second);
          assert.ok(value >= least - 1e-6 && value <= most + 1e-6, `${of}.${axis} of ${staging.id} at ${second}: ${value}`);
        }
    }
  });
});

describe("Trial of the core: the machine", (): void => {
  for (const scale of MACHINES) {
    test(`holds its teeth on a level line by the law of cosines, scale ${scale}`, (): void => {
      const readers = VARIANTS.map((variant) => createTrialReader(createExcavatorHold(scale, variant)));
      for (const reader of readers) {
        near(reader.end, 8, 1e-9, "end");
        for (const second of within(0, 8, 200)) {
          const { position } = reader.frame("machine", "teeth", second);
          near(position.x, 0, NEAR, `teeth beside the line at ${second}`);
          near(position.y, 0, NEAR, `teeth on the ground at ${second}`);
          const expected = readExcavatorAngles(position.z / scale, 0, -60);
          for (const joint of ["boom", "stick", "bucket"] as const)
            near(reader.value("machine", `${joint}.${joint}`, second), expected[joint], 0.1, `${joint} at ${second}`);
          near(reader.value("machine", "swing.swing", second), 0, 0.1, `swing at ${second}`);
        }
        // Eight seconds with two ramps of three: 3 m at 3 / (8 - 3) m/s, and half the way at half the time.
        near(reader.frame("machine", "teeth", 0).position.z, 9 * scale, NEAR, "teeth at the begin");
        near(reader.frame("machine", "teeth", 4).position.z, 7.5 * scale, NEAR, "teeth in the middle");
        near(reader.frame("machine", "teeth", 8).position.z, 6 * scale, NEAR, "teeth at the end");
        near(speedOf(reader, "machine", "teeth", 4), 0.6 * scale, 0.01 * scale, "speed of the teeth");
      }
      const [base, bare] = readers;
      assert.ok(base !== undefined && bare !== undefined);
      for (const second of within(0, 8, 50)) for (const joint of ["boom.boom", "stick.stick", "bucket.bucket"])
        near(base.value("machine", joint, second), bare.value("machine", joint, second), 0.1, `${joint} with and without a base at ${second}`);
    });

    test(`grades three equal lines at the limits of its hinges, scale ${scale}`, (): void => {
      const limits = [["swing", 59.4], ["boom", 16], ["stick", 23], ["bucket", 23]] as const;
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createExcavatorGrade(scale, variant));
        const cuts = reader.spans("cut");
        assert.equal(cuts.length, 3);
        const begins: readonly number[] = [...cuts.map(({ start }) => start), reader.end];
        cuts.forEach(({ start, end }, pass) => {
          const angle: number = (pass * 8 * Math.PI) / 180;
          const along = (second: number): number => {
            const { x, z } = reader.frame("machine", "teeth", second).position;
            return x * Math.sin(angle) + z * Math.cos(angle);
          };
          near(along(start), 9 * scale, NEAR, `begin of line ${pass}`);
          near(along(end), 6 * scale, NEAR, `end of line ${pass}`);
          for (const second of within(start, end, 60)) {
            const { x, y, z } = reader.frame("machine", "teeth", second).position;
            near(y, 0, NEAR, `teeth on the ground at ${second}`);
            near(x * Math.cos(angle) - z * Math.sin(angle), 0, NEAR, `teeth beside line ${pass} at ${second}`);
          }
          const next: number = begins[pass + 1] ?? reader.end;
          near(Math.max(...within(end, next, 400).map((second) => reader.frame("machine", "teeth", second).position.y)), scale, NEAR, `height of the way back ${pass}`);

          near(next - start, (begins[1] ?? 0) - (begins[0] ?? 0), 0.001, `seconds of pass ${pass}`);
          for (const second of within(0, next - start, 40)) for (const [joint] of limits)
            near(
              reader.value("machine", `${joint}.${joint}`, start + second), reader.value("machine", `${joint}.${joint}`, second) + (joint === "swing" ? 8 * pass : 0),
              0.1, `${joint} of pass ${pass} at ${second}`,
            );
        });

        // A way is fastest when some hinge is at its greatest speed or acceleration, which is half its speed in a second.
        // From one limit to the next a sample may fall between both.
        const step: number = 0.002;
        const used: readonly number[] = within(step, reader.end - step, 400).map((second) => Math.max(...limits.map(([joint, speed]) => {
          const rate = (at: number): number => reader.rate("machine", `${joint}.${joint}`, at);
          return Math.max(Math.abs(rate(second)) / speed, Math.abs(rate(second + step) - rate(second - step)) / (2 * step) / (speed / 2));
        })));
        assert.ok(used.every((share) => share <= 1.02), "no hinge beyond its limit");
        assert.ok(used.filter((share) => share >= 0.97).length >= 0.95 * used.length, "some hinge at its limit");
      }
    });

    test(`carries a pipe a quarter turn around, scale ${scale}`, (): void => {
      const holders: readonly string[] = ["onA", "hangs", "onB"];
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createExcavatorPipe(scale, variant));
        const [grip, up, over, lay] = ["grip", "up", "over", "lay"].map((id) => reader.moment(id));
        assert.ok(grip !== undefined && up !== undefined && over !== undefined && lay !== undefined);
        for (const [second, height] of [[grip, 1], [up, 2], [over, 2], [lay, 1]] as const) {
          const expected = readExcavatorAngles(7, height, -90);
          for (const joint of ["boom", "stick", "bucket"] as const)
            near(reader.value("machine", `${joint}.${joint}`, second), expected[joint], TURN, `${joint} at ${second}`);
        }
        // The swing speeds up for two seconds to 59.4 degrees per second and slows down alike.
        const least: number = 90 / 59.4 + 59.4 / 29.7;
        assert.ok(over - up >= least - 0.001 && over - up <= 1.05 * least, `the swing takes ${over - up} seconds`);
        for (const second of within(up, over, 50)) for (const joint of ["boom", "stick", "bucket"])
          near(reader.value("machine", `${joint}.${joint}`, second), reader.value("machine", `${joint}.${joint}`, up), 0.5, `${joint} rests while the house turns`);

        heldBy(reader, grip / 2, holders, ["onA"]);
        heldBy(reader, grip + 0.025, holders, ["onA", "hangs"]);
        heldBy(reader, (up + over) / 2, holders, ["hangs"]);
        heldBy(reader, lay - 0.025, holders, ["hangs", "onB"]);
        heldBy(reader, (lay + reader.end) / 2, holders, ["onB"]);
        changesWithoutJump(reader, "pipe", holders);
        for (const second of within(0, reader.end, 100)) assert.ok(tilt(reader.frame("pipe", null, second), { x: 0, y: 1, z: 0 }) <= TURN, `the pipe leans at ${second}`);
        for (const second of within(grip, lay, 100))
          assert.ok(distance(reader.frame("pipe", "eye", second).position, reader.frame("machine", "hook", second).position) <= NEAR, `the eye leaves the hook at ${second}`);
        assert.ok(distance(reader.frame("pipe", "eye", 0).position, { x: 0, y: scale, z: 7 * scale }) <= NEAR, "the pipe begins on the first stand");
        assert.ok(distance(reader.frame("pipe", "eye", reader.end).position, { x: 7 * scale, y: scale, z: 0 }) <= NEAR, "the pipe ends on the second stand");
      }
    });
  }
});

describe("Trial of the core: the person", (): void => {
  for (const { stature, mass, speed, step, period } of PEOPLE) {
    test(`lifts a box between both palms, stature ${stature}`, (): void => {
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createPersonHold(stature, mass, variant));
        near(reader.frame("box", null, 0.5).position.y, 0.55 * stature, NEAR, "the box before the lift");
        near(reader.frame("box", null, 1.5).position.y, 0.55 * stature + 0.25, NEAR, "the box half way");
        near(reader.frame("box", null, 2.5).position.y, 0.55 * stature + 0.5, NEAR, "the box after the lift");
        // An eased way is three cubic pieces and is fastest in its middle, at 1.829 times its mean speed.
        near(speedOf(reader, "box", null, 1.5), (1.829 * 0.5) / 2, 0.005, "speed of the box");
        for (const second of within(0, reader.end, 199)) {
          for (const { side } of TRIAL_SIDES)
            assert.ok(distance(reader.frame("person", `${side}Palm`, second).position, reader.frame("box", side, second).position) <= NEAR, `${side} palm leaves the box at ${second}`);
          assert.ok(measureOverhang(reader, ["person", "box"], second) <= 0.01, `nothing bears the person at ${second}`);
        }
        for (const { side } of TRIAL_SIDES) for (const part of ["Heel", "Toes"]) restsOnGround(reader, `${side}${part}Stands`, "person", `${side}${part}`);
        mirrors(reader, reader, "person", 60);
        assert.ok(answersOf(reader, "balanced").every((outcome) => outcome === "met"));
      }
    });

    test(`walks with equal steps, stature ${stature}`, (): void => {
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createPersonWalk(stature, mass, variant));
        near(reader.end, 2.5 * period, 0.003, "end");
        const heels = TRIAL_SIDES.flatMap(({ side }) => [`${side}Heel`, ...(side === "left" ? ["leftHeelAfter"] : [])].flatMap((relation) => {
          const places = restsOnGround(reader, relation, "person", `${side}Heel`);
          return reader.spans(relation).map(({ start }, index) => ({ side, start, place: places[index] }));
        })).sort((one, two) => one.start - two.start);
        assert.deepEqual(heels.map(({ side }) => side), ["left", "right", "left", "right", "left"]);
        heels.forEach(({ start, place }, index) => {
          near(start, (index * period) / 2, 0.003, `landing ${index}`);
          near(place.z - heels[0].place.z, index * step, 2 * NEAR, `step ${index}`);
        });
        for (const relation of ["leftToes", "rightToes", "rightToesBefore", "leftToesAfter"])
          restsOnGround(reader, relation, "person", relation.startsWith("left") ? "leftToes" : "rightToes");

        // Each foot stands for 0.62 of a pass, so both stand for 2 x 0.62 - 1.
        const both = within(0, 2 * period, 1000).filter((second) => {
          const standing = reader.relations(second);
          return TRIAL_SIDES.every(({ side }) => standing.some((relation) => relation.startsWith(side)));
        });
        near(both.length / 1000, 0.24, 0.01, "share with both feet on the ground");

        near((reader.mass(["person"], reader.end).z - reader.mass(["person"], 0).z) / reader.end, speed, 0.01, "mean speed of the mass");
        for (const second of within(0, reader.end, 200)) assert.ok(measureOverhang(reader, ["person"], second) <= 0.02, `nothing bears the person at ${second}`);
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
          for (const second of within(start, end, 60))
            near(distance(reader.frame("glass", null, second).position, reader.frame("person", `${side}Palm`, second).position), Math.hypot(0.035, 0.02), NEAR, `${relation} at ${second}`);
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

    test(`strikes the same place from another foothold, stature ${stature}`, (): void => {
      const target: IAutoMovieVector3 = { x: -0.129 * stature, y: 0.7 * stature, z: 0.32 * stature };
      for (const forward of FOOTHOLDS) {
        const reader = createTrialReader(createPersonStrike(stature, mass, forward));
        const contact: number = reader.moment("contact");
        const [front] = restsOnGround(reader, "frontStands", "person", "leftToes");
        const [rear] = restsOnGround(reader, "rearStands", "person", "rightToes");
        assert.ok(front !== undefined && rear !== undefined);
        near(front.z, 0.2 * stature + forward, NEAR, "front foothold");
        near(rear.z, -0.15 * stature, NEAR, "rear foothold");
        assert.ok(distance(reader.frame("person", "rightKnuckles", contact).position, target) <= NEAR, "the fist meets its place");
        const root: IAutoMovieVector3 = reader.frame("person", null, contact).position;
        near(root.x, (front.x + rear.x) / 2, 0.05 + NEAR, "hips between the feet");
        near(root.z, (front.z + rear.z) / 2, 0.05 + NEAR, "hips between the feet");
        const facing: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(reader.frame("person", "chest", contact).rotation, { x: 0, y: 0, z: 1 });
        near((Math.atan2(facing.x, facing.z) * 180) / Math.PI, 0, 8 + TURN, "the chest faces the target");
      }
    });
  }
});

describe("Trial of the core: the horse", (): void => {
  for (const { withers, speed, period, stride } of HORSES) {
    test(`lifts a stick in its mouth, withers ${withers}`, (): void => {
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createHorseHold(withers, variant));
        const height = (second: number): number => reader.frame("stick", null, second).position.y;
        near(height(0.5), 0.55 * withers, NEAR, "the stick before the lift");
        near(height(2.5) - height(0.5), 0.4, NEAR, "rise of the stick");
        hoovesStand(reader, withers);
        for (const { rig } of reader.compiled.motion.bodies.filter(({ id }) => id === "horse")) for (const { of, axis } of rig.coordinates)
          if (/^(left|right)/.test(of)) near(reader.value("horse", `${of}.${axis}`, reader.end), reader.value("horse", `${of}.${axis}`, 0), TURN, `${of}.${axis} at both ends`);
        for (const second of within(0, reader.end, 100))
          assert.ok(distance(reader.frame("stick", "grip", second).position, reader.frame("horse", "mouth", second).position) <= NEAR, `the mouth loses the stick at ${second}`);
      }
    });

    test(`walks with two or three hooves on the ground, withers ${withers}`, (): void => {
      const order = [["left", "Fore"], ["right", "Hind"], ["right", "Fore"], ["left", "Hind"]] as const;
      for (const variant of VARIANTS) {
        const reader = createTrialReader(createHorseWalk(withers, variant));
        order.forEach(([side, place], index) => near(onlySpan(reader, `${side}${place}Stands`).start, (index * period) / 4, 0.002, `landing of ${side}${place}`));
        const standing: readonly number[] = within(0, period, 1000).map((second) => reader.relations(second).length);
        assert.ok(standing.every((count) => count === 2 || count === 3), "two or three hooves");
        near(standing.reduce((sum, count) => sum + count, 0) / 1000, 2.44, 0.02, "hooves on the ground");

        const placeOf = (relation: string): number => restsOnGround(reader, relation, "horse", relation.replace(/(Before|Stands|After)$/, "Hoof"))[0].z;
        for (const [before, after] of [["leftHindBefore", "leftHindStands"], ["rightForeBefore", "rightForeStands"], ["leftForeStands", "leftForeAfter"], ["rightHindStands", "rightHindAfter"]] as const)
          near(placeOf(after) - placeOf(before), stride, 2 * NEAR, `stride to ${after}`);
        for (const second of within(0, reader.end, 100)) near(reader.frame("horse", null, second).position.z, speed * second, 0.01, `the trunk at ${second}`);

        // The right fore hoof swings from 0.097 to 0.5 of the pass. Back and others: the carpus folds by 68.7 with a deviation of 5.7.
        if (variant === "base")
          near(Math.max(...within(0.097 * period, 0.5 * period, 100).map((second) => reader.value("horse", "rightForeCarpus.fold", second))), 68.7, 5.7, "fold of the carpus");
      }
    });

    test(`carries a stick from stand to stand, withers ${withers}`, (): void => {
      const holders: readonly string[] = ["onA", "bites", "onB"];
      for (const variant of VARIANTS) {
        const readers: Readonly<Record<TrialSide, ITrialReader>> = {
          left: createTrialReader(createHorseStick(withers, variant, "left")), right: createTrialReader(createHorseStick(withers, variant, "right")),
        };
        for (const { side, sign } of TRIAL_SIDES) {
          const reader = readers[side];
          for (const [second, expected] of [[1, ["onA"]], [1.525, ["onA", "bites"]], [3, ["bites"]], [4.375, ["bites", "onB"]], [5, ["onB"]]] as const)
            heldBy(reader, second, holders, expected);
          changesWithoutJump(reader, "stick", holders);
          const high: number = 0.6 * withers + 0.01;
          for (const [second, x, y] of [[0, sign, high], [2.2, sign, high + 0.2], [3.7, -sign, high + 0.2], [reader.end, -sign, high]] as const)
            assert.ok(distance(reader.frame("stick", null, second).position, { x: 0.3 * x, y, z: 0.75 * withers }) <= NEAR, `the stick at ${second}`);
          for (const second of within(1.5, 4.4, 100)) near(tilt(reader.frame("stick", null, second), { x: 1, y: 0, z: 0 }), 90, 1 + TURN, `the stick leans at ${second}`);
          hoovesStand(reader, withers);
        }
        mirrors(readers.left, readers.right, "horse", 60);
      }
    });

    test(`is never called balanced while its masses are unknown, withers ${withers}`, (): void => {
      const reader = createTrialReader(createHorseWalk(withers, "base"));
      assert.ok(answersOf(reader, "balanced").every((outcome) => outcome === "untested"));
    });
  }
});

/** Pearson's coefficient of two lists of equal length. */
function correlate(one: readonly number[], other: readonly number[]): number {
  const mean = (list: readonly number[]): number => list.reduce((sum, value) => sum + value, 0) / list.length;
  const [first, second]: readonly [number, number] = [mean(one), mean(other)];
  const sum = (read: (index: number) => number): number => one.reduce((total, _, index) => total + read(index), 0);
  const [a, b] = [(index: number): number => (one[index] ?? 0) - first, (index: number): number => (other[index] ?? 0) - second] as const;
  return sum((index) => a(index) * b(index)) / Math.sqrt(sum((index) => a(index) ** 2) * sum((index) => b(index) ** 2));
}
