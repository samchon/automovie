import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanHip } from "../../test/skin-rig/readHumanHip";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanTrunk } from "./IHumanTrunk";
import { joinHumanShoulders } from "./joinHumanShoulders";
import { drawHumanArms } from "./drawHumanArms";
import { layHumanTrunk } from "./layHumanTrunk";
import { placeHumanHeight } from "./placeHumanHeight";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { sketchHumanBody } from "./sketchHumanBody";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tautHumanShoulder } from "./tautHumanShoulder";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

const JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(F1_PARAMETERS);

/** A round tube of level sketches in place of the head, from the root of the neck over the atlas to the skull. */
function headOf({ neck, atlas }: Readonly<Record<string, AutoMovieVector3Tuple>>): ISketch {
  const rise: number = atlas![1] - neck![1];
  const at = (share: number): AutoMovieVector3Tuple => [0, neck![1] + share * rise, neck![2]];
  return {
    detail: 5, start: at(-0.1), end: at(2.7),
    rows: [0, 1, 2].map((share) => Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / 24;
      return AutoMovieGeometrySolidVector.add(at(share), [52 * AutoMovieGeometryMath.cos(turn), 0, 52 * AutoMovieGeometryMath.sin(turn)]);
    })),
  };
}
const HEAD: ISketch = headOf(JOINTS);

test("exchanging the two surveys exchanges the seated palm planes and all fitted leg landmarks", () => {
  const body = humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS);
  const joints = humanCanonicalJointsOf(F_AVERAGE_PARAMETERS);
  const bones = [joints.leftUpperLeg!, joints.leftLowerLeg!, joints.leftFoot!];
  const survey = (rise: number, knuckle: number) => {
    const thigh = body.glutealFurrowHeight - 5 - rise;
    const knee = joints.leftLowerLeg![1] + rise;
    const palm = {
      ...HUMAN_PALM_FORM,
      stations: HUMAN_PALM_FORM.stations.map((station) =>
        station.girth.handCircumference === 1 ? { ...station, place: knuckle } : station),
      reach: { ...HUMAN_PALM_FORM.reach, lean: { ...HUMAN_PALM_FORM.reach.lean!, to: knuckle } },
    };
    return {
      thigh, knee, knuckle, forms: { palm },
      measures: { inseam: thigh - joints.leftFoot![1], midpatellaHeight: knee },
    };
  };
  const first = survey(0, 0.874);
  const second = survey(6, 0.899);
  const draw = (left: typeof first, right: typeof first) => sketchHumanBody(
    joints, body, layHumanTrunk(joints, body), headOf(joints), [], undefined,
    left.forms, right.forms, undefined, { left: left.measures, right: right.measures },
  );
  const own = draw(first, second);
  const swapped = draw(second, first);
  for (const [suffix, opposite, asked] of [["", ".right", first], [".right", "", second]] as const) {
    const leg = own[`leg${suffix}`]!;
    const arm = own[`arm${suffix}`]!;
    const otherLeg = swapped[`leg${opposite}`]!;
    const otherArm = swapped[`arm${opposite}`]!;
    const stations = leg.legStations!;
    assert.deepEqual(stations, otherLeg.legStations);
    assert.deepEqual(leg.rows, otherLeg.rows);
    for (const name of ["patella", "infrapatellarHollow"]) {
      const shape = own[`${name}${suffix}`]!;
      assert.deepEqual(shape.rows, swapped[`${name}${opposite}`]!.rows);
      assert.notDeepEqual(shape.rows, own[`${name}${opposite}`]!.rows);
    }
    assert.deepEqual(arm.palmStations, otherArm.palmStations);
    assert.equal(arm.wristEnd, otherArm.wristEnd);
    assert.ok(arm.wristEnd !== undefined && arm.wristEnd <= arm.profile!.reach.to);
    assert.ok(arm.places!.includes(arm.wristEnd));
    assert.equal(leg.lowerPatella, otherLeg.lowerPatella);
    const { wrist, knuckle } = arm.palmStations!;
    assert.ok(Math.abs(knuckle - wrist - (asked.knuckle + 0.103)) < 1e-12);
    for (const place of [wrist, knuckle]) {
      const index = arm.places!.indexOf(place);
      assert.ok(index >= 0);
      assert.deepEqual(arm.rows[index], otherArm.rows[otherArm.places!.indexOf(place)]);
    }
    for (const [source, height] of [[0.252, asked.thigh], [1.015, asked.knee], [1.311, body.calfHeight]] as const)
      assert.ok(Math.abs(stations[source]! - placeHumanHeight(bones, height)!) < 1e-10, `${source} at ${height}`);
    const pole = leg.lowerPatella!;
    assert.ok(stations[1.015]! < pole && pole < stations[1.128]! && stations[1.128]! < stations[1.17]!);
    assert.ok(!leg.profile!.tapes!.includes(pole));
    for (const place of [stations[0.252]!, stations[0.957]!, stations[1.015]!, pole, stations[1.128]!, stations[1.311]!])
      assert.ok(leg.places!.includes(place), `missing fitted station ${place}`);
    for (const [place, height] of [[stations[1.015]!, asked.knee], [pole, asked.knee - 0.235 * body.kneeBreadth]] as const) {
      const row = leg.rows[leg.places!.indexOf(place)]!;
      for (const point of row) assert.ok(Math.abs(point[1] - height) < 1e-8);
    }
  }
});

