import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedRelation, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { momentAt } from "../internal/test/trial/momentAt";
import { placeBody } from "../internal/test/trial/placeBody";
import { stageLimbWalk } from "../internal/test/trial/stageLimbWalk";
import { turnBy } from "../internal/test/trial/turnBy";

/** The heel wins a tie within one micrometre, then the ball, then the toe. */
function lowest(points: readonly IAutoMovieVector3[]): number {
  return points.reduce((best, point, index) => point.y < points[best]!.y - 1e-6 ? index : best, 0);
}

/** The capture contract of plantPeaks at 0f50041a8a, with a new anchor for each plant and material point. */
function peaks(
  reader: ITrialReader,
  relations: readonly Pick<IAutoMovieStagedRelation, "statement" | "interval">[],
  body = "a",
) {
  const contacts: string[] = [];
  let slip: number | null = null;
  let grounded: number | null = null;
  const counts: number[] = [];
  for (const { statement, interval: { start, end } } of relations) {
    const side = statement.path.at(-1)!.startsWith("left") ? "left" : "right";
    const anchors = new Map<number, IAutoMovieVector3>();
    let n = 0;
    for (; start + n / 24 <= end; ++n) {
      const second = start + n / 24;
      const points = ["Heel", "Ball", "Toe"].map((part) => reader.frame(body, side + part, second).position);
      const index = lowest(points);
      const point = points[index]!;
      if (!anchors.has(index)) contacts.push(side + ["Heel", "Ball", "Toe"][index]!);
      const origin = anchors.get(index) ?? point;
      anchors.set(index, origin);
      const dx = point.x - origin.x;
      const dz = point.z - origin.z;
      slip = Math.max(slip ?? 0, Math.sqrt(dx * dx + dz * dz));
      grounded = Math.max(grounded ?? 0, Math.abs(point.y));
    }
    counts.push(n);
  }
  return { slip, grounded, counts, contacts };
}

/** The point nearest to a wanted one of all that lie within one radius of two centres. */
function nearestWithin(wanted: IAutoMovieVector3, a: IAutoMovieVector3, b: IAutoMovieVector3, radius: number): IAutoMovieVector3 {
  const isWithin = (point: IAutoMovieVector3, centre: IAutoMovieVector3) => AutoMovieGeometryVector3.distance(point, centre) <= radius + 1e-12;
  const onto = (centre: IAutoMovieVector3) =>
    isWithin(wanted, centre) ? wanted : AutoMovieGeometryVector3.addScaled(centre, AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(wanted, centre)), radius);
  // One ball alone decides where its nearest point lies in the other one as well.
  for (const [own, other] of [[a, b], [b, a]] as const)
    if (isWithin(onto(own), other)) return onto(own);
  // Else the point lies on the circle in which both spheres meet.
  const middle = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(a, b), 0.5);
  const axis = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(b, a));
  const from = AutoMovieGeometryVector3.subtract(wanted, middle);
  const half = AutoMovieGeometryVector3.distance(a, b) / 2;
  return AutoMovieGeometryVector3.addScaled(middle, AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.addScaled(from, axis, -AutoMovieGeometryVector3.dot(from, axis))), Math.sqrt(radius * radius - half * half));
}

const plants = (reader: ITrialReader) => reader.compiled.motion.relations.map(({ statement, interval }) =>
  [statement.path.at(-1), interval.start, interval.end]);

const expected = [
  ["leftIn", 0.4, 0.5], ["rightIn", 0.4, 1], ["leftStep", 0.9, 1.5], ["rightStep", 1.4, 1.9],
] as const;

const landingClocks = (reader: ITrialReader) => reader.compiled.motion.instants.flatMap(({ statement, second }) =>
  statement.path.at(-1)?.startsWith("land") && second !== null ? [second] : []);

const lands = (reader: ITrialReader) => reader.compiled.motion.events.flatMap(({ kind, statement, second }) =>
  kind === "instant" && statement.path.at(-1)?.startsWith("land") ? [second] : []);

