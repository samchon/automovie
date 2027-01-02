import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigFreedom,
  IAutoMovieRigidTransform,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test, vi } from "vitest";

import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { prepareLimbReach } from "../humanoid-rom/prepareLimbReach";
import { settleHumanFollows } from "../humanoid-rom/settleHumanFollows";
import { humanSegmentLayout } from "../model/humanSegmentLayout";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { FIGURE_REGIONS } from "./FIGURE_REGIONS";
import { ROW_MISS } from "./ROW_MISS";
import { figurePalms } from "./figurePalms";
import { figureWarnings } from "./figureWarnings";
import { regionSites } from "./regionSites";

type Rig = IAutoMovieModelProducts["rig"];

const compiler: AutoMovieCompiler = new AutoMovieCompiler();
const person: IAutoMovieHumanInput = {
  type: "human", id: "person",
  parameters: HUMAN_TEST_PEOPLE.averageMan.params, massKg: HUMAN_TEST_PEOPLE.averageMan.mass,
};

function rigOf(input: IAutoMovieHumanInput): Rig {
  const result = compiler.model.product(input, { type: "rig" });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("Certify strict convex outlines with winding and exact orientation fallback", () => {
  for (const n of [16, 32]) {
    const outline = Array.from({ length: n }, (_, i) => ({
      x: i / 1024, y: i * i / 32768,
    }));
    const draw = (order: typeof outline): {
      links: string[][];
      warnings: (string | number)[][];
    } => {
      const input: IAutoMovieHumanInput = {
        ...person,
        branches: [{
          id: "fin", anchor: "leftUpperArm", pair: "oppositeFin",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          sections: [{ at: 0, outline }, { at: 0.1, outline: order }],
        }],
      };
      const result = compiler.model.product(input, { type: "rig" });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return {
        links: result.value.joints!.filter(({ child }) => child.startsWith("branch/"))
          .map(({ child, parent }) => [child, parent]),
        warnings: (result.warnings ?? []).filter(({ segments }) => segments.includes("branches"))
          .map(({ segments }) => segments.slice(-3)),
      };
    };
    const valid = draw(outline);
    assert.deepEqual(valid, {
      links: [["branch/fin", "leftUpperArm"], ["branch/oppositeFin", "rightUpperArm"]],
      warnings: [],
    });
    const rejected = { links: [], warnings: [["sections", 1, "outline"]] };
    assert.deepEqual(draw([...outline].reverse()), rejected);
    assert.deepEqual(draw(outline.map((_, i) => outline[3 * i % n]!)), rejected);
    assert.deepEqual(draw([...outline]), valid);
  }
});

/** Turn of a joint when its named coordinates have a value and all others are 0. */
function turnOf({ motion }: IAutoMovieRigJoint, values: Readonly<Record<string, number>>): IAutoMovieQuaternion {
  if (motion.type === "axes")
    return motion.axes.reduce(
      (turn, { id, direction }) => AutoMovieGeometryQuaternion.multiply(turn, AutoMovieGeometryQuaternion.prepareAxisAngle(direction)(values[id] ?? 0)), AutoMovieGeometryQuaternion.identity());
  // The swing alone, as a rotation vector along `side` and along `axis` cross `side`.
  const { x = 0, y = 0 } = values;
  const hinge: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(motion.side, x), AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(motion.axis, motion.side), y));
  return AutoMovieGeometryVector3.length(hinge) === 0 ? AutoMovieGeometryQuaternion.identity() : AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(hinge))(AutoMovieGeometryMath.hypot(x, y));
}

function framesOf(rig: Rig, pose: Readonly<Record<string, Readonly<Record<string, number>>>> = {}): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([["hips", { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() }]]);
  for (const joint of rig.joints!) {
    const { position, rotation } = joint.frame;
    frames.set(joint.child, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(joint.parent)!)({
      position, rotation: AutoMovieGeometryQuaternion.multiply(rotation, turnOf(joint, pose[joint.id] ?? {})),
    }));
  }
  return frames;
}

/** The value between two rows, straight, and that of the nearest row beyond them. */
function between(rows: readonly (readonly [at: number, value: number])[], at: number): number {
  const next: number = rows.findIndex(([place]) => place > at);
  if (next <= 0) return rows[next < 0 ? rows.length - 1 : 0]![1];
  const [[low, from], [high, to]] = [rows[next - 1]!, rows[next]!];
  return from + ((at - low) / (high - low)) * (to - from);
}