describe.each(Object.entries({ F1: F1_PARAMETERS, "average woman": F_AVERAGE_PARAMETERS, "average man": M_AVERAGE_PARAMETERS }))(
  "the sketches of %s", (_, parameters): void => {
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(parameters);
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
    const root: ISketch = headOf(joints);
    let drawn: ReturnType<typeof sketchHumanBody> | undefined;
    let base: IHumanTrunk | undefined;
    const foundation = (): IHumanTrunk => {
      base ??= layHumanTrunk(joints, body);
      return base;
    };
    const layout = (): ReturnType<typeof sketchHumanBody> => {
      drawn ??= sketchHumanBody(joints, body, foundation(), root);
      return drawn;
    };
    afterAll((): void => {
      drawn = undefined;
      base = undefined;
    });

    test("lie close together", (): void => {
      // Bare sketches lie 13 mm apart at most. A join and a dive may each add as much again.
      const { trunk, arm, leg } = layout();
      const far: string[] = Object.entries({ trunk, arm, leg }).flatMap(([part, sketch]) => sketch!.rows.slice(1).flatMap((row, i) => row.flatMap((point, k) => {
        const near: AutoMovieVector3Tuple = sketch!.rows[i]![k]!;
        const way: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, near));
        return way < 39 ? [] : [`${part} row ${i + 1}, point ${k}: ${way.toFixed(1)} mm from ${near.map((one) => one.toFixed(1)).join(", ")} to ${point.map((one) => one.toFixed(1)).join(", ")}`];
      })));
      assert.deepEqual(far, []);
    });

    test("have the hip that was asked for", (): void => {
      const { trunk, leg, "leg.right": right } = layout();
      const read: number = readHumanHip(body.buttockHeight, [trunk!.rows, leg!.rows], [(right ?? leg)!.rows])[0];
      assert.ok(Math.abs(read - body.hipCircumference) < 0.5, `${read} is not ${body.hipCircumference}`);
    });

    test("reflect the left side of the trunk on the right", (): void => {
      for (const row of layout().trunk!.rows)
        row.forEach(([x, y, z], i): void => {
          const [mx, my, mz] = row[(row.length - i) % row.length]!;
          assert.ok(Math.abs(x + mx) + Math.abs(y - my) + Math.abs(z - mz) < 1e-9);
        });
    });

    test("hold the joints of the hand and the foot within the skin's bounds", (): void => {
      const sketches = layout();
      const held: Readonly<Record<string, string>> = {
        arm: "leftHand", thumb: "leftThumbDistal", pinky: "leftLittleDistal",
        foot: "leftFoot", bigtoe: "leftHalluxDistal", littletoe: "leftToe5Intermediate",
      };
      for (const [part, name] of Object.entries(held)) for (const axis of [0, 2] as const) {
        const places: number[] = sketches[part]!.rows.flat().map((point) => point[axis]);
        assert.ok(Math.min(...places) < joints[name]![axis] && joints[name]![axis] < Math.max(...places), `${name} in ${part}`);
      }
    });

    test("give every digit a nail and stand on the floor", (): void => {
      const sketches = layout();
      for (const name of ["thumb", "index", "middle", "ring", "pinky", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"])
        assert.ok(sketches[name] && sketches[`${name}Nail`], name);
      const sole: number = Math.min(...sketches.foot!.rows.flat().map(([, up]) => up));
      assert.ok(Math.abs(sole) < 8, `The sole lies at ${sole}`);
    });

    if (parameters === F1_PARAMETERS) test("an isolated arm and leg keep the rows of the complete drawing", (): void => {
      const full = layout();
      const alone = drawHumanTestBody(parameters, undefined, "arm");
      assert.equal(alone.ridge, undefined);
      assert.ok(alone.sketches.arm);
      for (const name of ["head", "trunk", "leg", "leg.right"]) assert.equal(alone.sketches[name], undefined);
      for (const part of ["arm", "leg"] as const) {
        // A shoulder and a seat are shared inputs. Draw the part afresh
        // without the other limbs on exactly the same fitted trunk.
        const { sketches } = drawHumanTestBody(parameters, undefined, part, foundation());
        assert.ok(sketches[part]);
        assert.equal(sketches.head, undefined);
        assert.equal(sketches[part === "arm" ? "leg" : "arm"], undefined);
        if (part === "arm") assert.equal(sketches["leg.right"], undefined);
        for (const [name, piece] of Object.entries(sketches))
          assert.deepEqual(piece.rows, full[name]!.rows, name);
      }
    });

    if (parameters === F1_PARAMETERS) test("the seated shoulder joins the trunk on one taut skin without a groove", () => {
      const draw = prepareHumanBodyDrawing.upper(body);
      const trunk = foundation();
      const arm = draw.arm(joints, [], undefined, trunk.form.shoulder);
      const hand = draw.hand(arm, joints, {});
      const joined = joinHumanShoulders(trunk, [{ rows: hand.arm.rows, half: hand.arm.half, joints }], body);
      assert.deepEqual(joined.arms[0], layout().arm!.rows);
      const wall = readHumanShoulderWall(trunk)!;
      const skin = tautHumanShoulder(wall, hand.arm.rows, joints, body, hand.arm.half)!;
      const wide = shoulderHumanTrunk(trunk, wall, skin);
      const over = skin.over(wide.columns);
      // Down to the tape in the armpit the skin that shows, of the shouldered trunk or of the shipped arm, has no groove: a bed below both of its banks.
      // The foot of a slope that only falls from the breast to the arm is the fold of the armpit and no groove.
      const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, body);
      const { rows } = layout().arm!;
      const middle: AutoMovieVector3Tuple = joints.leftUpperArm!;
      // A point on an oblique root can pass its neighbour in depth,
      // even with a continuous silhouette. Either diagonal may be cut.
      const normal = (grid: typeof rows, i: number, k: number, j: number, l: number) => {
        const from = grid[i]![k]!;
        return AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(grid[j]![k]!, from), AutoMovieGeometrySolidVector.sub(grid[i]![l]!, from));
      };
      for (const [i, row] of rows.entries()) for (const [k, point] of row.entries()) {
        for (const j of [i - 1, i + 1]) if (rows[j]) for (const l of [(k + 1) % row.length, (k + row.length - 1) % row.length]) {
          const raw = hand.arm.rows;
          if (point[2] === raw[i]![k]![2] && row[l]![2] === raw[i]![l]![2] && rows[j]![k]![2] === raw[j]![k]![2]) continue;
          assert.ok(AutoMovieGeometrySolidVector.dot(normal(raw, i, k, j, l), normal(rows, i, k, j, l)) > 0, `arm face at ${i}/${k} towards ${j}/${l}`);
        }
      }
      const groove = (k: number, sign: 1 | -1): number => {
        const course = rows.filter((row) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(pit.point, row[k]!), pit.normal) > 0).map((row) => {
          const point: AutoMovieVector3Tuple = row[k]!;
          return Math.max(sign * (point[2] - middle[2]), over(point, sign));
        });
        return Math.max(0, ...course.slice(1, -1).map((out, i) => Math.min(Math.max(...course.slice(0, i + 1)), Math.max(...course.slice(i + 2))) - out));
      };
      for (const sign of [1, -1] as const) {
        // The columns that face straight ahead or back beside the joint, and two on either side of them.
        const beside = rows.reduce((near, row) => (Math.abs(row[0]![0] - middle[0]) < Math.abs(near[0]![0] - middle[0]) ? row : near));
        const far: number = beside.reduce((best, point, k) => (sign * point[2] > sign * beside[best]![2] ? k : best), 0);
        const columns: number[] = [-2, -1, 0, 1, 2].map((off) => (far + off + beside.length) % beside.length);
        const found: number[] = columns.map((k) => groove(k, sign));
        // ESTIMATE: 3 mm. A soft fold may have 5, and the seat that left 4.6 behind the ridge drew an edge there.
        assert.ok(Math.max(...found) <= 3, `${sign > 0 ? "front" : "back"}: ${found.map((one) => one.toFixed(1)).join(", ")}`);
      }
    });

    test("pass into the head", (): void => {
      const head = layout().head!;
      // The head above the skull's joint stays, and its root moves onto the neck.
      assert.deepEqual(head.rows[2], root.rows[2]);
      assert.notDeepEqual(head.rows[0], root.rows[0]);
    });
  },
);

