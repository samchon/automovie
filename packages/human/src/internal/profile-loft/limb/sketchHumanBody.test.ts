import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanTrunk } from "./IHumanTrunk";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { seatHumanShoulder } from "./seatHumanShoulder";
import { sketchHumanBody } from "./sketchHumanBody";
import { sliceHumanSkin } from "./sliceHumanSkin";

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
      return V.add(at(share), [52 * AutoMovieGeometryMath.cos(turn), 0, 52 * AutoMovieGeometryMath.sin(turn)]);
    })),
  };
}
const HEAD: ISketch = headOf(JOINTS);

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
        const way: number = V.norm(V.sub(point, near));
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

    if (parameters === F1_PARAMETERS) test("both shoulder drawings approach the trunk on either side of their intersection", () => {
      const draw = prepareHumanBodyDrawing.upper(body);
      const trunk = foundation();
      const arm = draw.arm(joints, [], undefined, trunk.form.shoulder);
      const hand = draw.hand(arm, joints, {});
      const gap = (p: AutoMovieVector3Tuple) => {
        const place = trunk.tube.placeOf(p);
        return place === null ? undefined : trunk.tube.over(p, place);
      };
      for (const original of [draw.shoulder(arm), hand.arm.rows]) {
        const seated = seatHumanShoulder.approach(original, trunk.tube, joints, body, arm.girdle);
        if (original === hand.arm.rows)
          assert.deepEqual(seatHumanShoulder(original, trunk.tube, joints, body, arm.girdle), layout().arm!.rows);
        const samples: number[][] = [];
        original.forEach((row, i) => row.forEach((p, j) => {
          const k = (j + 1) % row.length;
          const q = row[k]!;
          const a = seated[i]![j]!;
          const b = seated[i]![k]!;
          if (p === a && q === b) return;
          const start = gap(p);
          const end = gap(q);
          if (start === undefined || end === undefined || start * end > 0) return;
          const left = gap(a)!;
          const right = gap(b)!;
          const before = Math.abs(start - end) / V.norm(V.sub(p, q));
          const after = Math.abs(left - right) / V.norm(V.sub(a, b));
          samples.push([start, end, left, right, before, after]);
        }));
        assert.ok(samples.length > 0);
        for (const [start, end, left, right, before, after] of samples) {
          assert.ok(Math.abs(left!) <= Math.abs(start!) && Math.abs(right!) <= Math.abs(end!), JSON.stringify(samples));
          assert.ok(after! < before!, JSON.stringify(samples));
        }
      }
      // Down to the tape in the armpit the skin that shows, of the trunk or of the shipped arm, has no groove: a bed below both of its banks.
      // The foot of a slope that only falls from the breast to the arm is the fold of the armpit and no groove.
      const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, body);
      const { rows } = layout().arm!;
      const middle: AutoMovieVector3Tuple = joints.leftUpperArm!;
      const groove = (k: number, sign: 1 | -1): number => {
        const course = rows.filter((row) => V.dot(V.sub(pit.point, row[k]!), pit.normal) > 0).map((row) => {
          const [x, y, z] = row[k]!;
          const under: number[] = Array.from({ length: 200 }, (_, i) => i).filter((i) => (gap([x, y, middle[2] + sign * i]) ?? 1) <= 0);
          return Math.max(sign * (z - middle[2]), ...under);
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