describe("The rig of a person", (): void => {
  afterAll(() => compiler.close());
  const rig: Rig = rigOf(person);
  const rest: ReadonlyMap<string, IAutoMovieRigidTransform> = framesOf(rig);

  test("its parts weigh what the person weighs", (): void => {
    const total: number = rig.links.reduce((sum, { mass }) => sum + mass!.mass, 0);
    assert.ok(nclose(total, HUMAN_TEST_PEOPLE.averageMan.mass, 0.001));
  });

  test("both arms raised to the side give the T-pose in which the person was measured", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    assert.ok(humanoid.success);
    const frames = framesOf(rig, { leftUpperArm: { y: -90 }, rightUpperArm: { y: 90 } });
    const centre = (bone: string): IAutoMovieVector3 => {
      const [x, y, z] = humanoid.value.joints.find((joint) => joint.bone === bone)!.position;
      return { x, y, z };
    };
    for (const bone of ["head", "leftLowerArm", "leftHand", "leftIndexDistal", "rightHand", "rightThumbDistal", "leftFoot", "rightLowerLeg"]) {
      const expected: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(centre(bone), centre("hips"));
      const gap: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(frames.get(bone)!.position, expected));
      assert.ok(gap < 0.001, `${bone} is ${gap} m away`);
    }
  });

  test("the girdle takes its part of a raise to the side, and the arm stands where it was raised to", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    assert.ok(humanoid.success);
    const follows = settleHumanFollows(HUMAN_JOINT_FOLLOWS, (bone) => {
      const [x, y, z] = humanoid.value.joints.find((joint) => joint.bone === bone)!.position;
      return { x, y, z };
    });
    for (const [side, out] of [["left", 1], ["right", -1]] as const) {
      const follow = follows.find(({ of }) => of === `${side}UpperArm`)!;
      const coupling = rig.couplings!.find((one) => one.type === "swing" && one.ball === `${side}UpperArm`);
      assert.ok(coupling?.type === "swing");
      const rows = coupling.rows.map(({ angle, follower }) => [angle, follower] as const);
      for (const raise of [40, 90, 120, 150]) {
        const over: number = Math.max(0, raise - follow.after);
        const turn: number = (follow.share * (over * over)) / (over + follow.ease);
        assert.ok(Math.abs(between(rows, raise - turn) - turn) < 0.1, `${side} ${raise}`);
        const frames = framesOf(rig, {
          [`${side}Shoulder`]: { abduction: turn }, [`${side}UpperArm`]: { y: -out * (raise - turn) },
        });
        const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(frames.get(`${side}UpperArm`)!.rotation, { x: out, y: 0, z: 0 });
        const angle: number = (raise * Math.PI) / 180;
        assert.ok(AutoMovieGeometryVector3.distance(arm, { x: out * AutoMovieGeometryMath.sin(angle), y: -AutoMovieGeometryMath.cos(angle), z: 0 }) < 0.001, `${side} ${raise}`);
      }
    }
  });

  test("a shin turns inward as its knee bends, and is free only as far as the whole turn allows", (): void => {
    for (const side of ["left", "right"]) {
      const bone = `${side}LowerLeg`;
      const { motion } = rig.joints!.find(({ id }) => id === bone)!;
      const tie = rig.couplings!.find((one) => one.type === "table" && one.follower.of === bone);
      assert.ok(motion.type === "axes" && tie?.type === "table");
      assert.deepEqual([tie.leader, tie.follower], [{ of: bone, axis: "flexion" }, { of: bone, axis: "twistFollows" }]);
      const [led, free] = ["twistFollows", "twist"].map((name) => motion.axes.find(({ id }) => id === name)!);
      assert.deepEqual(led!.direction, free!.direction);
      const turn = (bend: number): number => between(tie.rows.map(({ leader, follower }) => [leader, follower]), bend);
      const { rows, coordinate } = free!.rangeBy!;
      assert.deepEqual(coordinate, tie.leader);
      const whole = (bend: number): readonly number[] => (["least", "most"] as const).map((end) => turn(bend) + between(rows.map((row) => [row.at, row[end]]), bend));
      // The published joint of the knee turns by 13.18 at 60 and is measured up to 120.
      assert.equal(turn(60), -13.18);
      assert.equal(turn(150), turn(120));
      for (const [bend, least, most] of [[0, 0, 0], [45, -20, 10], [90, -40, 20], [150, -40, 20]] as const) {
        const [low, high] = whole(bend);
        assert.ok(nclose(low!, least, 1e-9) && nclose(high!, most, 1e-9), `${bone} ${bend}`);
      }
    }
  });

  test("a shrug raises the shoulder without its arm, and a way ahead takes it ahead, on both sides alike", (): void => {
    for (const side of ["left", "right"]) {
      const at = (values: Readonly<Record<string, number>>): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.subtract(framesOf(rig, { [`${side}Shoulder`]: values }).get(`${side}UpperArm`)!.position, rest.get(`${side}UpperArm`)!.position);
      assert.ok(at({ abduction: 20 }).y > 0.02 && at({ abduction: -10 }).y < 0);
      assert.ok(at({ flexion: 15 }).z > 0.02 && at({ flexion: -15 }).z < -0.02);
      const { motion } = rig.joints!.find(({ id }) => id === `${side}Shoulder`)!;
      const sum = rig.couplings!.find((one) => one.id === `${side}Shoulder.raise`);
      assert.ok(motion.type === "axes" && sum?.type === "sum");
      // Neither turn alone leaves the whole by more than the other one can give back.
      const [led, free] = ["abductionFollows", "abduction"].map((name) => motion.axes.find(({ id }) => id === name)!.range!);
      assert.ok(nclose(free!.least + led!.most, sum.range.least, 1e-9) && nclose(free!.most + led!.least, sum.range.most, 1e-9));
    }
  });

  test("the border of an upper arm beside its girdle is the one to which the skin holds it", (): void => {
    for (const side of ["left", "right"] as const) {
      const bone = `${side}UpperArm` as const;
      const { frame, motion } = rig.joints!.find(({ id }) => id === bone)!;
      const girdle = rig.joints!.find(({ id }) => id === `${side}Shoulder`)!.motion;
      const coupling = rig.couplings!.find((one) => one.type === "swing" && one.ball === bone);
      assert.ok(motion.type === "ball" && motion.border && girdle.type === "axes" && coupling?.type === "swing");
      const { axis, border: { pole, from, rows } } = motion;
      const { axes, border, reach: farthest } = HUMAN_JOINT_LIMITS[bone]!.swingTwist!;
      const skin = prepareLimbReach({ axes: axes!, border: border!, reach: farthest });
      const follows = coupling.rows.map(({ angle, follower }) => [angle, follower] as const);
      const reach = [...rows, { ...rows[0]!, at: 360 }].map(({ at, most }) => [at, most] as const);
      const degrees = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => (AutoMovieGeometryVector3.angleBetween(a, b) * 180) / Math.PI;
      const beyond = (azimuth: number, angle: number): number => {
        const [a, r] = [(azimuth * Math.PI) / 180, (angle * Math.PI) / 180];
        const outward: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(from, AutoMovieGeometryMath.cos(a)), AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(pole, from), AutoMovieGeometryMath.sin(a)));
        const way: IAutoMovieVector3 = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(pole, AutoMovieGeometryMath.cos(r)), AutoMovieGeometryVector3.scale(outward, AutoMovieGeometryMath.sin(r)));
        const turn: number = between(follows, degrees(coupling.from, way));
        const swing: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(axis, way)))(degrees(axis, way));
        return skin.past(AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.prepareAxisAngle(girdle.axes[0]!.direction)(turn), AutoMovieGeometryQuaternion.multiply(frame.rotation, swing)), skin.along));
      };
      for (let azimuth: number = 5; azimuth < 360; azimuth += 15) {
        const most: number = between(reach, azimuth);
        assert.ok(beyond(azimuth, most - 0.2) < 0 && beyond(azimuth, most + 0.2) > 0, `${side} ${azimuth}`);
      }
    }
  });

  test("a bent thigh goes aside no further than the whole swing of its hip", (): void => {
    const swing = (flexion: number, abduction: number): number =>
      (360 / Math.PI) * AutoMovieGeometryMath.acos(AutoMovieGeometryMath.cos((flexion * Math.PI) / 360) * AutoMovieGeometryMath.cos((abduction * Math.PI) / 360));
    const { motion } = rig.joints!.find(({ id }) => id === "leftUpperLeg")!;
    assert.ok(motion.type === "axes");
    const { rows } = motion.axes.find(({ id }) => id === "abduction")!.rangeBy!;
    const { swingDeg, abductionFlexed } = HUMAN_JOINT_LIMITS.leftUpperLeg!;
    const most = (flexion: number): number => between(rows.map((row) => [row.at, row.most]), flexion);
    const least = (flexion: number): number => between(rows.map((row) => [row.at, row.least]), flexion);
    // Nearly bent through, the cone is what ends the way aside, and before that the range alone.
    for (const flexion of [115, 118]) {
      assert.ok(Math.abs(swing(flexion, most(flexion)) - swingDeg!) < 0.1);
      assert.ok(swing(flexion, least(flexion)) < swingDeg! + 0.1);
    }
    assert.ok(Math.abs(most(abductionFlexed!.flexion) - abductionFlexed!.max) < 0.1);
  });

  test.each([16, 32])("Certify hip cone rows at the singular endpoint of each joint range over %d poses", (count): void => {
    for (const side of ["leftUpperLeg", "rightUpperLeg"] as const) {
      const { motion } = rig.joints!.find(({ id }) => id === side)!;
      assert.ok(motion.type === "axes");
      const { rows } = motion.axes.find(({ id }) => id === "abduction")!.rangeBy!;
      const start = 360 / Math.PI * Math.acos(Math.cos(Math.PI / 3) / Math.cos(Math.PI / 12));
      for (const key of ["least", "most"] as const) {
        const samples = rows.map((row) => [row.at, row[key]] as const);
        const sign = key === "least" ? -1 : 1;
        for (let i = 1; i <= count; ++i) {
          const bend = 120 - (120 - start) * 2 ** -i;
          const limit = between(samples, bend);
          const exact = 360 / Math.PI * Math.acos(Math.cos(Math.PI / 3) / Math.cos(bend * Math.PI / 360));
          assert.ok(Math.abs(limit - sign * exact) <= ROW_MISS, JSON.stringify({ side, bend, limit, exact }));
          const swing = 360 / Math.PI * Math.acos(Math.cos(bend * Math.PI / 360) * Math.cos(limit * Math.PI / 360));
          assert.ok(swing <= 120 + 1e-10);
        }
      }
    }
  });

  test("a clinical value rises the way the clinic counts it, on both sides alike", (): void => {
    const moved = (joint: string, axis: string, part: string, way: IAutoMovieVector3): number =>
      AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(framesOf(rig, { [joint]: { [axis]: 30 } }).get(part)!.position, rest.get(part)!.position), way);
    const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.ok(moved("spine", "flexion", "head", ahead) > 0);
    for (const [side, out] of [["left", { x: 1, y: 0, z: 0 }], ["right", { x: -1, y: 0, z: 0 }]] as const) {
      assert.ok(moved(`${side}UpperArm`, "x", `${side}LowerArm`, ahead) > 0);
      assert.ok(moved(`${side}LowerArm`, "flexion", `${side}Hand`, ahead) > 0);
      assert.ok(moved(`${side}UpperLeg`, "flexion", `${side}LowerLeg`, ahead) > 0);
      assert.ok(moved(`${side}UpperLeg`, "abduction", `${side}LowerLeg`, out) > 0);
      assert.ok(moved(`${side}LowerLeg`, "flexion", `${side}Foot`, ahead) < 0);
    }
  });

  test("a digit bends square to its length, toward the palm, and alike on both sides", (): void => {
    const digit: RegExp = /(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/u;
    const digits: readonly IAutoMovieRigJoint[] = rig.joints!.filter(({ id }) => digit.test(id));
    assert.equal(digits.length, 30);
    for (const { parent, frame } of digits) {
      const motion = digits.find(({ id }) => id === parent)?.motion;
      if (motion === undefined) continue;
      assert.ok(motion.type === "axes");
      const { direction } = motion.axes.find(({ id }) => id === "flexion")!;
      assert.ok(nclose(AutoMovieGeometryVector3.dot(direction, AutoMovieGeometryVector3.normalize(frame.position)), 0, 0.001), parent);
    }
    // The arms of the T-pose hold the palms down.
    const raised = { leftUpperArm: { y: -90 }, rightUpperArm: { y: 90 } };
    const open = framesOf(rig, raised);
    const bent = framesOf(rig, { ...raised, ...Object.fromEntries(digits.map(({ id }) => [id, { flexion: 20 }])) });
    for (const { id } of digits.filter((joint) => joint.id.startsWith("left") && joint.id.endsWith("Distal"))) {
      const { x, y, z } = bent.get(id)!.position;
      const image: IAutoMovieVector3 = bent.get(id.replace("left", "right"))!.position;
      assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(image, { x: -x, y, z })) < 0.001, id);
      if (!id.includes("Thumb")) assert.ok(y < open.get(id)!.position.y, id);
    }
  });

  test("the sole bears its whole foot", (): void => {
    for (const [name, link] of [["leftSole", "leftFoot"], ["rightSole", "rightFoot"]] as const) {
      const site = rig.sites!.find(({ id }) => id === name)!;
      assert.ok(site.on.type === "link" && site.on.id === link);
      const inSite = AutoMovieGeometryRigidTransform.prepareLocalPoint(site.on.frame);
      const heights: readonly number[] = rig.links.find(({ id }) => id === link)!.solids.flatMap((solid) =>
        solid.kind === "hull" ? solid.points.map((point) => inSite(AutoMovieGeometryRigidTransform.preparePoint(solid.transform)(point)).y) : []);
      assert.ok(heights.length > 0 && nclose(Math.max(...heights), 0, 0.001));
    }
  });

  test("the skin gives way as stiffly as it was measured, and less the deeper it is pressed", (): void => {
    const [skin] = rig.materials!;
    const { greatest, rows } = skin!.pressed!;
    assert.ok(rig.sites!.every(({ material }) => material === skin!.id));
    const slopes: readonly number[] = rows.map(({ force, depth }, index) => {
      const before = rows[index - 1] ?? { force: 0, depth: 0 };
      return (force - before.force) / (depth - before.depth);
    });
    assert.ok(nclose(slopes[0]!, 260, 1e-6) && nclose(slopes.at(-1)!, 540, 1e-6));
    assert.ok(slopes.every((slope, index) => slope > (slopes[index - 1] ?? 0)));
    assert.ok(greatest > rows.at(-1)!.depth);
  });

  test("the palm lies on the lower side of the hand, halfway to the middle finger", (): void => {
    for (const side of ["left", "right"]) {
      const site = rig.sites!.find(({ id }) => id === `${side}Palm`)!;
      assert.ok(site.on.type === "link" && site.on.id === `${side}Hand` && site.surface.type === "patch");
      const { position, rotation } = site.on.frame;
      // The hand has the axes of the T-pose, so the next joint stands where its frame says.
      const knuckle: IAutoMovieVector3 = rig.joints!.find(({ child }) => child === `${side}MiddleProximal`)!.frame.position;
      assert.ok(nclose(position.x, knuckle.x / 2, 0.001) && nclose(position.z, knuckle.z / 2, 0.001));
      assert.ok(nclose(AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }), 0, 0.001));
      const heights: readonly number[] = rig.links.find(({ id }) => id === `${side}Hand`)!.solids.flatMap((solid) =>
        solid.kind === "hull" ? solid.points.map((point) => AutoMovieGeometryRigidTransform.preparePoint(solid.transform)(point).y) : []);
      assert.ok(position.y < 0 && position.y >= Math.min(...heights) - 0.001);
      const reach: readonly number[] = site.surface.outline.map(({ x, z }) => AutoMovieGeometryMath.hypot(x, z));
      assert.ok(reach[0]! > 0 && reach.every((radius) => nclose(radius, reach[0]!, 0.001)));
    }
  });

  test("every shared region of the body is one site that looks outward, the left as the image of the right", (): void => {
    const known: readonly string[] = [...rig.links.map(({ id }) => id), ...rig.sites!.map(({ id }) => id)];
    assert.equal(new Set(known).size, known.length);
    // The regions are laid on the T-pose. The spleen lies where the liver has its image.
    const frames = framesOf(rig, { leftUpperArm: { y: -90 }, rightUpperArm: { y: 90 } });
    const placed = (name: string): { readonly at: IAutoMovieVector3; readonly out: IAutoMovieVector3 } => {
      const site = rig.sites!.find(({ id }) => id === name);
      assert.ok(site?.on.type === "link", name);
      const { position, rotation } = AutoMovieGeometryRigidTransform.prepareCompose(frames.get(site.on.id)!)(site.on.frame);
      return { at: position, out: AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }) };
    };
    const images: ReadonlyMap<string, string> = new Map(rig.symmetries![0]!.parts.map(({ from, to }) => [from, to]));
    for (const id of Object.values(FIGURE_REGIONS)) {
      const mine = placed(id);
      const image = placed(images.get(id) ?? id);
      for (const [here, there] of [[mine.at, image.at], [mine.out, image.out]] as const)
        assert.ok(AutoMovieGeometryVector3.distance(here, { ...there, x: -there.x }) < 0.001, id);
    }
    const looks: readonly (readonly [string, IAutoMovieVector3])[] = [
      ["nose", { x: 0, y: 0, z: 1 }], ["sternum", { x: 0, y: 0, z: 1 }], ["lowerBack", { x: 0, y: 0, z: -1 }],
      ["crown", { x: 0, y: 1, z: 0 }], ["seat", { x: 0, y: -1, z: 0 }], ["leftEar", { x: 1, y: 0, z: 0 }],
      ["rightHip", { x: -1, y: 0, z: 0 }], ["leftKnee", { x: 0, y: 0, z: 1 }], ["leftIndexPad", { x: 0, y: -1, z: 0 }],
      ["leftUpperArmFront", { x: 0, y: 0, z: 1 }], ["leftUpperArmInner", { x: 0, y: -1, z: 0 }],
    ];
    for (const [id, way] of looks) assert.ok(AutoMovieGeometryVector3.dot(placed(id).out, way) > 0.5, id);
    assert.ok(placed("crown").at.y > placed("nose").at.y && placed("nose").at.y > placed("chin").at.y);
    assert.deepEqual(["leftCheek", "rightKnee", "liver", "seat"].map((id) => images.get(id)), ["rightCheek", "leftKnee", "spleen", undefined]);
    for (const [leftId, rightId] of [
      ["leftEyelid", "rightEyelid"],
      ["leftLashLine", "rightLashLine"],
    ] as const) {
      assert.equal(images.get(leftId), rightId);
      const mine = placed(leftId);
      const image = placed(rightId);
      assert.ok(AutoMovieGeometryVector3.distance(mine.at, { ...image.at, x: -image.at.x }) < 0.001, leftId);
      assert.ok(AutoMovieGeometryVector3.distance(mine.out, { ...image.out, x: -image.out.x }) < 0.001, leftId);
      assert.ok(mine.out.z > 0.5, leftId);
    }
    assert.ok(placed("leftEyelid").at.y > placed("leftLashLine").at.y);
    assert.ok(placed("leftLashLine").at.z > rest.get("leftEye")!.position.z);
  });

  test("contact stations keep independent rays when a carrier is missing", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    const geometry = compiler.model.product(person, { type: "solids" });
    assert.ok(humanoid.success && geometry.success);
    const solids = humanSegmentLayout(humanoid.value).map((carrier) => ({
      carrier, shapes: Array.from(geometry.value[carrier.bone]!),
    }));
    const read = (omit?: string) => figurePalms({
      joints: humanoid.value.joints, axes: new Map(),
      solids: solids.filter(({ carrier }) => carrier.bone !== omit),
    });
    const plain = read();
    assert.ok(plain.regions);
    assert.deepEqual(plain.warnings, []);
    for (const [bone, absent, warned] of [
      ["neck", ["throat", "nape", "neckLeft", "neckRight"], ["throat", "nape", "leftNeck", "rightNeck"]],
      ["rightUpperArm", ["upperArmRight", "upperArmFrontRight", "upperArmInnerRight"],
        ["rightUpperArmOuter", "rightUpperArmFront", "rightUpperArmInner"]],
      ["leftMiddleDistal", ["middleTipLeft", "middlePadLeft"], ["leftMiddlePad"]],
      ["leftHand", ["handBackLeft", "palmLeft"], ["leftHandBack", "leftPalm"]],
    ] as const) {
      const { regions, warnings } = read(bone);
      assert.ok(regions);
      const removed = new Set<string>(absent);
      const expected: readonly string[] = Object.keys(plain.regions).filter((id) => !removed.has(id));
      assert.deepEqual(Object.keys(regions), expected);
      assert.deepEqual(warnings.map(({ value }) => value), warned);
      assert.deepEqual(regions.palmRight, plain.regions.palmRight);
      const sites = regionSites({ palms: regions }, new Set());
      assert.deepEqual(sites.map(({ id }) => id), Object.keys(FIGURE_REGIONS)
        .filter((key) => expected.includes(key)).map((key) => FIGURE_REGIONS[key]));
    }
  });

  test("a body whose shared surfaces fail names each place that it lacks", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    assert.ok(humanoid.success);
    const { regions, warnings } = figurePalms({ joints: humanoid.value.joints, axes: new Map(), solids: [] });
    assert.equal(regions, null);
    const named: readonly string[] = warnings.flatMap(({ value }) => String(value).split(", "));
    assert.deepEqual([...named].sort(), Object.values(FIGURE_REGIONS).filter((id) => !/(Sole|Heel|Tip)$/u.test(id)).sort());
  });

  test("every end on the left rests as the image of the one on the right", (): void => {
    const [mirror] = rig.symmetries!;
    for (const { id, rest: { position, rotation } } of rig.ends!) {
      if (!id.startsWith("left")) continue;
      const image = rig.ends!.find((end) => end.id === mirror!.parts.find(({ from }) => from === id)!.to)!.rest;
      const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
      const other: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(image.rotation, { x: 0, y: 1, z: 0 });
      // Both hands have the frame of the T-pose, so the mirror is the same in each.
      for (const [mine, theirs] of [[position, image.position], [normal, other]] as const)
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(nclose(mine[axis], axis === "x" ? -theirs[axis] : theirs[axis], 0.001), `${id} ${axis}`);
    }
  });

  test("its keypoint pictures lie on the measured person, the left as the image of the right", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    assert.ok(humanoid.success);
    const measured = (bone: string, end: "position" | "tip" = "position"): IAutoMovieVector3 => {
      const [x, y, z] = humanoid.value.joints.find((joint) => joint.bone === bone)![end]!;
      const [a, b, c] = humanoid.value.joints.find((joint) => joint.bone === "hips")!.position;
      return { x: x - a, y: y - b, z: z - c };
    };
    const frames = framesOf(rig, { leftUpperArm: { y: -90 }, rightUpperArm: { y: 90 } });
    const [body, whole] = rig.landmarks!.map(({ points }) => new Map(points.map(({ id, source }): [string, IAutoMovieVector3] => [
      id,
      source.reduce((sum: IAutoMovieVector3, place): IAutoMovieVector3 => {
        assert.ok(place.type === "joint");
        const { on } = rig.sites!.find(({ id: site }) => site === place.joint) ?? { on: null };
        const frame: IAutoMovieRigidTransform = on?.type === "link"
          ? AutoMovieGeometryRigidTransform.prepareCompose(frames.get(on.id)!)(on.frame) : frames.get(place.joint)!;
        const at = AutoMovieGeometryRigidTransform.preparePoint(frame)(place.offset ?? { x: 0, y: 0, z: 0 });
        return AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.scale(at, place.weight));
      }, { x: 0, y: 0, z: 0 }),
    ])));
    const same = (id: string, expected: IAutoMovieVector3): void => {
      const gap: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(whole!.get(id)!, expected));
      assert.ok(gap < 0.001, `${id} is ${gap} m away`);
    };
    same("body.4", measured("rightHand"));
    same("body.13", measured("leftFoot"));
    same("body.15", measured("leftEye"));
    same("leftHand.1", measured("leftThumbMetacarpal"));
    same("leftHand.8", measured("leftIndexDistal", "tip"));
    same("rightHand.20", measured("rightLittleDistal", "tip"));
    same("toe.0", AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(measured("leftHalluxDistal", "tip"), measured("leftToe5Distal", "tip")), 0.5));

    const image = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: -x, y, z });
    for (const [right, left] of [[2, 5], [3, 6], [4, 7], [8, 11], [9, 12], [10, 13], [14, 15], [16, 17]] as const)
      same(`body.${right}`, image(whole!.get(`body.${left}`)!));
    for (let point: number = 0; point <= 20; ++point) same(`rightHand.${point}`, image(whole!.get(`leftHand.${point}`)!));
    same("toe.1", image(whole!.get("toe.0")!));
    for (const middle of ["body.0", "body.1"]) same(middle, image(whole!.get(middle)!));

    // The nose is ahead of the eyes and below them, and an ear lies outside and behind.
    const [nose, eye, ear] = ["body.0", "body.15", "body.17"].map((id) => whole!.get(id)!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    assert.ok(nose.z > eye.z && nose.y < eye.y && ear.x > eye.x && ear.z < eye.z);
    for (const [id, point] of body!) assert.deepEqual(point, whole!.get(id));

    // The ears stand as far apart as they were measured on this person.
    const ears = rigOf({
      ...person, parameters: { ...person.parameters!, head: { ...person.parameters!.head, bitragionBreadth: 150 } },
    }).landmarks![0]!.points.filter(({ id }) => ["body.16", "body.17"].includes(id)).map(({ source: [place] }): number => {
      assert.ok(place?.type === "joint" && place.joint === "head");
      return place.offset!.x;
    });
    assert.ok(nclose(ears[1]! - ears[0]!, 0.15, 1e-9), String(ears));
  });

  test("both eyes look to one side together, down as they bend, and from the measured centres", (): void => {
    const humanoid = compiler.model.product(person, { type: "humanoid" });
    assert.ok(humanoid.success);
    const looks = (pose: Parameters<typeof framesOf>[1]): readonly IAutoMovieVector3[] => {
      const frames = framesOf(rig, pose);
      return ["leftEye", "rightEye"].map((eye) => AutoMovieGeometryQuaternion.rotateVector(frames.get(eye)!.rotation, { x: 0, y: 0, z: 1 }));
    };
    const both = (values: Readonly<Record<string, number>>) => ({ leftEye: values, rightEye: values });
    for (const sight of looks({})) assert.ok(nclose(AutoMovieGeometryVector3.distance(sight, { x: 0, y: 0, z: 1 }), 0, 0.001));
    for (const sight of looks(both({ twist: 30 }))) assert.ok(nclose(AutoMovieGeometryVector3.distance(sight, { x: 0.5, y: 0, z: Math.sqrt(0.75) }), 0, 0.001));
    for (const sight of looks(both({ flexion: 30 }))) assert.ok(nclose(AutoMovieGeometryVector3.distance(sight, { x: 0, y: -0.5, z: Math.sqrt(0.75) }), 0, 0.001));
    for (const eye of ["leftEye", "rightEye"]) {
      const [x, y, z] = humanoid.value.joints.find(({ bone }) => bone === eye)!.position;
      const [hx, hy, hz] = humanoid.value.joints.find(({ bone }) => bone === "hips")!.position;
      assert.ok(nclose(AutoMovieGeometryVector3.distance(rest.get(eye)!.position, { x: x - hx, y: y - hy, z: z - hz }), 0, 0.001));
    }
  });

  test("the face moves by weights, of which none turns an eye a second time", (): void => {
    const ids: readonly string[] = rig.channels!.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ["jawOpen", "eyeBlinkLeft", "mouthSmileRight", "browInnerUpLeft"]) assert.ok(ids.includes(id), id);
    assert.ok(ids.every((id) => !id.startsWith("eyeLook")));
    const images: ReadonlyMap<string, string> = new Map(rig.symmetries![0]!.parts.map(({ from, to }) => [from, to]));
    assert.equal(images.get("eyeBlinkLeft"), "eyeBlinkRight");
    assert.equal(images.get("eyeBlinkRight"), "eyeBlinkLeft");
    assert.equal(images.get("jawOpen"), undefined);
  });

  test("the jaw opens by the weight of the drawn mouth, about a hinge near the ears", (): void => {
    const jaw: IAutoMovieRigJoint = rig.joints!.find(({ id }) => id === "jaw")!;
    assert.ok(jaw.parent === "head" && jaw.motion.type === "axes" && jaw.motion.axes.length === 1);
    const { range } = jaw.motion.axes[0]!;
    assert.ok(range !== null && range.least === 0 && range.most > 0);
    // Whatever lies ahead of the hinge goes down as the mouth opens, and back below it.
    const { position, rotation } = framesOf(rig, { jaw: { flexion: range.most } }).get("jaw")!;
    assert.deepEqual(position, rest.get("jaw")!.position);
    const chin: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0.08 };
    const opened: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, chin);
    assert.ok(opened.y < chin.y && opened.z < chin.z);
    const tie = rig.couplings!.find((coupling) => coupling.type === "table" && coupling.follower.of === "jaw");
    assert.ok(tie?.type === "table");
    assert.deepEqual([tie.leader, tie.follower], [{ of: "jawOpen" }, { of: "jaw", axis: "flexion" }]);
    assert.deepEqual(tie.rows, [{ leader: 0, follower: 0 }, { leader: 1, follower: range.most }]);
  });

  test("forearm and hand keep out of the trunk by as much as they do when the arm hangs", (): void => {
    const apart = rig.relations!.flatMap((relation) => relation.type === "apart" ? [relation] : []);
    const pairs = apart.map(({ a, b }) => [...a, ...b].join("/")).sort();
    assert.deepEqual(pairs, ["left", "right"].flatMap((side) => ["LowerArm", "Hand"].flatMap((bone) =>
      ["hips", "spine", "chest"].map((trunk) => `${side}${bone}/${trunk}`))).sort());
    for (const { a: [arm], b: [trunk], gap, tolerance } of apart) {
      assert.ok(gap <= 0 && tolerance !== undefined && tolerance > 0, `${arm} ${trunk} ${gap}`);
      const other = apart.find(({ a, b }) => a[0] === arm!.replace("left", "right") && b[0] === trunk)!;
      assert.ok(nclose(gap, other.gap, 0.001), `${arm} ${trunk}`);
    }
    // A hand hangs far below the chest, so it may not enter it at all.
    assert.equal(apart.find(({ id }) => id === "leftHand/chest")!.gap, 0);
  });

  test("the breastbone gives way by the measured share of a chest's own depth", (): void => {
    const pressed = (of: Rig) => of.channels!.find(({ id }) => id === "compression")!;
    const { unit, rest: still, range } = pressed(rig);
    assert.deepEqual([unit, still, range!.least], ["m", 0, 0]);
    // The average man's chest is as deep as those that were pressed in by 40 to 50 mm.
    assert.ok(range!.most! > 0.04 && range!.most! < 0.065, String(range!.most));
    const deeper: Rig = rigOf({
      ...person,
      parameters: {
        ...HUMAN_TEST_PEOPLE.averageMan.params,
        body: { ...HUMAN_TEST_PEOPLE.averageMan.params.body, anatomy: { ...HUMAN_TEST_PEOPLE.averageMan.params.body!.anatomy!, chestDepth: 270 } },
      },
    });
    assert.ok(pressed(deeper).range!.most! > range!.most!);
  });

  test("each sound of speech moves channels of the face within their ranges", (): void => {
    const known: ReadonlySet<string> = new Set(rig.channels!.map(({ id }) => id));
    for (const { id, values } of rig.sounds!)
      for (const { of, value } of values)
        assert.ok(known.has(of) && value > 0 && value <= 1, `${id} ${of}`);
    assert.deepEqual(rig.sounds!.find(({ id }) => id === "sil"), { id: "sil", values: [] });
  });

  test("a keypoint picture draws every point that it has and no other", (): void => {
    for (const { points, layers } of rig.landmarks!) {
      const drawn: ReadonlySet<string> = new Set(layers.flat().flatMap((shape) => shape.type === "disc" ? [shape.at] : [shape.from, shape.to]));
      assert.deepEqual([...drawn].sort(), points.map(({ id }) => id).sort());
      // From the back to the front: the limbs, what caps them, and the hands.
      assert.deepEqual(layers.map((layer) => [...new Set(layer.map(({ type }) => type))]), [["ellipse"], ["disc"], ["line", "disc"]]);
      assert.ok(layers.flat().every(({ color }) => color.every((share) => share >= 0 && share <= 1) && Math.max(...color) > 0));
    }
  });

  test("a person whom nobody weighed has no mass and no strength", (): void => {
    const { massKg: _weight, ...unweighed } = person;
    const hullMass = vi.spyOn(AutoMovieGeometryPhysics, "hullFacesMass");
    const capsuleMass = vi.spyOn(AutoMovieGeometryPhysics, "capsuleMass");
    const light: Rig = (() => {
      try {
        return rigOf(unweighed);
      } finally {
        hullMass.mockRestore();
        capsuleMass.mockRestore();
      }
    })();
    assert.equal(hullMass.mock.calls.length, 0);
    assert.equal(capsuleMass.mock.calls.length, 0);
    assert.ok(light.links.every(({ mass }) => mass === null));
    const freedoms: readonly IAutoMovieRigFreedom[] = light.joints!.flatMap(({ motion }): readonly IAutoMovieRigFreedom[] =>
      motion.type === "axes" ? motion.axes : [motion.x, motion.y, motion.twist]);
    assert.ok(freedoms.every(({ strength }) => strength === undefined));
    assert.deepEqual(light.sites, rig.sites);
  });

  test("pure geometric rig mode skips segment mass and inertia while keeping exact sites and joints", (): void => {
    const hullMass = vi.spyOn(AutoMovieGeometryPhysics, "hullFacesMass");
    const capsuleMass = vi.spyOn(AutoMovieGeometryPhysics, "capsuleMass");
    const result = (() => {
      try {
        return compiler.model.product(person, { type: "rig", mass: "rig" } as { readonly type: "rig" });
      } finally {
        hullMass.mockRestore();
        capsuleMass.mockRestore();
      }
    })();
    assert.ok(result.success);
    assert.equal(hullMass.mock.calls.length, 0);
    assert.equal(capsuleMass.mock.calls.length, 0);
    assert.ok(result.value.links.every(({ mass }) => mass === null));
    assert.deepEqual(result.value.sites, rig.sites);
    assert.deepEqual(result.value.ends, rig.ends);
    assert.deepEqual(result.value.landmarks, rig.landmarks);
    assert.equal(result.value.joints!.length, rig.joints!.length);
    assert.ok((result.warnings ?? []).every(({ path }) => !path.endsWith("massKg")));
  });

  test("one weighed part keeps its mass, and the parts that nobody weighed are told beside the rig", (): void => {
    const result = compiler.model.product({
      ...person, segmentMasses: [{ bone: "hips", massKg: 10, source: "a scale" }],
    }, { type: "rig" });
    assert.ok(result.success);
    const massOf = ({ links }: Rig): number => links.reduce((sum, { mass }) => sum + (mass?.mass ?? 0), 0);
    assert.ok(Math.abs(result.value.links.find(({ id }) => id === "hips")!.mass!.mass - 10) < 0.001);
    assert.ok(Math.abs(massOf(result.value) - massOf(rig)) < 0.001);
    const missing = (result.warnings ?? []).filter(({ path }) => path.includes("segmentMasses"));
    assert.ok(missing.length > 0);
    assert.ok(missing.every(({ severity }) => severity === "warning"));
  });

  test("what it assumes and what it lacks is told beside it", (): void => {
    const { massKg: _weight, ...unweighed } = person;
    // The compiler orders findings by place and text, so only their set counts here.
    const named = (input: IAutoMovieHumanInput): readonly string[] => {
      const result = compiler.model.product(input, { type: "rig" });
      assert.ok(result.success);
      assert.ok((result.warnings ?? []).every(({ severity }) => severity === "warning"));
      return (result.warnings ?? []).map(({ value }) => String(value)).sort();
    };
    const rounded: string | undefined = figureWarnings(rig).map(({ value }) => String(value)).find((value) => value.startsWith("crown, "));
    assert.match(rounded!, /nose.*leftElbow.*rightKnee/u);
    const deep: readonly string[] = rig.relations!.flatMap((relation) =>
      relation.type === "apart" && relation.gap < 0 ? [relation.id] : []);
    const assumed: readonly string[] = [
      ...(deep.length === 0 ? [] : [deep.join(", ")]),
      "coco-wholebody", "skin",
      "leftShoulder, rightShoulder", "leftLowerArm, rightLowerArm",
      "leftUpperLeg.flexion, rightUpperLeg.flexion", "compression",
      "jawLeft, jawRight, jawForward", "mouth, chin, leftJaw, rightJaw", rounded!, rig.shares!.map(({ id }) => id).join(", "),
    ];
    const legs: string = ["left", "right"].flatMap((side) =>
      ["UpperLeg", "LowerLeg", "Foot"].map((bone) => `${side}${bone}.flexion`)).join(", ");
    const known: readonly string[] = named(person);
    const single: string | undefined = known.find((value) => ![...assumed, legs].includes(value));
    assert.match(single!, /leftUpperArm\.y.*leftLowerArm\.flexion.*leftUpperLeg\.abduction/u);
    assert.deepEqual(known, [...assumed, legs, single!].sort());
    // Nobody measured a strength without a weight, so none is assumed either. The missing weight is told, and it has no value.
    assert.deepEqual(named(unweighed), [...assumed, "null"].sort());
    const missing = compiler.model.product(unweighed, { type: "rig" }).warnings?.filter(({ value }) => value === null);
    assert.deepEqual(missing?.map(({ path }) => path.endsWith("massKg")), [true]);
    // An age outside of the measured ones is told for the arms, not only for the legs.
    const told = (age?: number): string => figureWarnings(rig, age).find(({ value }) => value === single)!.reason;
    for (const age of [8, 90]) assert.match(told(age), new RegExp(`This person is ${age}, where nobody measured it`, "u"));
    for (const age of [15, 40, 83]) assert.doesNotMatch(told(age), /nobody measured it/u);
    assert.match(told(), /Nobody stated the age/u);
    const blind: Rig = { ...rig, sites: rig.sites!.filter(({ id }) => id !== "eyes") };
    assert.deepEqual(figureWarnings(blind).map(({ value }) => value).slice(0, 4), ["eyes", "coco18", "coco-wholebody", "skin"]);
    const stiff: Rig = { ...rig, joints: rig.joints!.filter(({ id }) => id !== "jaw") };
    assert.ok(figureWarnings(stiff).some(({ value }) => value === "jawOpen, jawLeft, jawRight, jawForward"));
  });
});