test("a right limb of its own is drawn from its own joints", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const LIFT: number = 6;
  const raised: Record<string, AutoMovieVector3Tuple> = Object.fromEntries(Object.entries(JOINTS).map(([name, [x, y, z]]) =>
    [name, name === "rightHand" ? [x, y + LIFT, z] : [x, y, z]]));
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  const [same, own]: Readonly<Record<string, ISketch>>[] = [JOINTS, raised].map((joints) => sketchHumanBody(joints, body, laid, HEAD));
  assert.ok(Object.keys(same!).every((name) => !name.endsWith(".right")));
  assert.deepEqual(own!.arm, same!.arm);
  // The arm slopes, so both skins are cut by one upright plane and not read at the points beside it.
  const top = ({ rows }: ISketch): number => Math.max(...sliceHumanSkin(JOINTS.leftHand![0] - 20,
    [rows.map((row) => row.map(([x, y, z]): AutoMovieVector3Tuple => [y, x, z]))], []).map(([y]) => y));
  const [lifted, kept]: readonly number[] = [own!["arm.right"]!, same!.arm!].map(top);
  assert.ok(lifted! > kept! + LIFT / 2, `${lifted} is not over ${kept}`);
  // The legs keep their joints, so the trunk stays the same.
  assert.deepEqual(own!.trunk, same!.trunk);
  assert.equal(own!["leg.right"], own!.leg);
});

