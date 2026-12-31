import { AutoMovieGeometryMath, AutoMovieGeometrySolidQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
  IAutoMovieRigPose,
  IAutoMovieSkinFloor,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTongueSections } from "../head/mouth-construction/humanTongueSections";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanTonguePosePrepare } from "../head/tongue-pose/humanTonguePosePrepare";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { HUMAN_TONGUE_LAW } from "./HUMAN_TONGUE_LAW";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { divideHumanTongue } from "./divideHumanTongue";
import { prepareHumanTongueWeights } from "./prepareHumanTongueWeights";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { readHumanMouthWall } from "./readHumanMouthWall";
import { stateSkinHelper } from "./stateSkinHelper";

/** A tongue 50 mm long and 22 mm high inside a lower arch, scaled by `k`. */
function rest(k: number = 1): IAutoMovieHumanTongueRest {
  return {
    tip: 60 * k,
    back: 10 * k,
    tipTop: 8 * k,
    dorsum: 22 * k,
    floor: 0,
    margin: [
      [15 * k, 18 * k],
      [30 * k, 17 * k],
      [45 * k, 13 * k],
      [58 * k, 6 * k],
    ],
    molars: 30 * k,
  };
}

/** A mouth round that tongue: both arches, both lips and a level palate. */
function mouthOf(): NonNullable<Parameters<typeof deriveHumanTongueRig>[3]> {
  const arch: readonly (readonly [x: number, z: number, turn: number, kind: string])[] = [
    [64, 3, 0.25, "incisor"], [61, 9, 0.6, "incisor"], [53, 14, 1, "canine"],
    [45, 17.5, 1.2, "premolar"], [36, 20, 1.3, "molar"], [25, 22, 1.4, "molar"],
  ];
  const teeth = (["lower", "upper"] as const).flatMap((jaw) => [1, -1].flatMap((side) =>
    arch.map(([x, z, turn, kind]) => ({
      name: `${jaw}.${side}.${x}`, jaw,
      crown: { name: kind, kind, width: 7, depth: 6, height: 8, neck: 5 },
      neck: [x + (jaw === "upper" ? 2 : 0), jaw === "lower" ? 4 : 19, side * z],
      axis: [0, jaw === "lower" ? 1 : -1, 0],
      along: [-AutoMovieGeometryMath.sin(turn), 0, side * AutoMovieGeometryMath.cos(turn)],
      out: [AutoMovieGeometryMath.cos(turn), 0, side * AutoMovieGeometryMath.sin(turn)],
    } as unknown as IAutoMovieHumanToothPlacement))));
  return {
    teeth, stomion: 12, front: 76, width: 25, upper: 9, lower: 10, ridge: [57, 24],
    cavity: [55, 10].map((x) => ({ x, y: 12, width: 24, up: 14, down: 14, sweep: 0 })),
  };
}

interface IFrame {
  position: AutoMovieVector3Tuple;
  rotation: AutoMovieQuaternionTuple;
}

const JAW: IFrame = {
  position: [-0.03, 0.02, 0],
  rotation: [0, 0, 0, 1],
};

type IValues = readonly IAutoMovieRigPose.IValue[];

/** Farthest that the base slides with its jaw either way in these tests, metres. */
const SLIDE: number = 0.02;

/** The rig of a tongue whose base slides on a jaw that opens under a head. */
function stateTongue(
  { helpers: [base, ...helpers] }: IHumanTongueRig,
  { position, rotation }: IFrame,
  floors: readonly IAutoMovieSkinFloor[] = [],
): IAutoMovieSkinRig {
  const carried: readonly IHumanHelper[] = [
    {
      ...base!,
      slide: { min: { x: -SLIDE, y: -SLIDE, z: -SLIDE }, max: { x: SLIDE, y: SLIDE, z: SLIDE } },
    },
    ...helpers,
  ];
  return {
    rig: {
      type: "rig",
      id: "tongue",
      links: ["head", "jaw", ...carried.map(({ bone }) => bone)].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "jaw",
          parent: "head",
          child: "jaw",
          frame: {
            position: { x: position[0], y: position[1], z: position[2] },
            rotation: { x: rotation[0], y: rotation[1], z: rotation[2], w: rotation[3] },
          },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: -1 }, range: null, rest: 0 }],
          },
        },
        ...carried.map(stateSkinHelper),
      ],
      channels: [],
      couplings: [],
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    floors,
  };
}

/** The slide of the base in the frame of the jaw. */
function slideOf({ x, y, z }: IAutoMovieVector3): IValues {
  return Object.entries({ slideX: x, slideY: y, slideZ: z })
    .map(([axis, value]) => ({ coordinate: { of: "tongueBase", axis }, value }));
}

