import { AutoMovieGeometryMath, AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanObliqueTapes } from "./fitHumanObliqueTapes";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanShoulder } from "./layHumanShoulder";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
const SHOULDER: AutoMovieVector3Tuple = [160, 1290, 0];
/** A humerus of 250 mm. */
const HUMERUS: number = 250;
/** The joints of an arm that is raised from the side by an angle in degrees. */
const raised = (angle: number): AutoMovieVector3Tuple[] => {
  const [out, down]: [number, number] = [AutoMovieGeometryMath.sin(angle * Math.PI / 180), -AutoMovieGeometryMath.cos(angle * Math.PI / 180)];
  return [[20, 1290, 0], SHOULDER, ...[HUMERUS, 2 * HUMERUS].map((way): AutoMovieVector3Tuple => [SHOULDER[0] + way * out, SHOULDER[1] + way * down, 0])];
};
const ARM: readonly AutoMovieVector3Tuple[] = raised(45);
const BODY: IAutoMovieHumanBodyMeasures = {
  ...humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS),
  biacromialBreadth: 362, acromialHeight: 1335, bideltoidBreadth: 432, axillaHeight: 1235, axillaryArmCircumference: 292, upperArmCircumference: 282,
};
/** Directions of the outer side of an arm, in degrees. */
const TURNS: readonly number[] = Array.from({ length: 31 }, (_, i) => 135 + 3 * i);
/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;

/** The law keeps the stations of the form in their order. */
const ARMPIT: number = HUMAN_ARM_FORM.stations.findIndex(({ girth }) => girth.axillaryArmCircumference === 1);
/** How far the arm's outer side lies from the bone at the axillary girth. */
const outsideOf = (change: Partial<IAutoMovieHumanBodyMeasures>): number => {
  const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...BODY, ...change });
  return form.stations[ARMPIT]!.outside!;
};