test("a second knee height draws a second leg while the same foot still needs one fitting", (): void => {
  const body = humanBodyAnatomyResolve(F1_PARAMETERS);
  const trunk = layHumanTrunk(JOINTS, body);
  const run = (rise: number, joints: typeof JOINTS) => {
    let reads = 0;
    const notes: NonNullable<Parameters<typeof sketchHumanBody>[4]> = [];
    const parts = sketchHumanBody(
      joints,
      {
        ...body,
        get ballOfFootCircumference() {
          ++reads;
          return body.ballOfFootCircumference;
        },
      },
      trunk, HEAD, notes, undefined, undefined, undefined, undefined,
      { left: {}, right: { midpatellaHeight: body.midpatellaHeight + rise } },
    );
    return { parts, notes, reads };
  };
  const same = run(0, JOINTS);
  const knee = run(10, JOINTS);
  const [x, y, z] = JOINTS.rightToe2Proximal!;
  const toe = run(10, { ...JOINTS, rightToe2Proximal: [x, y, z + 2] });
  assert.ok(same.reads > 0);
  assert.deepEqual(knee.parts.leg, same.parts.leg);
  assert.notDeepEqual(knee.parts["leg.right"], knee.parts.leg);
  assert.deepEqual(knee.parts["foot.right"], same.parts.foot);
  assert.deepEqual(knee.parts["indextoe.right"], same.parts.indextoe);
  assert.deepEqual(toe.parts.foot, same.parts.foot);
  assert.notDeepEqual(toe.parts["foot.right"], toe.parts.foot);
  const footNotes = ({ notes }: typeof same) => notes.filter(({ node }) => node === "foot");
  assert.deepEqual(footNotes(knee), footNotes(same));
  assert.deepEqual(knee.notes.filter(({ node }) => node === "foot.right"),
    footNotes(same).map((note) => ({ ...note, node: "foot.right" })));
  assert.ok(toe.reads > same.reads);
  assert.equal(knee.reads, same.reads);
  assert.equal(knee.parts["foot.right"], knee.parts.foot);
});