/** Prepare the frames of the jaw and of each helper in a pose, as they stand on the jaw at rest. */
function placeOf(skin: IAutoMovieSkinRig): (values?: IValues) => Map<string, IFrame> {
  const poser: IHumanSkinPoser = prepareHumanSkinPoser(skin);
  const framesOf = (bones: IHumanSkinPoser["rest"]): Map<string, IFrame> =>
    new Map(bones.flatMap(({ bone, worldPosition: p, worldRotation: r }): [string, IFrame][] =>
      bone === "head" ? [] : [[bone, { position: [p.x, p.y, p.z], rotation: [r.x, r.y, r.z, r.w] }]]));
  const still: IFrame = framesOf(poser.rest).get("jaw")!;
  return (values = []) => {
    const frames: Map<string, IFrame> = framesOf(poser.place(values).bones);
    const jaw: IFrame = frames.get("jaw")!;
    const [x, y, z, w]: AutoMovieQuaternionTuple = jaw.rotation;
    const back: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.multiply(still.rotation, [-x, -y, -z, w]);
    return new Map([...frames].map(([bone, { position, rotation }]): [string, IFrame] => {
      const arm: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(back, [
        position[0] - jaw.position[0], position[1] - jaw.position[1], position[2] - jaw.position[2],
      ]);
      return [bone, {
        position: [still.position[0] + arm[0], still.position[1] + arm[1], still.position[2] + arm[2]],
        rotation: AutoMovieGeometrySolidQuaternion.multiply(back, rotation),
      }];
    }));
  };
}

/** World place of the front end of a tongue scaled by `k`, carried by the tip helper, mm. */
function tipAt(
  rig: IHumanTongueRig,
  tongue: IAutoMovieHumanTonguePose,
  k: number = 1,
): AutoMovieVector3Tuple {
  const skin: IAutoMovieSkinRig = stateTongue(rig, JAW);
  const read = humanTonguePosePrepare(skin, rig.motions);
  const place = placeOf(skin);
  const helper: IFrame = place().get("tongueTip")!;
  const { tip, tipTop } = rest(k);
  // The helper rests unturned here, so the offset is already in its frame.
  const offset: AutoMovieVector3Tuple = [
    tip / 1000 - helper.position[0],
    tipTop / 1000 - helper.position[1],
    0,
  ];
  const posed: IFrame = place(read(tongue)).get("tongueTip")!;
  const arm: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(posed.rotation, offset);
  return [
    (posed.position[0] + arm[0]) * 1000,
    (posed.position[1] + arm[1]) * 1000,
    (posed.position[2] + arm[2]) * 1000,
  ];
}