describe("layHumanShoulder", (): void => {
  test("a stated crest moves along the same humerus and reports a bounded breadth", () => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    // A straight centreline makes the transverse half breadth directly readable.
    const arm = raised(0);
    arm[0] = [SHOULDER[0], SHOULDER[1] + 140, SHOULDER[2]];
    const draw = (deltoidHeight: number, bideltoidBreadth: number, biacromialBreadth = BODY.biacromialBreadth) =>
      layHumanShoulder(HUMAN_ARM_FORM, arm, {
        ...BODY, axillaHeight: 1200, deltoidHeight, bideltoidBreadth, biacromialBreadth,
      }, undefined, notes);
    const high = draw(60, 432);
    const low = draw(75, 432);
    assert.ok(high.stations[ARMPIT - 1]!.place < low.stations[ARMPIT - 1]!.place);
    assert.deepEqual(high.stations.slice(ARMPIT + 2), low.stations.slice(ARMPIT + 2));
    for (const bone of [362, 374])
      for (const breadth of [416, 432]) {
        const crest = draw(75, breadth, bone).stations[ARMPIT - 1]!;
        assert.ok(Math.abs(SHOULDER[0] + crest.outside! - breadth / 2) < CALLIPER);
      }
    assert.equal(notes.length, 0);
    assert.deepEqual(draw(75, 600), draw(75, 700));
    assert.equal(notes.length, 2);
    const residuals = notes.map(({ detail }) => Number(/residual (-?[\d.]+) mm/.exec(detail)?.[1]));
    assert.ok(residuals[0]! < 0);
    assert.ok(Math.abs(residuals[0]! - residuals[1]! - 50) < 1e-9);
    draw(160, 432);
    assert.ok(notes.some(({ contract }) => contract.includes("section passes through")));
  });

  test("repeated readings on one scale balance the two extreme perimeter errors in either order", () => {
    const tube = prepareHumanLimbTube(layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY), ARM, AHEAD, BODY);
    // Diameters in a ratio of two. At scale 1.1 the two target
    // perimeters miss by +10 and -10 mm, the smallest possible maximum.
    const read = (asked: number, level: number) => ({
      tape: "arm", level, asked, read: (one: IHumanLimbTube) => one.girdle * level,
    });
    const a = read(100, 1);
    const b = read(230, 2);
    for (const tapes of [[a, b], [b, a], [a, a, b]]) {
      const misses: number[] = [];
      const fitted = fitHumanObliqueTapes(tapes, (factors) => ({
        ...tube, rest: undefined, girdle: 100 * (factors.arm ?? 1),
      }), (_, __, asked, drawn) => { misses.push(drawn - asked); });
      assert.ok(Math.abs(fitted.girdle - 110) < 1e-9);
      assert.equal(misses.length, tapes.length);
      assert.ok(misses.every((miss) => Math.abs(Math.abs(miss) - 10) < 1e-9));
    }
  });

  test("a repeated observation leaves the coupled oblique fit unchanged", () => {
    const tube = prepareHumanLimbTube(layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY), ARM, AHEAD, BODY);
    // Adding the two equations gives a + b = 2. Subtracting gives
    // 8(a - b) = 1.6, so the two scales must be 1.1 and 0.9.
    const one = { tape: "a", level: 1, asked: 100.8, read: (t: IHumanLimbTube) => t.girdle };
    const two = { tape: "b", level: 2, asked: 99.2, read: (t: IHumanLimbTube) => t.tipGirdle! };
    for (const readings of [[one, two], [two, one], [one, { ...one }, two], [two, one, { ...two }]]) {
      const steps: number[][] = [];
      let visits = 0;
      const fitted = fitHumanObliqueTapes(readings.map((row) => ({
        ...row, read: (t: IHumanLimbTube) => { ++visits; return row.read(t); },
      })), ({ a = 1, b = 1 }) => {
        steps.push([a, b]);
        return { ...tube, rest: undefined, girdle: 54 * a + 46 * b, tipGirdle: 46 * a + 54 * b };
      }, () => assert.fail("Both requested perimeters are feasible."));
      assert.equal(steps.length, 3);
      assert.equal(visits, steps.length * readings.length);
      const [a, b] = steps.at(-1)!;
      assert.ok(Math.abs(a! - 1.1) < 1e-9 && Math.abs(b! - 0.9) < 1e-9);
      assert.ok(Math.abs(fitted.girdle - one.asked) < 1e-9);
      assert.ok(Math.abs(fitted.tipGirdle! - two.asked) < 1e-9);
    }
  });

  test("the buried arm fits the shoulder opening without resizing the axillary tape", () => {
    const opening = BODY.acromialHeight - BODY.axillaHeight;
    for (const diameter of [opening - 1, opening, opening + 1, 2 * opening]) {
      const girth = Math.PI * diameter;
      const body = { ...BODY, axillaryArmCircumference: girth };
      const { stations } = layHumanShoulder(HUMAN_ARM_FORM, ARM, body);
      for (let i = 0; i < ARMPIT - 1; ++i) {
        const own = HUMAN_ARM_FORM.stations[i]!.girth.axillaryArmCircumference!;
        const drawn = stations[i]!.girth.axillaryArmCircumference! * girth / Math.PI;
        assert.ok(Math.abs(drawn - own * Math.min(opening, diameter)) < 1e-9, `${diameter} at ${i}: ${drawn}`);
      }
      assert.equal(stations[ARMPIT]!.girth.axillaryArmCircumference, 1);
      assert.equal(stations[ARMPIT + 2]!.girth.upperArmCircumference, 1);
    }
  });

  test.each([225, 245])("the forearm calipers follow a %i mm survey without moving a custom station", (length) => {
    const pick = (form: IHumanLimbForm, forearmBreadth?: number) => layHumanShoulder(
      form, ARM, { ...BODY, forearmLength: length, forearmBreadth, forearmDepth: undefined },
    ).stations.find(({ section }) => section === "forearm")!;
    const initial = pick(HUMAN_ARM_FORM);
    assert.deepEqual(pick({ ...HUMAN_ARM_FORM }, 75), initial);
    const measured = pick(HUMAN_ARM_FORM, 75);
    const way = HUMERUS - 1.5 - 0.8 * length;
    assert.ok(typeof measured.across === "number");
    assert.ok(Math.abs((measured.across - 2) * HUMERUS - way) < 1e-9);
    const bone = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(ARM[3]!, ARM[2]!))!;
    const centre = AutoMovieGeometrySolidVector.add(ARM[2]!, AutoMovieGeometrySolidVector.scale(bone, way));
    assert.ok(Math.abs(frameHumanLimb(ARM, AHEAD).ahead(centre, measured.place)) < 0.001);
  });

  test("Prepare fixed shoulder section planes once and solve eligible spans directly", () => {
    const joints: AutoMovieVector3Tuple[] = [
      [20, 1290, -125], [160, 1290, 15], [340, 1290, 195], [520, 1290, 375],
    ];
    const body = { ...BODY, sideNeckPointHeight: 1375, cervicaleForward: undefined };
    const work = [8, 16].map((count) => {
      let tables = 0;
      let probes = 0;
      let jointsRead = 0;
      for (let i = 0; i < count; ++i) {
        const offset = i % 4 < 2 ? 0 : i % 4 === 2 ? -4 : 4;
        const shifted = joints.map(([x, y, z]): AutoMovieVector3Tuple => [x + offset, y, z]);
        const frame = frameHumanLimb(shifted, AHEAD);
        const depth = i % 2 ? 35 : -20;
        const turn = i % 2 ? 1 : 0.5;
        let rising = false;
        const line = [[1335, 15], [1375, depth]] as const;
        const ridge = {
          half: 60, turn,
          get depths() {
            ++tables;
            rising = true;
            return line.map((pair) => new Proxy(pair, {
              get(target, key, receiver) {
                if (key === "1") ++probes;
                return Reflect.get(target, key, receiver);
              },
            }));
          },
        };
        const arm = new Proxy(shifted, {
          get(target, key, receiver) {
            if (rising && typeof key === "string" && /^\d+$/.test(key)) ++jointsRead;
            return Reflect.get(target, key, receiver);
          },
        });
        const form = layHumanShoulder(HUMAN_ARM_FORM, arm, body, ridge);
        for (const { place, ceiling } of form.stations.slice(0, ARMPIT - 2)) {
          const { origin } = frame(place);
          // x + z decreases by at least 40.5 mm per rise on the entire interval.
          const gap = (t: number) => 181 - 121 * t * (2 - turn - (1 - turn) * t)
            + 15 + t * (depth - 15) - origin[0] - origin[2];
          let low = 0;
          let high = 1;
          for (let j = 0; j < 48; ++j) {
            const mid = (low + high) / 2;
            if (gap(mid) > 0) low = mid;
            else high = mid;
          }
          assert.ok(ceiling !== undefined && Math.abs(1290 + ceiling - (1335 + 40 * low)) < CALLIPER);
        }
      }
      // Read both depths at each end and at most once per intersection.
      // A fixed plane needs at most three joints.
      const planes = count * (ARMPIT - 2);
      return [tables, Math.max(0, probes - 2 * (2 * count + planes)), Math.max(0, jointsRead - 3 * planes)];
    });
    assert.deepEqual(work, [[8, 0, 0], [16, 0, 0]]);
  });

  test("the slanted clavicle keeps both endpoints and follows a changing depth slope through its knot", () => {
    const joints: AutoMovieVector3Tuple[] = [
      [20, 1290, -125], [160, 1290, 15], [340, 1290, 195], [520, 1290, 375],
    ];
    const body = { ...BODY, sideNeckPointHeight: 1375, cervicaleForward: undefined };
    const index = ARMPIT - 3;
    const { place } = HUMAN_ARM_FORM.stations[index]!;
    const { origin } = frameHumanLimb(joints, AHEAD)(place);
    const sum = origin[0] + origin[2];
    const check = (depths: readonly (readonly [number, number])[], expected: number) => {
      const arm = layHumanShoulder(HUMAN_ARM_FORM, joints, body, { half: 60, turn: 1, depths });
      const { ceiling } = arm.stations[index]!;
      assert.ok(ceiling !== undefined && Math.abs(1290 + ceiling - expected) < CALLIPER);
    };
    for (const offset of [-8, 0, 8]) {
      // The signed distances, scaled by sqrt(2), are +50, offset and
      // -30. Interpolate only on the half that brackets this section.
      const rise = offset < 0 ? 50 / (50 - offset) : 1 + offset / (offset + 30);
      check([[1335, sum - 181 + 50], [1355, sum - 120.5 + offset], [1375, sum - 60 - 30]], 1335 + 20 * rise);
    }
    for (const extra of [0, 5]) {
      check([[1335, sum - 181 - extra], [1375, sum - 60 - 30]], 1335);
      check([[1335, sum - 181 + 50], [1375, sum - 60 + extra]], 1375);
    }
  });

  test("the slanted clavicle meets the standing ridge at its fitted depth", () => {
    // An inclined horizontal chain has section planes x + z = constant
    // and a vertical outer axis. Intersect a straight ridge by its two ends.
    const joints: AutoMovieVector3Tuple[] = [
      [20, 1290, -125], [160, 1290, 15], [340, 1290, 195], [520, 1290, 375],
    ];
    const body = { ...BODY, sideNeckPointHeight: 1375, cervicaleForward: undefined };
    const half = 60;
    for (const depth of [-20, 35]) {
      const ridge = { half, turn: 1, depths: [[1335, 15], [1375, depth]] } as const;
      const form = layHumanShoulder(HUMAN_ARM_FORM, joints, body, ridge);
      const { place, ceiling } = form.stations[ARMPIT - 3]!;
      const { origin } = frameHumanLimb(joints, AHEAD)(place);
      const ratio = (181 + 15 - origin[0] - origin[2]) / (181 + 15 - half - depth);
      assert.ok(ratio > 0 && ratio < 1);
      assert.ok(ceiling !== undefined && Math.abs(1290 + ceiling - (1335 + 40 * ratio)) < CALLIPER);
    }
  });

  test.each([0, 12])("a ridge with a reported height replaces an invalid rise of %i mm on the arm", (over) => {
    const body = { ...BODY, sideNeckPointHeight: 1375, acromialHeight: 1375 + over };
    const ridge = { half: 60, turn: 1, base: 1335 };
    const actual = layHumanShoulder(HUMAN_ARM_FORM, ARM, body, ridge);
    const valid = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...body, acromialHeight: 1335 }, { half: 60, turn: 1 });
    assert.deepEqual(actual, valid);
    const alone = layHumanShoulder(HUMAN_ARM_FORM, ARM, body);
    assert.ok(alone.stations.every((station) => station.ceiling === undefined));
  });

  test.each([150, 160])("the arm at %s mm meets the fitted neck in its own shoulder plane", (x): void => {
    // Straight out to the side: each station lies in a vertical plane.
    // Two different humeral heads cut the same standing outline at different heights.
    const joints: AutoMovieVector3Tuple[] = [[20, 1290, 0], [x, 1290, 0], [x + HUMERUS, 1290, 0], [x + 2 * HUMERUS, 1290, 0]];
    const body = { ...BODY, sideNeckPointHeight: 1375 };
    for (const ridge of [{ half: 58, turn: 1 }, { half: 66, turn: 1 }, { half: 66, turn: 0.5 }]) {
      const form = layHumanShoulder(HUMAN_ARM_FORM, joints, body, ridge);
      const { place, ceiling } = form.stations[ARMPIT - 3]!;
      assert.ok(ceiling !== undefined);
      const { origin } = frameHumanLimb(joints, AHEAD)(place);
      const rise = (origin[1] + ceiling - body.acromialHeight) / (body.sideNeckPointHeight - body.acromialHeight);
      const acromion = body.biacromialBreadth / 2;
      const run = ridge.turn === 1 ? rise : rise * (3 - rise) / 2;
      assert.ok(Math.abs(origin[0] - (acromion + run * (ridge.half - acromion))) < CALLIPER);
    }
  });

  test.each([15, 45, 80])("takes the axillary girth as far down the humerus as the armpit lies under the joint, with an arm raised by %s degrees", (angle): void => {
    const joints: AutoMovieVector3Tuple[] = raised(angle);
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, joints, BODY);
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints[2]!, SHOULDER))!;
    const armpit: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(SHOULDER, AutoMovieGeometrySolidVector.scale(along, SHOULDER[1] - BODY.axillaHeight));
    assert.ok(Math.abs(frameHumanLimb(joints, AHEAD).ahead(armpit, form.stations[ARMPIT]!.place)) <= CALLIPER);
  });

  test("the deltoid keeps more of the depth over the head when its crest is nearer the joint", () => {
    // The form puts the crest halfway to the armpit. Vary that distance with the same hanging bone.
    const level = 0.22 * (HUMERUS + 45) - 45;
    const depth = (distance: number): number => layHumanShoulder(HUMAN_ARM_FORM, ARM, {
      ...BODY, axillaHeight: SHOULDER[1] - distance,
    }).stations[ARMPIT - 1]!.front;
    const head = HUMAN_ARM_FORM.stations[ARMPIT - 2]!.front;
    const crest = HUMAN_ARM_FORM.stations[ARMPIT - 1]!.front;
    const pit = HUMAN_ARM_FORM.stations[ARMPIT]!.front;
    assert.ok(Math.abs(depth(4 * level) - (head + crest) / 2) < 1e-9);
    assert.ok(Math.abs(depth(2 * level) - crest) < 1e-9);
    assert.ok(Math.abs(depth(4 * level / 3) - (crest + pit) / 2) < 1e-9);
  });

  test("the root starts at the measured acromion behind the joint when the clavicle runs back", (): void => {
    const ahead: number = humanAcromionForward(BODY);
    const joints: AutoMovieVector3Tuple[] = ARM.map(([x, y], i) => [x, y, ahead + 12 + (i === 0 ? 24 : 0)]);
    const acromion: AutoMovieVector3Tuple = [BODY.biacromialBreadth / 2, BODY.acromialHeight, ahead];
    const form = layHumanShoulder(HUMAN_ARM_FORM, joints, BODY);
    const first = form.stations[ARMPIT - 2]!;
    const frame = frameHumanLimb(joints, AHEAD);
    const { origin, side } = frame(first.place);
    assert.ok(Math.abs(frame.ahead(acromion, first.place)) <= CALLIPER);
    assert.ok(Math.abs(first.outside! + AutoMovieGeometrySolidVector.dot(side, AutoMovieGeometrySolidVector.sub(acromion, origin))) <= CALLIPER);
  });

  test("carries the acromial depth over the joint and lets it go at the widest section", (): void => {
    const ahead: number = humanAcromionForward(BODY);
    const lay = (depth: number, move: number): readonly IHumanLimbForm.IStation[] => {
      const arm: AutoMovieVector3Tuple[] = raised(0).map(([x, y]) => [x, y, ahead + depth + move]);
      return layHumanShoulder(HUMAN_ARM_FORM, arm, { ...BODY, cervicaleForward: BODY.cervicaleForward + move }).stations;
    };
    const level = lay(0, 0);
    const root = level[ARMPIT - 2]!;
    const radius: number = root.girth.axillaryArmCircumference! * BODY.axillaryArmCircumference / (2 * Math.PI);
    // A hanging humerus starts 45 mm under the acromion. The cap is
    // 22 percent of 295 mm down, so the joint retains this share in depth.
    const up: number = 1 - 45 / (0.22 * 295);
    for (const move of [0, 30]) {
      const carried = lay(12, move);
      const first = carried[ARMPIT - 2]!;
      assert.ok(Math.abs((root.front - first.front) * radius - 12 * up * up) < 1e-9);
      assert.equal(first.place, root.place);
      assert.equal(first.outside, root.outside);
      assert.deepEqual(carried.slice(ARMPIT - 1), level.slice(ARMPIT - 1));
    }
  });

  test("stands out farthest over the deltoid and runs without a corner into the upper arm", (): void => {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, BODY);
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(ARM[2]!, SHOULDER))!;
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(along, AHEAD);
    /** Way of the outer side from the bone, at a way down from the acromion of the hanging arm. */
    const course: number[] = Array.from({ length: 12 }, (_, i) => {
      const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(SHOULDER, AutoMovieGeometrySolidVector.scale(along, 10 * i + 50 - (BODY.acromialHeight - SHOULDER[1])));
      return Math.max(...TURNS.map((turn) => {
        const place: number = AutoMovieGeometryIllinois.root((one) => AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(at(one, turn), point)), 0.9, 1.6, 1e-3, 40)!;
        return Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(at(place, turn), SHOULDER), out));
      }));
    });
    const farthest: number = 10 * course.indexOf(Math.max(...course)) + 50;
    // The head of the humerus and the thickest part of the deltoid lie 50 to 80 mm under the acromion.
    assert.ok(farthest >= 50 && farthest <= 80, `${farthest}`);
    assert.ok(Math.abs(Math.max(...course) - (BODY.bideltoidBreadth / 2 - SHOULDER[0])) <= 1, course.join(" "));
    // ESTIMATE: against the arm the line falls by 8 to 12 degrees on a woman, and it has no corner.
    const falls: number[] = course.slice(1).map((way, i) => AutoMovieGeometryMath.atan2((course[i]! - way) / 10, 1) * 180 / Math.PI);
    assert.ok(Math.max(...falls) <= 12, falls.join(" "));
    // Over its farthest point the muscle is a round of some 60 mm, which turns by 10 degrees in 10 mm.
    const down: number[] = falls.slice((farthest - 50) / 10);
    assert.ok(down.slice(1).every((fall, i) => Math.abs(fall - down[i]!) <= 5), falls.join(" "));
  });

  // The circumference of the relaxed hanging arm at the front end of the armpit, square to the long axis of the arm (Young et al. 1983).
  test("has the axillary girth on a tape that lies square to the humerus", (): void => {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, BODY);
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(ARM[2]!, SHOULDER))!;
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(along, AHEAD);
    const armpit: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(SHOULDER, AutoMovieGeometrySolidVector.scale(along, SHOULDER[1] - BODY.axillaHeight));
    const points: [number, number][] = Array.from({ length: 120 }, (_, i) => {
      const place: number = AutoMovieGeometryIllinois.root((one) => AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(at(one, 3 * i), armpit)), 0.9, 1.6, 1e-3, 40)!;
      const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(at(place, 3 * i), armpit);
      return [AutoMovieGeometrySolidVector.dot(point, out), AutoMovieGeometrySolidVector.dot(point, AHEAD)];
    });
    const tape: number = tapeHumanPoints(points);
    assert.ok(humanApproximation.size(tape, BODY.axillaryArmCircumference), `${tape} for ${BODY.axillaryArmCircumference}`);
  });

  test("keeps the stations in their order from the clavicle to the elbow", (): void => {
    for (const axillaHeight of [1150, 1235, 1285]) {
      const places: number[] = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...BODY, axillaHeight }).stations.map(({ place }) => place);
      assert.ok(places.every((place, i) => i === 0 || place > places[i - 1]!), places.join(" "));
    }
  });

  test("draws the outer side of the arm where the stations say", (): void => {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY);
    const tube: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, BODY);
    const laid: readonly IHumanLimbForm.IStation[] = form.stations.filter(({ outside }) => outside !== undefined);
    assert.equal(laid.length, 4);
    for (const { place, outside } of laid) {
      const { origin, side } = tube.frame(place);
      // The side axis of a left arm points to the body. A calliper meets the farthest point of the section, which the back of the deltoid shares.
      const drawn: number = Math.max(...TURNS.map((turn) => -AutoMovieGeometrySolidVector.dot(side, AutoMovieGeometrySolidVector.sub(tube.at(place, turn), origin))));
      assert.ok(Math.abs(drawn - outside!) <= CALLIPER, `${drawn} for ${outside} at ${place}`);
    }
  });

  // The depth over the girth on 46 women and 31 men: at the middle of the upper arm 92.6 at 278 and 108.3 at 301, at the armpit
  // 113.6 at 302.4 and 124.9 at 319.1.
  test.each([
    ["female", "upper arm", 2, 282, 92.6 / 278], ["male", "upper arm", 2, 326, 108.3 / 301],
    ["female", "armpit", 0, 292, 113.6 / 302.4], ["male", "armpit", 0, 336, 124.9 / 319.1],
  ] as const)("a relaxed %s arm is deeper than broad at the %s", (sex, _level, after, girth, share): void => {
    const upperArmCircumference: number = after ? girth : girth - 10;
    const body: IAutoMovieHumanBodyMeasures = { ...BODY, sex, upperArmCircumference, axillaryArmCircumference: upperArmCircumference + 10 };
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, body);
    const { place }: IHumanLimbForm.IStation = form.stations[ARMPIT + after]!;
    const { at, frame }: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, body);
    const { origin, side, front } = frame(place);
    const skin: AutoMovieVector3Tuple[] = Array.from({ length: 120 }, (_, i) => AutoMovieGeometrySolidVector.sub(at(place, 3 * i), origin));
    const [breadth, depth]: number[] = [side, front].map((axis) => {
      const ways: number[] = skin.map((point) => AutoMovieGeometrySolidVector.dot(point, axis));
      return Math.max(...ways) - Math.min(...ways);
    });
    // Own: 2 mm, a fiftieth of the depth.
    assert.ok(Math.abs(depth! - share * girth) <= 2, `${breadth} by ${depth} at ${girth}`);
    assert.ok(depth! > 1.08 * breadth!, `${breadth} by ${depth} at ${girth}`);
  });

  test("follows the breadth over the deltoids, until the trunk pushes the arms aside", (): void => {
    const [narrow, own, pushed, farther]: number[] = [416, 432, 600, 700].map((bideltoidBreadth) => outsideOf({ bideltoidBreadth }));
    assert.ok(narrow! < own! - 1 && own! < pushed!, `${narrow}, ${own}, ${pushed}`);
    assert.equal(farther, pushed);
  });

  test("leaves an arm without these girths as it is", (): void => {
    const plain: IHumanLimbForm = { ...HUMAN_ARM_FORM, stations: HUMAN_ARM_FORM.stations.slice(ARMPIT + 2) };
    assert.equal(layHumanShoulder(plain, ARM, BODY), plain);
  });
});
