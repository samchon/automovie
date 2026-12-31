import { AutoMovieGeometryIllinois, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanShoulder } from "./layHumanShoulder";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanAcross } from "./tapeHumanAcross";
import { tapeHumanPoints } from "./tapeHumanPoints";
import { tapeHumanSkin } from "./tapeHumanSkin";

type IBody = Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape | "highHipCircumference" | "forearmBreadth" | "forearmDepth">;

const PEOPLE: Readonly<Record<string, IBody>> = {
  F1: humanBodyAnatomyResolve(F1_PARAMETERS),
  "average woman": humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS),
  "average man": humanBodyAnatomyResolve(M_AVERAGE_PARAMETERS),
};

/** Plain bones of about a person's lengths, in millimetres. */
const LIMBS: Readonly<Record<string, readonly [IHumanLimbForm, readonly AutoMovieVector3Tuple[]]>> = {
  trunk: [HUMAN_TRUNK_FORM, [[0, 900, 0], [0, 1010, 10], [0, 1140, -10], [0, 1390, -10], [0, 1490, 20]]],
  arm: [HUMAN_ARM_FORM, [[20, 1410, 0], [160, 1360, -20], [290, 1130, -20], [380, 920, 30]]],
  leg: [HUMAN_LEG_FORM, [[85, 880, 0], [90, 480, 0], [90, 80, -20]]],
};