describe("The three-step limb walk", (): void => {
  test("three planted shoes keep distinct materials at the micrometre boundary", () => {
    const shoes = [
      ["level", [0, -1e-6, 0], "leftHeel", 0],
      ["raised", [0, -2e-6, -2e-6], "leftBall", 2e-6],
      ["tipped", [0, 0, -2e-6], "leftToe", 2e-6],
    ] as const;
    const reader = createTrialReader({
      ...TRIAL_SETTING, id: "soles", end: atMoment("end"),
      statements: [momentAt("end", 1)],
      bodies: shoes.map(([id, heights], x) => placeBody(id, createBlockRig({
        id, mass: null, half: { x: 0.04, y: 0.02, z: 0.12 },
        sites: ["leftHeel", "leftBall", "leftToe"].map((part, i) => ({
          id: part, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: heights[i]!, z: (i - 1) * 0.1 } },
        })),
      }), { place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } }, true)),
    });
    assert.deepEqual(reader.findings, []);
    for (const [id, , contact, height] of shoes) {
      const actual = peaks(reader, [{
        statement: { path: ["leftIn"], passes: [] }, interval: { start: 0, end: 1 },
      }], id);
      assert.deepEqual(actual.contacts, [contact]);
      assert.equal(actual.grounded, height);
      assert.equal(actual.slip, 0);
    }
  });

  for (const layout of ["flat", "marked"] as const) {
    test(`the ${layout} feet resume from every side of a change of support`, (): void => {
      const reader = createTrialReader(stageLimbWalk(layout, "walk"));
      const { motion } = reader.compiled;
      const opened = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(opened.success);
      const player = opened.value;
      const before = player.read({ second: 1.9, side: "left" });
      const after = player.read({ second: 1.9, side: "right" });
      const index = motion.bodies.findIndex(({ id }) => id === "a");
      const first = before.bodies[index];
      const last = after.bodies[index];
      assert.ok(first?.type === "present" && last?.type === "present");
      const jumps = Array.from(first.values, (v, i) => Math.abs(v - last.values[i]!));
      const sites = [1.9, 0.5, 1.4, 1, 0.9, 1.5, 1.9].map((second) => {
        const left = reader.frame("a", "leftFoot", second).position;
        const right = reader.frame("a", "rightFoot", second).position;
        return [
          AutoMovieGeometryVector3.distance(left, { x: 2.1, y: 0.1, z: second < 0.9 ? 0 : second < 1.9 ? 0.3 : 0.6 }),
          AutoMovieGeometryVector3.distance(right, { x: 1.9, y: 0.1, z: second < 1.4 ? 0 : 0.6 }),
        ];
      });
      const errors = peaks(reader, motion.relations);
      const z = reader.frame("a", null, 1.9).position.z;
      const data = JSON.stringify({ sites, jumps, z, errors, findings: reader.findings });
      assert.deepEqual(landingClocks(reader), [0.9, 1.4, 1.9], data);
      assert.deepEqual(lands(reader), [0.9, 1.4, 1.9], data);
      assert.deepEqual(plants(reader), expected, data);
      assert.equal(before.relations.length, 1);
      assert.equal(after.relations.length, 0);
      assert.deepEqual(player.read({ second: 1.9, side: "right" }), after);
      assert.deepEqual(peaks(reader, []), { slip: null, grounded: null, counts: [], contacts: [] });
      assert.deepEqual(errors.counts, expected.map(([, start, end]) =>
        1 + Math.floor((end - start) * 24)), data);
      assert.deepEqual(reader.findings, [], data);
      assert.equal(z, 0.6, data);
      assert.ok(jumps.length > 0 && jumps.every((jump) => jump <= 1e-9), data);
      const { distance } = reader.staging.tolerance;
      for (const [left, right] of sites) {
        assert.ok(left! <= distance, `leftFoot: ${data}`);
        assert.ok(right! <= distance, `rightFoot: ${data}`);
      }
      assert.ok(errors.slip !== null && errors.slip <= distance, `slip: ${data}`);
      assert.ok(errors.grounded !== null && errors.grounded <= distance, `grounded: ${data}`);
    });

    test(`the ${layout} feet stay on the ground after the closing step`, (): void => {
      const hold = createTrialReader(stageLimbWalk(layout, "hold"));
      assert.deepEqual(plants(hold), [...expected, ["rightHold", 1.9, 2.9], ["leftHold", 1.9, 2.9]]);
      assert.deepEqual(hold.findings, []);
    });

    test(`calling off the ${layout} walk in flight removes later steps and keeps the last root`, (): void => {
      const cut = createTrialReader(stageLimbWalk(layout, "cut"));
      const before = cut.frame("a", null, 1.2, "left");
      const after = cut.frame("a", null, 1.3);
      const opened = AutoMovieKinematicsMotionPlaying.prepare({ motion: cut.compiled.motion });
      assert.ok(opened.success);
      const atCut = (side: "left" | "right") => opened.value.read({ second: 1.2, side });
      const right = atCut("right");
      const left = atCut("left");
      assert.equal(left.relations.length, 1);
      assert.equal(right.relations.length, 0);
      assert.deepEqual(atCut("right"), right);
      assert.deepEqual(atCut("left"), left);
      assert.deepEqual(cut.frame("a", null, 1.2, "right"), before);
      const data = JSON.stringify({ planted: plants(cut), landed: lands(cut), before, after, findings: cut.findings });
      assert.deepEqual(landingClocks(cut), [0.9, 1.4, 1.9], data);
      assert.deepEqual(lands(cut), [0.9], data);
      assert.deepEqual(plants(cut), [expected[0], expected[1], ["leftStep", 0.9, 1.2]], data);
      assert.deepEqual(after, before, data);
      assert.deepEqual(cut.findings, []);
    });

    test(`the ${layout} leg takes a new target after the last step`, (): void => {
      const kick = createTrialReader(stageLimbWalk(layout, "kick"));
      const ankle = kick.frame("a", "leftFoot", 1.8).position;
      const gap = AutoMovieGeometryVector3.distance(ankle, { x: 2.1, y: 0.2, z: 0.7 });
      assert.deepEqual(kick.relations(1.8), []);
      // The kick starts after landing. The other sole must still hold its original
      // mark through the first landing, including both sides of the support change.
      const right = Array.from({ length: 19 }, (_, frame) => frame / 30).flatMap((second) =>
        (["left", "right"] as const).filter((side) => side === "left" ? second > 0 : second < 0.6)
          .map((side) => {
            const sole = kick.frame("a", "rightSole", second, side).position;
            return {
              second, side, sole, root: kick.frame("a", null, second, side).position,
              miss: Math.max(Math.abs(sole.x - 1.9), Math.abs(sole.y), Math.abs(sole.z)),
            };
          }));
      const distance = kick.staging.tolerance.distance;
      const index = right.findIndex(({ miss }) => miss > distance);
      const declared = stageLimbWalk(layout, "plain");
      const plain = createTrialReader({ ...declared, statements: declared.statements.map((one) =>
        one.type === "instant" && one.id === "last" ? momentAt("last", 2.5) : one) });
      // The same walk and horizon without the two later goals isolate their first effect on stance.
      const times = (reader: ITrialReader) => {
        const { curves, bodies } = reader.compiled.motion;
        const body = bodies.find(({ id }) => id === "a")!;
        return Array.from(new Set([...body.coordinates, ...body.placements.map(({ place }) => place)].flatMap((curve) => curve < 0 ? [] :
          Array.from(curves[curve]!.times).filter((second) => second >= 0.4 && second <= 0.6)))).sort((a, b) => a - b);
      };
      const knots = { plain: times(plain), kick: times(kick) };
      const support = [...new Set([...knots.plain, ...knots.kick, 0.5])].sort((a, b) => a - b)
        .flatMap((second) => (["left", "right"] as const).filter((side) => second < 0.6 || side === "left").map((side) => {
          const read = (reader: ITrialReader) => ({
            sole: reader.frame("a", "rightSole", second, side).position,
            root: reader.frame("a", null, second, side).position,
            knee: reader.frame("a", "rightLowerLeg", second, side).position,
          });
          return { second, side, plain: read(plain), kick: read(kick) };
        }));
      const different = support.find(({ plain, kick }) => AutoMovieGeometryVector3.distance(plain.sole, kick.sole) > distance ||
        AutoMovieGeometryVector3.distance(plain.root, kick.root) > distance);
      const off = support.find(({ kick: { sole } }) => AutoMovieGeometryVector3.distance(sole, { x: 1.9, y: 0, z: 0 }) > distance);
      const data = JSON.stringify({
        gap, ankle, knots, different, off, plain: plain.findings, findings: kick.findings, support: kick.spans("rightIn"),
        first: right[index], previous: right[index - 1], landing: right.filter(({ second }) => second === 0.5),
      });
      assert.ok(kick.findings.length === 0 && gap <= distance, data);
      assert.deepEqual(kick.spans("rightIn"), [{ start: 0, end: 0.6 }], data);
      assert.ok(right.every(({ miss }) => miss <= distance), data);
      assert.ok(support.length > 0 && !off, data);
      assert.deepEqual(plain.findings, [], data);
    });
  }

  const reference = () => {
    const plain = createTrialReader(stageLimbWalk("marked", "plain"));
    const reads: readonly (readonly [number, AutoMovieCompilerSide])[] =
      [[2, "right"], [0.6, "right"], [1.5, "left"], [1.5, "right"], [1, "right"], [0.3, "right"]];
    const samples = reads.map(([second, side]) => {
      const at = (part: string | null) => plain.frame("a", part, second, side).position;
      return {
        second, side, under: at(null),
        stood: [at("leftFoot"), at("rightFoot")],
        hips: [at("leftUpperLeg"), at("rightUpperLeg")],
      };
    });
    return { findings: plain.findings, samples };
  };
  let baseline: ReturnType<typeof reference> | undefined;
  for (const action of ["crouch", "turn"] as const)
    for (const order of ["overlay", "after", "before"] as const)
      test(`a ${action} keeps both ankles on the marked walk in the ${order} order`, (): void => {
        const plain = baseline ??= reference();
        const both = createTrialReader(stageLimbWalk("marked", action, order));
        const samples = plain.samples.map(({ second, side, under, stood, hips }) => {
          const { position, rotation } = both.frame("a", null, second, side);
          const wanted = { ...under, y: under.y - (action === "crouch" ? 0.05 : 0) };
          const turned = (point: IAutoMovieVector3) =>
            AutoMovieGeometryQuaternion.rotateVector(turnBy("y", action === "turn" ? 20 : 0), AutoMovieGeometryVector3.subtract(point, under));
          // The hips turn with the root, so a stretched leg may no longer reach its ankle from where the root was.
          const [a, b] = hips.map((hip, index) => AutoMovieGeometryVector3.subtract(stood[index]!, turned(hip)));
          // Both stands end with the last step, at 1.5 s. Behind it the legs go along with the root.
          const holds = second <= 1.5;
          const root = AutoMovieGeometryVector3.distance(position, holds ? nearestWithin(wanted, a!, b!, 0.8) : wanted);
          const yaw = 2 * AutoMovieGeometryMath.atan2(rotation.y, rotation.w) * 180 / Math.PI;
          const ankles = ["leftFoot", "rightFoot"].map((foot, index) =>
            AutoMovieGeometryVector3.distance(holds ? stood[index]! : AutoMovieGeometryVector3.add(wanted, turned(stood[index]!)), both.frame("a", foot, second, side).position));
          return { second, side, root, yaw, ankles };
        });
        const { distance } = both.staging.tolerance;
        assert.ok(
          plain.findings.length === 0 && both.findings.length === 0 &&
          samples.every(({ root, yaw, ankles }) => root <= distance && Math.abs(yaw - (action === "turn" ? 20 : 0)) <= 1e-6 &&
            ankles.every((miss) => miss <= distance)),
          JSON.stringify({ plain: plain.findings, layered: both.findings, samples }),
        );
      });
});