describe("deriveHumanTongueRig", (): void => {
  const rig: IHumanTongueRig = deriveHumanTongueRig(rest(), JAW);
  const skin: IAutoMovieSkinRig = stateTongue(rig, JAW);
  const place = placeOf(skin);
  const read = humanTonguePosePrepare(skin, rig.motions);

  test.each([16, 32])("Group tongue motions and locate qualifying carrier stations without copies at %i joints", (n) => {
    const work: number[] = [];
    const chain = Array.from({ length: n }, (_, i) => ({
      helper: "link" + i + "_", parent: i ? "link" + (i - 1) + "_" : "tongueBase",
      basis: "section" as const, station: 1 - i / n, lateral: 0, vertical: 0,
    }));
    const margins = chain.map((joint, i) => ({
      ...joint, parent: joint.helper, helper: "side" + i, lateral: -1,
      station: joint.station - (i % 2 ? 0.5 : 0.25) / n,
    }));
    for (const angle of [180, 0, 180]) {
      let reads = 0;
      const result = divideHumanTongue({
        ...HUMAN_TONGUE_LAW,
        sag: 1,
        joints: [...chain, ...margins],
        motions: chain.map((joint) => ({
          field: "curl" as const,
          direction: 1 as const,
          get helper() {
            ++reads;
            return joint.helper;
          },
          values: [angle, 0, 12, 1, 2, 3] as const,
        })),
      }, 8 * n);
      work.push(reads);
      // Sag is pi mm at 180 degrees. Two equal parts are sufficient.
      const parts = angle ? 2 : 1;
      assert.equal(result.joints.length, (parts + 1) * n);
      assert.equal(result.motions.length, parts * n);
      for (const [i, joint] of chain.entries()) {
        const at = parts * i;
        assert.equal(result.joints[at]!.helper, joint.helper);
        assert.equal(result.joints[at]!.parent, i && angle ? joint.parent + "2" : joint.parent);
        assert.equal(result.joints[n * parts + i]!.parent, angle && i % 2 ? joint.helper + "2" : joint.helper);
        assert.deepEqual(result.motions[at]!.values, [angle / parts, 0, 12 / parts, 1, 2, 3]);
        if (angle) {
          assert.equal(result.joints[at + 1]!.parent, joint.helper);
          assert.deepEqual(result.motions[at + 1]!.values, [90, 0, 6, 0, 0, 0]);
        }
      }
    }
    assert.deepEqual(work, [n, n, n]);
  });

  test.each([16, 32])("reuses only the width at each reconstructed ring of %i tongue points", (n) => {
    const tongue = rest();
    const length = tongue.tip - tongue.back;
    const sections = humanTongueSections(tongue);
    const { joints } = divideHumanTongue(HUMAN_TONGUE_LAW, length);
    const expected = prepareHumanTongueWeights(tongue.back, length, sections, joints);
    const reads = { half: 0, height: 0 };
    const measured = sections.map((section) => new Proxy(section, {
      get(target, key) {
        if (key === "half") ++reads.half;
        if (key === "centre" || key === "up" || key === "down") ++reads.height;
        return Reflect.get(target, key);
      },
    }));
    const weigh = prepareHumanTongueWeights(tongue.back, length, measured, joints);
    const knot = sections[Math.floor(sections.length / 2)]!.share;
    const rows = [1, knot, 0, knot + Number.EPSILON, 0.25, knot, 1];
    for (const share of rows) {
      const x = (tongue.back + length * share) / 1000;
      for (let i = 0; i < n; ++i) {
        const point = [x, 0.01, (i % 2 ? 1 : -1) * i / 2000];
        assert.deepEqual([...weigh(point)], [...expected(point)]);
      }
    }
    // One width per consecutive ring. Each interior interval needs
    // both widths, even when its first point is on the midline.
    assert.ok(reads.height === 0 && reads.half <= 2 * rows.length, JSON.stringify(reads));
  });

  test("dorsal thickness alone does not change the chain's reach", (): void => {
    const thicker: IHumanTongueRig = deriveHumanTongueRig({ ...rest(), dorsum: 24 }, JAW);
    const neutral: AutoMovieVector3Tuple = tipAt(rig, {});
    const other: AutoMovieVector3Tuple = tipAt(thicker, {});
    for (const protrusion of [-1, 1]) {
      const a: AutoMovieVector3Tuple = tipAt(rig, { protrusion });
      const b: AutoMovieVector3Tuple = tipAt(thicker, { protrusion });
      for (let k: number = 0; k < 3; ++k) {
        const error: number = (a[k]! - neutral[k]!) - (b[k]! - other[k]!);
        assert.ok(Math.abs(error) < 1e-9, `tip excursion changed by ${error} mm on axis ${k}`);
      }
    }
  });

  test("the two sides of a closing section share one limiting motion", (): void => {
    const tongue: IAutoMovieHumanTongueRest = rest();
    const sections: ReturnType<typeof humanTongueSections> = humanTongueSections(tongue);
    for (const end of [0, 1]) {
      function difference(distance: number): number {
        const x: number = end ? tongue.tip - distance : tongue.back + distance;
        const section: ReturnType<typeof readHumanTongueSection> = readHumanTongueSection(
          sections, (x - tongue.back) / (tongue.tip - tongue.back),
        );
        const scores: Map<string, number> = new Map();
        for (const sign of [-1, 1]) {
          const y: number = section.centre + (sign === 1 ? section.up : -section.down);
          for (const [joint, weight] of rig.weigh([x / 1000, y / 1000, 0]))
            scores.set(joint, (scores.get(joint) ?? 0) + sign * weight);
        }
        return Math.max(...Array.from(scores.values(), Math.abs));
      }
      const far: number = difference(0.001);
      const near: number = difference(0.0001);
      assert.ok(near <= far / 5 + 1e-12, `end ${end} helper difference ${near} vs ${far}`);
    }
  });

  test("a section follows one turn, shared between the chain and the margins of its side", (): void => {
    const chain: readonly string[] = ["tongueBase", "tongueRoot", "tongueBody", "tongueBlade", "tongueTip"];
    const parent: ReadonlyMap<string, string> =
      new Map(rig.helpers.map(({ bone, parent }) => [bone, parent]));
    const sections: ReturnType<typeof humanTongueSections> = humanTongueSections(rest());
    for (let i = 0; i <= 200; ++i) {
      const share: number = i / 200;
      const x: number = (rest().back + share * (rest().tip - rest().back)) / 1000;
      const { centre, half } = readHumanTongueSection(sections, share);
      // The chain's share with the margins counted to the joint they ride on.
      const shares = [-1, -0.6, 0, 0.3, 1].map((across): number[] => {
        const weights = rig.weigh([x, centre / 1000, across * half / 1000]);
        assert.ok(weights.size <= 4, `${weights.size} joints at ${share}`);
        const sum: Map<string, number> = new Map(chain.map((joint) => [joint, 0]));
        for (const [joint, weight] of weights) {
          if (joint.startsWith(across < 0 ? "right" : "left")) assert.fail(`${joint} at ${across}`);
          const own: string = chain.includes(joint) ? joint : parent.get(joint)!;
          sum.set(own, sum.get(own)! + weight);
        }
        return [...sum.values()];
      });
      for (const row of shares) {
        assert.ok(nclose(row.reduce((a, b) => a + b, 0), 1, 1e-12));
        row.forEach((weight, k) => assert.ok(nclose(weight, shares[0]![k]!, 1e-12)));
      }
    }
    // The root end stays on the floor of the mouth, and the front end is the tip's.
    assert.deepEqual([...rig.weigh([rest().back / 1000, 0.01, 0])], [["tongueBase", 1]]);
    assert.deepEqual([...rig.weigh([rest().tip / 1000, 0.008, 0])], [["tongueTip", 1]]);
  });

  test("a person's own strength of a control scales it alone, and 0 keeps the tongue flat", (): void => {
    const weak: IHumanTongueRig = deriveHumanTongueRig(rest(), JAW, undefined, undefined, { roll: 0, curl: 0.5 });
    weak.motions.forEach(({ field, flexion, twist }, n: number): void => {
      const usual = rig.motions[n]!;
      const share: number = field === "roll" ? 0 : field === "curl" ? 0.5 : 1;
      assert.ok(nclose(flexion, share * usual.flexion, 1e-12));
      assert.ok(nclose(twist, share * usual.twist, 1e-12));
    });
  });

  test("turning aside lifts neither side of the chain", (): void => {
    for (const { field, helper, values } of HUMAN_TONGUE_LAW.motions)
      if (field === "lateral" && !helper.startsWith("left")) assert.equal(Math.abs(values[0]), 0);
  });

  test("a symmetric slide has no crease at the dorsal midline", (): void => {
    const dorsal = (z: number): number => rig.weigh([0.04, 0.021, z]).get("tongueBody")!;
    const centre: number = dorsal(0);
    const near: number = Math.abs(dorsal(0.00005) - centre);
    const far: number = Math.abs(dorsal(0.0001) - centre);
    assert.ok(near <= far / 3 + 1e-12, `dorsal change ${near} vs ${far}`);
  });

  test("no weight jumps across the dorsum", (): void => {
    for (const x of [32, 40]) {
      let previous: Map<string, number> = new Map();
      let jump: number = 0;
      for (let i: number = 0; i <= 3000; ++i) {
        const next: Map<string, number> = rig.weigh([x / 1000, 0.021, i / 1e6]);
        if (i > 0)
          for (const [joint, weight] of previous)
            jump = Math.max(jump, Math.abs(weight - (next.get(joint) ?? 0)));
        previous = next;
      }
      assert.ok(jump * 50 < 0.1, `step at ${x} mm could jump ${jump * 50} mm`);
    }
  });

  test.each([0.8, 1, 1.2])("hangs bilateral helpers on a base on the jaw, each after its parent, inside a tongue of size %s", (size: number): void => {
    const rig: IHumanTongueRig = deriveHumanTongueRig(rest(size), JAW);
    assert.deepEqual([rig.helpers[0]!.bone, rig.helpers[0]!.parent], ["tongueBase", "jaw"]);
    const seen: Set<string> = new Set(["jaw"]);
    for (const helper of rig.helpers) {
      assert.ok(seen.has(helper.parent), `${helper.bone} before ${helper.parent}`);
      seen.add(helper.bone);
    }
    const frames = placeOf(stateTongue(rig, JAW))();
    for (const [left, right] of [
      ["leftTongueBodyMargin", "rightTongueBodyMargin"],
      ["leftTongueBladeMargin", "rightTongueBladeMargin"],
    ] as const) {
      const l = frames.get(left)!.position;
      const r = frames.get(right)!.position;
      assert.ok(l[2] < 0, `${left} lies on the person's left`);
      assert.ok(Math.abs(l[0] - r[0]) < 1e-12 && Math.abs(l[1] - r[1]) < 1e-12);
      assert.ok(Math.abs(l[2] + r[2]) < 1e-12);
    }
    const { tip, back, floor, dorsum } = rest(size);
    for (const [bone, frame] of frames) {
      if (bone === "jaw" || bone === "tongueBase") continue;
      const [x, y] = [frame.position[0] * 1000, frame.position[1] * 1000];
      assert.ok(x > back && x < tip, `${bone} along the tongue at ${x}`);
      assert.ok(y >= floor && y <= dorsum + 1e-9, `${bone} within its height at ${y}`);
    }
    // The chain runs from the root back to the tip forward.
    const chain = ["tongueRoot", "tongueBody", "tongueBlade", "tongueTip"].map(
      (bone: string): number => frames.get(bone)!.position[0],
    );
    assert.ok(chain.every((x: number, i: number): boolean => i === 0 || x > chain[i - 1]!));
  });

  test("a tongue has the joints that its length needs, and they turn it as far", (): void => {
    const [short, usual, grown, long] = [0.8, 1, 1.4, 6].map((size) => deriveHumanTongueRig(rest(size), JAW));
    // The base, the four of the chain and a pair of margins on each of two.
    for (const { helpers } of [short!, usual!, grown!]) assert.equal(helpers.length, 9);
    assert.ok(long!.helpers.length > 9);
    const turnOf = ({ motions }: IHumanTongueRig, name: string): number => motions
      .filter(({ field, direction, joint }) => field === "curl" && direction === 1 && joint.startsWith(name))
      .reduce((sum, { flexion }) => sum + flexion, 0);
    for (const name of ["tongueBlade", "tongueTip"])
      assert.ok(nclose(turnOf(long!, name), turnOf(usual!, name), 1e-12), name);
    const seen: Set<string> = new Set(["jaw"]);
    for (const { bone, parent } of long!.helpers) {
      assert.ok(seen.has(parent), `${bone} before ${parent}`);
      seen.add(bone);
    }
  });

  test("rests where its tongue does whatever the jaw's frame", (): void => {
    const turned: IFrame = {
      position: [0.01, -0.04, 0],
      rotation: AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], 12),
    };
    const a = place();
    const b = placeOf(stateTongue(deriveHumanTongueRig(rest(), turned), turned))();
    for (const [bone, frame] of a) {
      if (bone === "jaw" || bone === "tongueBase") continue;
      const other = b.get(bone)!;
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(frame.position[k]! - other.position[k]!) < 1e-12, `${bone} place`);
    }
  });

  test.each([0.8, 1, 1.2])("moves the tip of a tongue of size %s the way each field names, by a share of its length", (size: number): void => {
    const rig: IHumanTongueRig = deriveHumanTongueRig(rest(size), JAW);
    const { tip, back } = rest(size);
    const still = tipAt(rig, {}, size);
    /** In lengths of the tongue. */
    const shift = (tongue: IAutoMovieHumanTonguePose): AutoMovieVector3Tuple => {
      const p = tipAt(rig, tongue, size);
      const length: number = tip - back;
      return [(p[0] - still[0]) / length, (p[1] - still[1]) / length, (p[2] - still[2]) / length];
    };
    assert.ok(shift({ protrusion: 1 })[0] > 0.2, "protrusion 1 slides it forward");
    assert.ok(shift({ protrusion: -1 })[0] < 0, "protrusion -1 draws it back");
    assert.ok(shift({ height: 1 })[1] > 0.1, "height 1 raises it");
    assert.ok(shift({ tipElevation: 1 })[1] > 0.06, "tipElevation 1 raises it");
    assert.ok(shift({ tipElevation: -1 })[1] < -0.06, "tipElevation -1 lowers it");
    assert.ok(shift({ curl: 1 })[1] > 0.06, "curl 1 raises it");
    assert.ok(shift({ press: 1 })[1] > 0.06, "press 1 raises it");
    for (const field of ["lateral", "lateralProtrusion", "tipLateral"] as const) {
      const left = shift({ [field]: 1 });
      const right = shift({ [field]: -1 });
      assert.ok(left[2] < -0.06, `${field} 1 turns it to the person's left`);
      assert.ok(Math.abs(left[2] + right[2]) < 1e-9, `${field} mirrors`);
      assert.ok(Math.abs(left[0] - right[0]) < 1e-9 && Math.abs(left[1] - right[1]) < 1e-9);
    }
  });

  test("an adult's tongue put out and swung reaches 42 mm to each side", (): void => {
    const { tip, back } = rest();
    const size: number = HUMAN_TONGUE_LAW.length / (tip - back);
    const adult: IHumanTongueRig = deriveHumanTongueRig(rest(size), JAW);
    const still: AutoMovieVector3Tuple = tipAt(adult, {}, size);
    for (const side of [1, -1]) {
      const reached: AutoMovieVector3Tuple = tipAt(adult, { lateralProtrusion: side }, size);
      // The person's left lies at negative Z.
      const reach: number = side * (still[2] - reached[2]);
      assert.ok(Math.abs(reach - 42) <= 1, `${reach} mm to side ${side}`);
      assert.ok(reached[0] > still[0], "the tip stands in front of its rest");
    }
  });

  test("no sum of the fields carries the tongue through the floor of its mouth", (): void => {
    const turned: IFrame = {
      position: [0.01, -0.04, 0],
      rotation: AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], 12),
    };
    // Rounding of metres below one, in millimetres.
    const rounding: number = 1e-10;
    for (const jaw of [JAW, turned])
      for (const tipTop of [0.5, 4, 8, 14]) {
        const tongue: IAutoMovieHumanTongueRest = { ...rest(), tipTop, floor: -1.5 };
        const own: IHumanTongueRig = deriveHumanTongueRig(tongue, jaw);
        const free: IAutoMovieSkinRig = stateTongue(own, jaw);
        const read = humanTonguePosePrepare(free, own.motions);
        const plain = placeOf(free);
        const settle = placeOf(stateTongue(own, jaw, [own.floor]));
        const still = plain();
        const lowest = (frames: ReadonlyMap<string, IFrame>): number => {
          return 1000 * Math.min(...own.floor.points.map(({ position: p, links, weights }): number => {
            const arm: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(jaw.rotation, [p.x, p.y, p.z]);
            const point: AutoMovieVector3Tuple = [
              jaw.position[0] + arm[0], jaw.position[1] + arm[1], jaw.position[2] + arm[2],
            ];
            return links.reduce((height: number, joint: string, k: number): number => {
              const from: IFrame = still.get(joint)!;
              const to: IFrame = frames.get(joint)!;
              const [x, y, z, w]: AutoMovieQuaternionTuple = from.rotation;
              const moved: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(
                AutoMovieGeometrySolidQuaternion.multiply(to.rotation, [-x, -y, -z, w]),
                [point[0] - from.position[0], point[1] - from.position[1], point[2] - from.position[2]],
              );
              return height + weights[k]! * (to.position[1] + moved[1]);
            }, 0);
          })) - tongue.floor;
        };
        const bottom: number = Math.min(0, lowest(still));
        assert.ok(bottom >= -rounding, `rests ${bottom} mm under its floor`);

        const lowered: IAutoMovieHumanTonguePose = { height: -1, tipElevation: -1, curl: -1 };
        for (const pose of [
          { height: -1 }, { tipElevation: -1 }, { curl: -1 }, lowered,
          { ...lowered, protrusion: 1 }, { ...lowered, protrusion: -1 },
          { ...lowered, roll: 1, lateral: 1 }, { ...lowered, roll: -1, width: 1, tipLateral: 1 },
        ] satisfies IAutoMovieHumanTonguePose[]) {
          const least: number = lowest(settle(read(pose)));
          assert.ok(least >= -rounding, `${JSON.stringify(pose)} at tip ${tipTop}: ${least} mm`);
        }
        // The plain sum passes the floor, so the floor is what stops it.
        assert.ok(lowest(plain(read(lowered))) < -1);
      }
  });

  test("a tongue put out clears the teeth and the lips of an open mouth and halts in a shut one", (): void => {
    const mouth = mouthOf();
    const own: IHumanTongueRig = deriveHumanTongueRig(rest(), JAW, undefined, mouth);
    const [lower, upper] = [readHumanMouthWall(mouth, "lower"), readHumanMouthWall(mouth, "upper")];
    const free: IAutoMovieSkinRig = stateTongue(own, JAW);
    const read = humanTonguePosePrepare(free, own.motions);
    const plain = placeOf(free);
    const settle = placeOf(stateTongue(own, JAW, [own.floor]));
    const rested = plain();
    /** The floor's points as they stand on the jaw at rest, however far it is open, millimetres. */
    const points = (frames: ReadonlyMap<string, IFrame>): AutoMovieVector3Tuple[] =>
      own.floor.points.map(({ position: p, links, weights }): AutoMovieVector3Tuple => {
        const sum: AutoMovieVector3Tuple = [0, 0, 0];
        links.forEach((joint, k): void => {
          const [from, to] = [rested.get(joint)!, frames.get(joint)!];
          const [x, y, z, w]: AutoMovieQuaternionTuple = from.rotation;
          const arm: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(
            AutoMovieGeometrySolidQuaternion.multiply(to.rotation, [-x, -y, -z, w]),
            [p.x + JAW.position[0] - from.position[0], p.y + JAW.position[1] - from.position[1], p.z - from.position[2]],
          );
          for (const a of [0, 1, 2] as const) sum[a] += 1000 * weights[k]! * (to.position[a] + arm[a]);
        });
        return sum;
      });
    const pose = (
      opening: number, tongue: IAutoMovieHumanTonguePose, slide?: IAutoMovieVector3,
    ): AutoMovieVector3Tuple[] => points(settle([
      { coordinate: { of: "jaw", axis: "flexion" }, value: opening },
      ...(slide === undefined ? [] : slideOf(slide)),
      ...read(tongue),
    ]));
    /** Greatest depth of a point in the lower wall, millimetres. */
    const depth = (at: readonly AutoMovieVector3Tuple[]): number =>
      Math.max(...at.map(([x, y, z]) => (lower(x, z) ?? -Infinity) - y));
    const front = (at: readonly AutoMovieVector3Tuple[]): number => Math.max(...at.map(([x]) => x));

    // A tongue at rest beside the crowns touches none, so no depth is granted.
    assert.ok(depth(points(rested)) <= 0);
    assert.ok(depth(points(plain(read({ protrusion: 1 })))) > 3, "the plain sum passes the teeth");
    const out = pose(40, { protrusion: 1 });
    assert.ok(depth(out) < 0.1, `${depth(out)} mm deep in the teeth`);
    assert.ok(front(out) > 85, `put out to ${front(out)} mm`);

    // Shut, the upper crowns stop it behind the lips.
    const shut = pose(0, { protrusion: 1 });
    assert.ok(front(shut) < mouth.front, `put out to ${front(shut)} mm through shut teeth`);
    const [still, raised] = [pose(0, { height: 0.001 }), pose(0, { height: 1 })];
    raised.forEach(([x, y, z], i): void => {
      const bound: number = Math.max(mouth.cavity[0]!.y + mouth.cavity[0]!.up, still[i]![1]);
      assert.ok(y <= bound + 0.05, `${y} mm over the palate at ${x}`);
      const hang: number | null = upper(x, z);
      if (hang !== null && upper(still[i]![0], still[i]![2]) === null)
        assert.ok(y <= hang + 0.1, `${y - hang} mm in the upper crowns`);
    });
    assert.ok(Math.max(...raised.map(([, y]) => y)) > Math.max(...still.map(([, y]) => y)) + 1, "it still rises");

    // A jaw that slid back and up carries the tongue along. The palate halts it there too.
    const slide: IAutoMovieVector3 = { x: -0.002, y: 0.0005, z: 0 };
    const [low, high] = [pose(0, { height: 0.001 }, slide), pose(0, { height: 1 }, slide)];
    const palate: number = mouth.cavity[0]!.y + mouth.cavity[0]!.up;
    high.forEach(([x, y], i): void =>
      assert.ok(y <= Math.max(palate, low[i]![1]) + 0.05, `${y} mm over the palate at ${x} after a slide`));
    assert.ok(Math.max(...high.map(([, y]) => y)) > Math.max(...low.map(([, y]) => y)) + 1, "it still rises after a slide");
  });

  test("no turn of the tongue turns the slide of its base", (): void => {
    const slide: IAutoMovieVector3 = { x: 0.016, y: -0.001, z: 0.005 };
    for (const tongue of [{}, { height: 1 }, { protrusion: 1, lateral: 1 }, { curl: 1, roll: -1 }]) {
      const [still, slid] = [place(read(tongue)), place([...slideOf(slide), ...read(tongue)])];
      for (const [bone, { position, rotation }] of slid) {
        if (bone === "jaw") continue;
        const from: IFrame = still.get(bone)!;
        [slide.x, slide.y, slide.z].forEach((along, k): void =>
          assert.ok(Math.abs(position[k]! - from.position[k]! - along) <= 1e-12, `${bone} on axis ${k}`));
        assert.deepEqual(rotation, from.rotation);
      }
    }
  });

  test("the floor leaves a tongue without a turn at rest", (): void => {
    const stopped: IAutoMovieSkinRig = stateTongue(rig, JAW, [rig.floor]);
    const { poser, place: settle }: IHumanSkinPoser = prepareHumanSkinPoser(stopped);
    const still: IValues = rig.helpers.flatMap(({ bone }) =>
      ["flexion", "abduction", "twist"].map((axis) => ({ coordinate: { of: bone, axis }, value: 0 })));
    assert.deepEqual(settle(still).posed, poser.rest);
  });

  test("rolls the dorsum toward the person's left at roll 1", (): void => {
    const up = (tongue: IAutoMovieHumanTonguePose): AutoMovieVector3Tuple =>
      AutoMovieGeometrySolidQuaternion.rotate(
        place(read(tongue)).get("tongueBlade")!.rotation,
        [0, 1, 0],
      );
    assert.ok(up({ roll: 1 })[2] < -0.3);
    assert.ok(Math.abs(up({ roll: 1 })[2] + up({ roll: -1 })[2]) < 1e-9);
  });

  test("scales slides with the tongue's length and keeps the angles", (): void => {
    // As long as a tongue gets before a joint divides.
    const size: number = 1.4;
    const long: IHumanTongueRig = deriveHumanTongueRig(rest(size), JAW);
    assert.equal(long.motions.length, rig.motions.length);
    rig.motions.forEach((m, i: number): void => {
      const n = long.motions[i]!;
      assert.equal(n.joint, m.joint);
      assert.equal(n.flexion, m.flexion);
      for (const key of ["x", "y", "z"] as const)
        assert.ok(Math.abs(n.translation![key] - size * m.translation![key]) < 1e-15);
    });
  });

  test("ranges each helper over every field's full motion", (): void => {
    for (const m of rig.motions) {
      const helper = rig.helpers.find((h: IHumanHelper): boolean => h.bone === m.joint)!;
      for (const key of ["flexion", "abduction", "twist"] as const) {
        const range = helper.constraint[key];
        if (m[key] === 0) continue;
        assert.ok(range !== null && m[key] >= range.min && m[key] <= range.max, `${m.joint} ${key}`);
      }
      for (const key of ["x", "y", "z"] as const) {
        const v: number = m.translation![key];
        assert.ok(v >= helper.slide!.min[key] && v <= helper.slide!.max[key], `${m.joint} slide ${key}`);
      }
    }
  });

  test("binds the tongue's channels to its helpers, sliding the tip out and lifting it", (): void => {
    const pose = (channel: string): IValues => rig.expressionJoints
      .filter((j) => j.channel === channel)
      .flatMap(({ joint, flexion, abduction, twist, translation }) =>
        Object.entries({
          flexion, abduction, twist,
          slideX: translation!.x, slideY: translation!.y, slideZ: translation!.z,
        }).flatMap(([axis, value]) => value === 0 ? [] : [{ coordinate: { of: joint, axis }, value }]));
    const tip = place(pose("tongueOut")).get("tongueTip")!.position;
    const raised = place(pose("tongueTipUp")).get("tongueTip")!.position;
    const still = place().get("tongueTip")!.position;
    assert.ok(tip[0] - still[0] > 0.01);
    assert.ok(Math.abs(tip[2] - still[2]) < 1e-12, "tongueOut stays on the midline");
    assert.ok(raised[1] > still[1], "tongueTipUp lifts the tip");
  });

  test("licks from the left corner over the upper lip to the right one and comes home", (): void => {
    const at = (weight: number): IValues => rig.expressionJoints
      .filter((j) => j.channel === "tongueLickSweep")
      .flatMap(({ joint, way, ...end }) => {
        const { flexion, abduction, twist, translation } = way!.find((stage) => stage.at === weight) ?? end;
        return Object.entries({
          flexion, abduction, twist,
          slideX: translation!.x, slideY: translation!.y, slideZ: translation!.z,
        }).flatMap(([axis, value]) => value === 0 ? [] : [{ coordinate: { of: joint, axis }, value }]);
      });
    const tip = (weight: number) => place(at(weight)).get("tongueTip")!.position;
    const still = place().get("tongueTip")!.position;
    const [left, middle, right] = [tip(0.2), tip(0.5), tip(0.8)] as const;
    assert.ok(left[2] < still[2] - 0.005 && right[2] > still[2] + 0.005);
    assert.ok(Math.abs(middle[2] - still[2]) < 1e-12);
    for (const out of [left, middle, right]) assert.ok(out[0] > still[0]);
    assert.ok(middle[1] > left[1] && middle[1] > right[1]);
    assert.deepEqual(at(1), []);
  });

  test("weighs every tongue point bilaterally, the tip to the tip and the root to the root", (): void => {
    const { back, tip, dorsum } = rest();
    const sample = (share: number, y: number, z: number): Map<string, number> =>
      rig.weigh([(back + share * (tip - back)) / 1000, y / 1000, z / 1000]);
    const top = (weights: Map<string, number>): string =>
      [...weights].sort((a, b) => b[1] - a[1])[0]![0];
    for (const share of [0.05, 0.3, 0.5, 0.7, 0.95])
      for (const [y, z] of [
        [dorsum * 0.5, 4],
        [dorsum * 0.8, 1],
        [dorsum * 0.3, 7],
      ] as const) {
        const left = sample(share, y, -z);
        const right = sample(share, y, z);
        assert.ok([...left.values()].some((w: number): boolean => w > 0));
        for (const [joint, w] of left) {
          const mirror = joint.startsWith("left")
            ? joint.replace(/^left/, "right")
            : joint.startsWith("right")
              ? joint.replace(/^right/, "left")
              : joint;
          assert.ok(Math.abs((right.get(mirror) ?? 0) - w) < 1e-12, `${joint} mirrors at ${share}`);
        }
      }
    assert.equal(top(sample(0.97, dorsum * 0.3, 0.5)), "tongueTip");
    assert.ok(["tongueBase", "tongueRoot"].includes(top(sample(0.02, dorsum * 0.4, 1))));
  });
});