test("a ring finger with a girth of its own is drawn on its own hand alone", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  const [even, uneven, both]: Readonly<Record<string, ISketch>>[] = [
    { left: {}, right: {} }, { left: {}, right: { ringFingerGirth: 62 } }, { left: { ringFingerGirth: 62 }, right: { ringFingerGirth: 62 } },
  ].map((fingers) => sketchHumanBody(JOINTS, body, laid, HEAD, [], fingers));
  assert.deepEqual(uneven!.ring, even!.ring);
  assert.deepEqual(uneven!["index.right"], even!.index);
  assert.notDeepEqual(uneven!["ring.right"], even!.ring);
  // Equal hands need one drawing.
  assert.ok(Object.keys(both!).every((name) => !name.endsWith(".right")));
  assert.deepEqual(both!.ring, uneven!["ring.right"]);
});

test.each([
  ["arm", "pinky", "leg", HUMAN_ARM_FORM, { fingers: HUMAN_FINGER_FORMS }], ["leg", "bigtoe", "arm", HUMAN_LEG_FORM, { toes: HUMAN_TOE_FORMS }],
] as const)("a right %s and %s of their own form leave the %s drawn once", (own, digit, shared, form, digits): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const move = (one: IHumanLimbForm): IHumanLimbForm => ({ ...one, stations: one.stations.map((row) => ({ ...row, front: row.front + 0.0125 })) });
  const [group, forms]: [string, Readonly<Record<string, IHumanDigitForm>>] = Object.entries(digits)[0]!;
  const usual: IHumanDigitForm = forms[digit]!;
  const sketches: Readonly<Record<string, ISketch>> = sketchHumanBody(JOINTS, body, layHumanTrunk(JOINTS, body), HEAD, [], undefined, {},
    { [own]: move(form), [group]: { ...forms, [digit]: { ...usual, skin: move(usual.skin) } } });
  for (const name of [own, digit, `${digit}Nail`]) assert.notDeepEqual(sketches[`${name}.right`]!.rows, sketches[name]!.rows, name);
  assert.equal(sketches[`${shared}.right`], sketches[shared]);
});

test("checking acrossBackShoulderWidth reuses the drawn trunk and arm without drawing either a second time", (): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
  const laid: IHumanTrunk = layHumanTrunk(JOINTS, body);
  const run = (acrossBackShoulderWidth: number | undefined) => {
    let trunkReads: number = 0;
    let armCalls: number = 0;
    const notes: Parameters<typeof sketchHumanBody>[4] = [];
    const counted: IHumanTrunk = {
      ...laid,
      tube: {
        ...laid.tube,
        at: (place, turn) => {
          ++trunkReads;
          return laid.tube.at(place, turn);
        },
      },
    };
    sketchHumanBody(
      JOINTS,
      { ...body, acrossBackShoulderWidth },
      counted,
      HEAD,
      notes,
      undefined,
      undefined,
      undefined,
      (input) => {
        ++armCalls;
        return drawHumanArms(input);
      },
    );
    return { trunkReads, armCalls, notes };
  };
  const without = run(undefined);
  const withNote = run(body.biacromialBreadth - 40);
  assert.equal(without.armCalls, 1);
  assert.equal(withNote.armCalls, 1);
  assert.equal(withNote.trunkReads, without.trunkReads);
  // Positive control: the shoulder width note is still emitted from the single drawing.
  assert.ok(withNote.notes.some(({ detail }) => detail.includes("acrossBackShoulderWidth")));
});