const near = (actual: number, expected: number, tolerance: number, message: string): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not ${expected}`);

/** From the middle of a tube to its skin in a direction, read from the points of the skin. */
function radiusOf(tube: IHumanLimbTube, place: number, [side, front]: readonly [number, number]): (direction: number) => number {
  const frame: ReturnType<IHumanLimbTube["frame"]> = tube.frame(place);
  return (direction) => {
    const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(tube.at(place, direction), frame.origin);
    return AutoMovieGeometryMath.hypot(AutoMovieGeometrySolidVector.dot(off, frame.side) - side, AutoMovieGeometrySolidVector.dot(off, frame.front) - front);
  };
}

/** Tape round a tube. */
function tapeOf(tube: IHumanLimbTube, place: number, middle: readonly [number, number]): number {
  return tapeHumanSkin(radiusOf(tube, place, middle));
}

/** Middle of the skin at a place: half way between two opposite points. */
function middleOf(tube: IHumanLimbTube, place: number): [number, number] {
  const { origin, side, front } = tube.frame(place);
  const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [tube.at(place, 0), tube.at(place, 90)];
  return [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(b, origin), side), AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(a, origin), front)];
}

test("the forearm has the breadth and the depth that were measured on it, together or alone", (): void => {
  const [form, joints] = LIMBS.arm!;
  const body: IBody = PEOPLE["average woman"]!;
  const place: number = form.stations.find(({ section }) => section === "forearm")!.place;
  const read = (more: Partial<IBody>): [breadth: number, depth: number] => {
    const told: string[] = [];
    const tube: IHumanLimbTube = prepareHumanLimbTube(form, joints, [0, 0, 1], { ...body, ...more }, (measure) => told.push(measure));
    const middle: [number, number] = middleOf(tube, place);
    assert.deepEqual(told, []);
    const across: number | null = tapeHumanAcross(tube, joints, place);
    assert.ok(across !== null);
    near(across, body.forearmCircumference, 0.05, "tape");
    const radius: (direction: number) => number = radiusOf(tube, place, middle);
    return [spanHumanSkin(radius, 0), spanHumanSkin(radius, 90)];
  };
  assert.equal(body.forearmBreadth, undefined);
  const [breadth, depth]: [number, number] = read({});
  for (const share of [0.96, 1.04]) {
    const [wide, deep]: [number, number] = [breadth * share, depth / share];
    const together: [number, number] = read({ forearmBreadth: wide, forearmDepth: deep });
    near(together[0], wide, 0.15, "breadth");
    near(together[1], deep, 0.15, "depth");
    near(read({ forearmBreadth: wide })[0], wide, 0.15, "breadth alone");
    near(read({ forearmDepth: deep })[1], deep, 0.15, "depth alone");
  }
});

test.each([
  ["thumbBreadth", HUMAN_FINGER_FORMS.thumb!.skin, 2],
  ["heelBreadth", HUMAN_FOOT_FORM, HUMAN_FOOT_FORM.reach.round![0]!.from],
] as const)("the independent caliper %s sets the span over the marks", (key, form, place): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);
  const read = (asked?: number): number => {
    const told: string[] = [];
    const tube = prepareHumanLimbTube(form, [[0, 0, 0], [0, 100, 0]], [0, 0, 1],
      { ...body, [key]: asked }, (measure) => told.push(measure));
    const side = Array.from({ length: 720 }, (_, i) => tube.at(place, i / 2)[0]);
    assert.deepEqual(told, []);
    return Math.max(...side) - Math.min(...side);
  };
  const usual = read();
  for (const asked of [usual * 0.95, usual * 1.05]) near(read(asked), asked, 0.1, key);
});

test.each([
  ["arm", HUMAN_ARM_FORM, true],
  ["palm", HUMAN_PALM_FORM, false],
] as const)("the independent calipers of the wrist in the %s frame", (_, form, turned): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);
  const { place } = form.stations.find(({ girth }) => Object.keys(girth).length === 1 && girth.wristCircumference)!;
  const read = (wristSkinBreadth?: number, wristDepth?: number) => {
    const told: string[] = [];
    const measures = { ...body, wristSkinBreadth, wristDepth };
    const tube = prepareHumanLimbTube(form, [[0, 0, 0], [0, 100, 0]], [0, 0, 1],
      measures, (measure) => told.push(measure));
    const points = Array.from({ length: 720 }, (_, i) => tube.at(place, i / 2));
    function span(axis: 0 | 2): number {
      const values = points.map((point) => point[axis]);
      return Math.max(...values) - Math.min(...values);
    }
    return { breadth: span(turned ? 2 : 0), depth: span(turned ? 0 : 2), told };
  };
  const { breadth, depth } = read();
  near(read(1.04 * breadth).breadth, 1.04 * breadth, 0.1, "wristSkinBreadth");
  near(read(undefined, 0.96 * depth).depth, 0.96 * depth, 0.1, "wristDepth");
  assert.deepEqual(read(2 * breadth, 2 * depth).told.sort(), ["wristDepth", "wristSkinBreadth"]);
});

test("the trunk has the top hip girth that was measured, and that of the form where none was", (): void => {
  const [form, joints] = LIMBS.trunk!;
  const place: number = form.stations.find(({ own }) => own === "highHipCircumference")!.place;
  let builds: number = 0;
  for (const body of Object.values(PEOPLE)) {
    const build = (more: Partial<IBody>): IHumanLimbTube => {
      ++builds;
      const told: string[] = [];
      const tube: IHumanLimbTube = prepareHumanLimbTube(form, joints, [0, 0, 1], { ...body, ...more }, (measure) => told.push(measure));
      assert.ok(!told.includes("highHipCircumference"));
      return tube;
    };
    assert.equal(body.highHipCircumference, undefined);
    const baseline: IHumanLimbTube = build({});
    const usual: number = tapeOf(baseline, place, middleOf(baseline, place));
    near(usual, 0.45 * body.hipCircumference + 0.55 * body.waistCircumference, 0.05, "unstated");
    // A woman's own chest is stated over her breasts. The ribs under them are an estimate, and stay as well.
    const female: boolean = "sex" in body && body.sex === "female";
    const baselineOthers: readonly (readonly [number, number])[] = [...form.stations.map(({ place: other }) => other), ...(female ? [form.breast!.place] : [])]
      .filter((other) => other !== place)
      .map((other) => [other, tapeOf(baseline, other, middleOf(baseline, other))] as const);
    for (const share of [0.98, 1.02]) {
      const edited: IHumanLimbTube = build({ highHipCircumference: share * usual });
      near(tapeOf(edited, place, middleOf(edited, place)), share * usual, 0.05, "stated");
      for (const [other, expected] of baselineOthers)
        near(tapeOf(edited, other, middleOf(edited, other)), expected, 0.05, `the girth at ${other}`);
    }
  }
  assert.equal(builds, Object.keys(PEOPLE).length * 3);
});

describe.each(Object.entries(LIMBS))("the %s", (_, [form, joints]): void => {
  const lay = (body: IBody): IHumanLimbTube => prepareHumanLimbTube(form, joints, [0, 0, 1], body);
  /** Girths that the form takes from the person as they are, with their places. */
  const given: (readonly [HumanLimbTape, number])[] = form.stations.flatMap(({ place, girth }) => {
    const shares: [string, number][] = Object.entries(girth);
    return shares.length === 1 && shares[0]![1] === 1 ? [[shares[0]![0] as HumanLimbTape, place] as const] : [];
  });

  /** Girth of a tube as it is taped there: in the section, square to the bone, or the least one of a way. */
  const girthOf = (tube: IHumanLimbTube, place: number): number => {
    const { across, least = 0 }: IHumanLimbForm.IStation = form.stations.find((station) => station.place === place)!;
    if (across) {
      const length: number | null = tapeHumanAcross(tube, joints, place);
      assert.ok(length !== null);
      return length;
    }
    return Math.min(...(least ? [0, 0.25, 0.5, 0.75, 1] : [0]).map((share) => tapeOf(tube, place + share * least, middleOf(tube, place + share * least))));
  };

  test.each(Object.entries(PEOPLE))("has every given girth of %s", (_name, body): void => {
    assert.ok(given.length > 0);
    const tube: IHumanLimbTube = lay(body);
    for (const [tape, place] of given) near(girthOf(tube, place), body[tape], 0.05, tape);
  });

  test("changes one given girth without the others", (): void => {
    const body: IBody = PEOPLE["average woman"]!;
    for (const [changed] of given)
      for (const step of [-10, 10]) {
        const tube: IHumanLimbTube = lay({ ...body, [changed]: body[changed] + step });
        for (const [tape, place] of given)
          near(girthOf(tube, place), body[tape] + (tape === changed ? step : 0), 0.05, `${tape} with ${changed}`);
      }
  });

  test("keeps its shape when every bone and every girth grow alike", (): void => {
    const body: IBody = PEOPLE.F1!;
    // The sex, share of fat, and spine angles are no lengths.
    const wide: IBody = Object.fromEntries(Object.entries(body).map(([name, size]) =>
      [name, typeof size === "number" && name !== "bodyFatPercentage" && !name.endsWith("Angle") ? 1.2 * size : size])) as unknown as IBody;
    const long: readonly AutoMovieVector3Tuple[] = joints.map((joint) => AutoMovieGeometrySolidVector.scale(joint, 1.2));
    const [one, other]: [IHumanLimbTube, IHumanLimbTube] = [lay(body), prepareHumanLimbTube(form, long, [0, 0, 1], wide)];
    for (const { place } of form.stations)
      for (let direction: number = 0; direction < 360; direction += 30) {
        const grown: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(one.at(place, direction), 1.2);
        near(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(other.at(place, direction), grown)), 0, 0.02, `${place} at ${direction}`);
      }
  });

  test("finds the place of its own skin", (): void => {
    const tube: IHumanLimbTube = lay(PEOPLE.F1!);
    for (const { place } of form.stations) {
      if (place <= form.reach.from || place >= form.reach.to) continue;
      for (let direction: number = 0; direction < 360; direction += 45) {
        const { origin, side, front } = tube.frame(place);
        const [x, y] = middleOf(tube, place);
        // Close to the middle no two sections meet.
        const inner: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([[1, origin], [x / 2, side], [y / 2, front]]);
        near(tube.placeOf(inner)!, place, 1e-4, "place");
        near(tube.over(tube.at(place, direction), place), 0, 1e-6, "over");
      }
    }
    assert.equal(tube.placeOf(AutoMovieGeometrySolidVector.add(joints[0]!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(joints[0]!, joints[1]!), 5))), null);
  });
});

test("a tape square to the bones of a bent arm finds the girths of a slender and of a heavy person", (): void => {
  const [form, joints] = LIMBS.arm!;
  for (const [name, { params }] of Object.entries({ averageMan: HUMAN_TEST_PEOPLE.averageMan, heavyMan: HUMAN_TEST_PEOPLE.heavyMan })) {
    const body: IBody = humanBodyAnatomyResolve(params);
    const tube: IHumanLimbTube = prepareHumanLimbTube(form, joints, [0, 0, 1], body, undefined, undefined, true);
    for (const { place, girth, across } of form.stations) {
      if (!across) continue;
      const asked: number = Object.entries(girth).reduce((sum, [tape, share]) => sum + share * body[tape as HumanLimbTape], 0);
      // Read point by point, without the parabola of the law.
      const bone: number = Math.floor(place);
      const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints[bone + 1]!, joints[bone]!))!;
      const origin: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(joints[bone]!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(joints[bone + 1]!, joints[bone]!), place - bone));
      const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(along, [0, 0, 1]))!;
      const cut: [number, number][] = Array.from({ length: 180 }, (_, i): [number, number] => {
        const ahead = (one: number): number => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(tube.at(one, 2 * i), origin), along);
        const found: number = AutoMovieGeometryIllinois.root(ahead, place - 0.2, place + 0.2, 1e-4, 60)!;
        const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(tube.at(found, 2 * i), origin);
        return [AutoMovieGeometrySolidVector.dot(off, side), AutoMovieGeometrySolidVector.dot(off, AutoMovieGeometrySolidVector.cross(along, side))];
      });
      near(tapeHumanPoints(cut), asked, 0.001 * asked, `${name} at ${place}`);
    }
  }
});

test("a leg whose bones lean has level sections, as the tapes round it are", (): void => {
  const tube: IHumanLimbTube = prepareHumanLimbTube(
    HUMAN_LEG_FORM, [[85, 880, -20], [115, 480, -10], [145, 80, 0]], [0, 0, 1], PEOPLE["average man"]!, undefined, undefined, true);
  for (const { place } of HUMAN_LEG_FORM.stations)
    for (let direction: number = 0; direction < 360; direction += 45)
      near(tube.at(place, direction)[1], tube.frame(place).origin[1], 1e-9, `${place} at ${direction}`);
});

test("changing the heel path keeps one fit and reads the new section planes", (): void => {
  let reads: number = 0;
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);
  const foot: IAutoMovieHumanBodyMeasures = {
    ...body,
    get heelBreadth(): number {
      ++reads;
      return body.heelBreadth;
    },
  };
  const up: AutoMovieVector3Tuple = [0, 1, 0];
  const across: AutoMovieVector3Tuple = [50, 0, 6];
  const ball: AutoMovieVector3Tuple = [0, 18, 155];
  const fit: ReturnType<typeof prepareHumanLimbFit> = prepareHumanLimbFit(HUMAN_FOOT_FORM, foot);
  const before: number = reads;
  assert.ok(before > 0);
  const first: IHumanLimbTube = fit([[0, 8, 0], ball], up, across);
  const raised: AutoMovieVector3Tuple[] = [[0, 24, 0], ball];
  const other: IHumanLimbTube = fit(raised, up, across);
  const isolated: IHumanLimbTube = prepareHumanLimbTube(HUMAN_FOOT_FORM, raised, up, body, undefined, across);
  assert.notDeepEqual(other.at(0, 90), first.at(0, 90));
  for (const place of [0.85, 0, 0.25, 0.85]) {
    const point: AutoMovieVector3Tuple = isolated.at(place, 270);
    assert.deepEqual(other.at(place, 270), point);
    assert.equal(other.placeOf(point), isolated.placeOf(point));
  }
  assert.equal(reads, before);
});

test("a far point needs no new section after both end planes are known", (): void => {
  let reads: number = 0;
  const [form, joints]: readonly [IHumanLimbForm, readonly AutoMovieVector3Tuple[]] = LIMBS.leg!;
  const counted: AutoMovieVector3Tuple[] = joints.map((joint: AutoMovieVector3Tuple): AutoMovieVector3Tuple => new Proxy(joint, {
    get(target: AutoMovieVector3Tuple, key: string | symbol, receiver: unknown): unknown {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key, receiver);
    },
  }));
  const tube: IHumanLimbTube = prepareHumanLimbTube(form, counted, [0, 0, 1], PEOPLE["average man"]!);
  reads = 0;
  assert.equal(tube.placeOf([0, 2000, 0]), null);
  assert.ok(reads > 0);
  reads = 0;
  assert.equal(tube.placeOf([0, -1000, 0]), null);
  assert.equal(reads, 0);
  const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(joints[0]!, joints[1]!), 0.5);
  near(tube.placeOf(middle)!, 0.5, 1e-7, "the first bone's midpoint");
  assert.ok(reads > 0);
});

test("a heavy arm with coupled axillary and upper-arm across tapes settles both tapes and warm-starts later rounds", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.heavyMan;
  const joints = humanCanonicalJointsOf(params);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((name) => joints[name]!);
  // Test both the isolated arm and a broad-neck ridge near the frame curvature guard threshold.
  for (const ridge of [undefined, { half: 108.6, turn: 0.45 }]) {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, bones, body, ridge);
    const missed: string[] = [];
    const tube: IHumanLimbTube = prepareHumanLimbTube(
      form,
      bones,
      [0, 0, 1],
      body,
      (measure, _, asked, drawn) => missed.push(`${measure}: ${drawn.toFixed(2)} for ${asked.toFixed(2)}`),
      undefined,
      true,
    );
    assert.deepEqual(missed, []);
    const armpit: number = form.stations.find(({ girth }) => girth.axillaryArmCircumference === 1)!.across as number;
    near(tapeHumanAcross(tube, bones, armpit)!, body.axillaryArmCircumference, 0.05, "axillary");
    near(tapeHumanAcross(tube, bones, 1.5)!, body.upperArmCircumference, 0.05, "upperArm");
    // The final warm-started across-tape round converges in far fewer fit rounds than a cold fit (~30+ rounds on heavyMan).
    const cold: IHumanLimbTube = prepareHumanLimbFit(form, body, undefined, 0)(bones, [0, 0, 1], undefined, true);
    assert.ok(tube.rest!.rounds < cold.rest!.rounds, `warm=${tube.rest!.rounds} vs cold=${cold.rest!.rounds}`);
  }
});
