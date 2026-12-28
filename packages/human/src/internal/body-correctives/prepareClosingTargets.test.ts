import { AutoMovieGeometryMath, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieRigCoupling, IAutoMovieRigJoint, IAutoMovieSkinRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { assertMirroredTargets } from "../test/skin-rig/assertMirroredTargets";
import { prepareMirroredCouplings } from "./prepareMirroredCouplings";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { prepareClosingTargets } from "./prepareClosingTargets";

const still = { x: 0, y: 0, z: 0, w: 1 };
/** Each hip lies 90 mm aside, and each leg of 800 leans out by 4 degrees. */
const [ASIDE, LONG, LEAN]: readonly [number, number, number] = [0.09, 0.8, 4];
const SLOPE: number = AutoMovieGeometryMath.tan(LEAN * Math.PI / 180);
const [AROUND, ALONG]: readonly [number, number] = [24, 30];

type IAxis = readonly [id: "flexion" | "abduction" | "twist", direction: IAutoMovieVector3];
const FLEXION: IAxis = ["flexion", { x: 0, y: 0, z: 1 }];
const ABDUCTION: IAxis = ["abduction", { x: 1, y: 0, z: 0 }];
const TWIST: IAxis = ["twist", { x: 0, y: 1, z: 0 }];
const turns = (...axes: readonly IAxis[]): IAutoMovieRigJoint["motion"] => ({
  type: "axes", axes: axes.map(([id, direction]) => ({ id, motion: "turn", direction, range: { least: -90, most: 90 }, rest: 0 })),
});
const SIDES = [["left", 1], ["right", -1]] as const;
const joint = (child: string, parent: string, position: IAutoMovieVector3, motion: IAutoMovieRigJoint["motion"]): IAutoMovieRigJoint =>
  ({ id: child, parent, child, frame: { position, rotation: still }, motion });
/** A spine of two bones that goes up from the same trunk and turns as the hips do. It comes first, as in the rig of a person. */
const SPINE: readonly IAutoMovieRigJoint[] = [
  joint("spine", "trunk", { x: 0, y: 0.1, z: 0 }, turns(FLEXION, ABDUCTION)), joint("chest", "spine", { x: 0, y: 0.2, z: 0 }, turns(FLEXION)),
];
const rigOf = (joints: readonly IAutoMovieRigJoint[]): IAutoMovieSkinRig => ({
  rig: { type: "rig", id: "limbs", links: ["trunk", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })), joints: [...joints] },
  root: { position: { x: 0, y: 0, z: 0 }, rotation: still },
});
const RIG: IAutoMovieSkinRig = rigOf([...SPINE, ...SIDES.flatMap(([side, sign]): IAutoMovieRigJoint[] => {
  const half = { x: 0, y: -LONG / 2, z: sign * SLOPE * LONG / 2 };
  return [
    joint(`${side}Upper`, "trunk", { x: 0, y: 0, z: sign * ASIDE }, turns(FLEXION, ABDUCTION)),
    // A helper at the hip itself that only takes a share of the twist.
    joint(`${side}Twist`, `${side}Upper`, { x: 0, y: 0, z: 0 }, turns(TWIST)),
    joint(`${side}Lower`, `${side}Upper`, half, turns(FLEXION)), joint(`${side}Foot`, `${side}Lower`, half, turns(FLEXION)),
  ];
})]);

/** The skin of the left thigh, 80 mm round its bone, which follows the trunk by less and less on its way down. */
function thigh(): IAutoMovieMesh {
  const [positions, normals, indices, weights]: number[][] = [[], [], [], []];
  for (let i: number = 0; i <= ALONG; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const [angle, down]: [number, number] = [2 * Math.PI * j / AROUND, 0.02 + 0.38 * i / ALONG];
      const x: number = AutoMovieGeometryMath.cos(angle);
      const z: number = AutoMovieGeometryMath.sin(angle);
      positions!.push(0.08 * x, -down, ASIDE + SLOPE * down + 0.08 * z);
      normals!.push(x, 0, z);
      const share: number = Math.min(1, 0.2 + 2 * down);
      weights!.push(1 - share, share);
      const [a, b]: [number, number] = [AROUND * i + j, AROUND * i + (j + 1) % AROUND];
      if (i < ALONG) indices!.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  return {
    positions: positions!, normals: normals!, uvs: null, indices: indices!,
    skin: { joints: ["trunk", "leftUpper"], method: "dual-quaternion", influences: 2, boneIndices: Array.from({ length: weights!.length }, (_, k) => k % 2), weights: weights! },
  };
}

/** The skin at some angles, millimetres aside on the line that faces the other leg, on the one that faces away and on one 30 degrees beside the first. */
function asideAt(angles: Readonly<Record<string, number>>, targets: readonly IAutoMovieMeshMorphTarget[]): readonly (readonly number[])[] {
  const mesh: IAutoMovieMesh = thigh();
  const { rest, place, poser } = prepareHumanSkinPoser(RIG);
  const { posed, bones } = place(Object.entries(angles).map(([axis, value]) => ({ coordinate: { of: "leftUpper", axis }, value })));
  const values: number[] = targets.map(({ weight }) => weight!.factors.reduce((all, { coordinate, curve: { points } }) => {
    const value: number = poser.valueOf(coordinate)!(posed);
    const k: number = points.findIndex(({ source }) => source >= value);
    if (k <= 0) return all * (k === 0 ? points[0]!.output : points.at(-1)!.output);
    const [a, b] = [points[k - 1]!, points[k]!];
    return all * (a.output + (b.output - a.output) * (value - a.source) / (b.source - a.source));
  }, 1));
  const skinned: ArrayLike<number> = AutoMovieGeometrySkinning.prepareSkinMesh({ ...mesh, targets: [...targets] }, rest)(bones, values);
  return [3 * AROUND / 4, AROUND / 4, 5 * AROUND / 6].map((j) => Array.from({ length: ALONG + 1 }, (_, i) => 1000 * skinned[3 * (AROUND * i + j) + 2]!));
}

/** The turn about the hip that brings the ankle under it. */
const CLOSED: number = [LEAN, -LEAN].reduce((a, b) => (asideAt({ abduction: a }, [])[0]!.at(-1)! < asideAt({ abduction: b }, [])[0]!.at(-1)! ? a : b));

test("the skin that faces the other leg closes as the leg does and the outer side stays", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareClosingTargets(thigh(), RIG, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [1, 2, 3].map((i) => `leftUpper_closing${i}`));
  const [[bare, outer], [closed, side]] = [[], targets].map((all) => asideAt({ abduction: CLOSED }, all)) as [number[][], number[][]];
  // The leg alone carries this line to 10 beside the middle at every height, for it leaves the bone by 80 everywhere.
  const [open, left]: number[] = [bare!, closed!].map((line) => Math.max(...line.map((aside) => Math.abs(aside - 10))));
  assert.ok(open! > 3 && left! < 0.5, `${bare!.map((one) => one.toFixed(1)).join(" ")} and ${closed!.map((one) => one.toFixed(1)).join(" ")}`);
  side!.forEach((aside, i) => assert.ok(Math.abs(aside - outer![i]!) < 1e-6));
});

test("the corner beside the inner side closes as far as that side", (): void => {
  const beside: readonly number[] = asideAt({ abduction: CLOSED }, prepareClosingTargets(thigh(), RIG, 1e-4))[2]!;
  // The leg alone carries this line to 90 less 80 by the cosine of 30 degrees.
  const left: number = Math.max(...beside.map((aside) => Math.abs(aside - (90 - 80 * Math.sqrt(3) / 2))));
  assert.ok(left < 0.5, beside.map((one) => one.toFixed(1)).join(" "));
});

test("a row of limbs and two that go apart have none", (): void => {
  const limb = (name: string, aside: number, slope: number): IAutoMovieRigJoint[] => {
    const half = { x: 0, y: -LONG / 2, z: slope * LONG / 2 };
    return [joint(`${name}Upper`, "trunk", { x: 0, y: 0, z: aside }, turns(FLEXION, ABDUCTION)), joint(`${name}Lower`, `${name}Upper`, half, turns(FLEXION))];
  };
  const row = [...limb("left", ASIDE, SLOPE), ...limb("middle", 0, 0), ...limb("right", -ASIDE, -SLOPE)];
  const apart = [...limb("left", ASIDE, 1), ...limb("right", -ASIDE, -1)];
  for (const joints of [row, apart]) assert.deepEqual(prepareClosingTargets(thigh(), rigOf(joints), 1e-4), []);
});

test("no skin is brought over the middle", (): void => {
  const [closed] = asideAt({ abduction: 2 * CLOSED }, prepareClosingTargets(thigh(), RIG, 1e-4));
  const [bare] = asideAt({ abduction: 2 * CLOSED }, []);
  closed!.forEach((aside, i) => assert.ok(aside > Math.min(-0.1, bare![i]! - 0.1), `${aside} for ${bare![i]}`));
});

test("a thigh that is bent forward keeps its skin", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareClosingTargets(thigh(), RIG, 1e-4);
  const [bent, bare]: (readonly number[])[] = [targets, []].map((all) => asideAt({ flexion: 60, abduction: CLOSED }, all)[0]!);
  bent!.forEach((aside, i) => assert.ok(Math.abs(aside - bare![i]!) < 1e-9));
});

test("chooses the closing sign from the rest axis without a throwaway rig pose", (): void => {
  const mesh: IAutoMovieMesh = thigh();
  const prepared = prepareBodyTargetPoser(mesh, RIG);
  let poseCalls: number = 0;
  const targets = prepareClosingTargets(mesh, RIG, 1e-4, undefined, {
    ...prepared,
    place(values) {
      ++poseCalls;
      return prepared.place(values);
    },
  });
  assert.equal(targets.length, 3);
  // Three sample turns (0.5, 1, 2) only; probing both +lean and -lean took 4 poses.
  assert.equal(poseCalls, 3);
});

test("mirrors symmetric left and right closing targets in half the poses", (): void => {
  checkMirror("symmetric");
});

test("poses the right abduction independently when its axis tilts", (): void => {
  checkMirror("tilt");
});

test("poses the side with an extra shared vertex independently", (): void => {
  checkMirror("support");
});

test("poses a changed inner normal independently", (): void => {
  checkMirror("normal");
});

test("poses a turn before a cancelling twist independently", (): void => {
  checkMirror("twist");
});

function checkMirror(change: "symmetric" | "tilt" | "support" | "normal" | "twist"): void {
  const left: IAutoMovieMesh = thigh();
  const offset: number = left.positions.length / 3;
  const positions: number[] = [...left.positions];
  const normals: number[] = [...left.normals!];
  const indices: number[] = [...left.indices!];
  const boneIndices: number[] = [...left.skin!.boneIndices];
  const weights: number[] = [...left.skin!.weights];
  for (let v: number = 0; v < offset; ++v) {
    positions.push(left.positions[3 * v]!, left.positions[3 * v + 1]!, -left.positions[3 * v + 2]!);
    normals.push(left.normals![3 * v]!, left.normals![3 * v + 1]!, -left.normals![3 * v + 2]!);
    boneIndices.push(0, 2);
    weights.push(left.skin!.weights[2 * v]!, left.skin!.weights[2 * v + 1]!);
  }
  for (let i: number = 0; i < left.indices!.length; i += 3)
    indices.push(offset + left.indices![i]!, offset + left.indices![i + 2]!, offset + left.indices![i + 1]!);
  if (change === "support") {
    // The opposite row follows one bone alone, outside the shared support.
    const v: number = offset + ALONG * AROUND + 3 * AROUND / 4;
    assert.equal(weights[2 * v], 0);
    weights[2 * v] = weights[2 * v + 1] = 0.5;
  }
  if (change === "normal") {
    const v: number = offset + 10 * AROUND + 3 * AROUND / 4;
    normals.splice(3 * v, 3, 0.96, 0, 0.28);
  }
  const bothMesh: IAutoMovieMesh = {
    positions, normals, uvs: null, indices,
    skin: {
      joints: ["trunk", "leftUpper", "rightUpper"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices,
      weights,
    },
  };
  // Keep the direction of the turn and change only its world axis.
  const tested: IAutoMovieSkinRig = change === "tilt" ? {
    ...RIG,
    rig: {
      ...RIG.rig,
      joints: RIG.rig.joints!.map((joint) =>
        joint.id !== "rightUpper" || joint.motion.type !== "axes" ? joint : {
          ...joint,
          motion: {
            ...joint.motion,
            axes: joint.motion.axes.map((axis) =>
              axis.id === "abduction" ? { ...axis, direction: { x: 0.6, y: 0, z: 0.8 } } : axis,
            ),
          },
        },
      ),
    },
  } : change === "twist" ? {
    ...RIG,
    rig: {
      ...RIG.rig,
      joints: RIG.rig.joints!.map((joint) =>
        joint.id !== "rightUpper" || joint.motion.type !== "axes" ? joint : {
          ...joint,
          // The final child rotation stays still, but abduction acts before the twist.
          frame: { ...joint.frame, rotation: { x: 0, y: Math.sqrt(0.2), z: 0, w: Math.sqrt(0.8) } },
          motion: {
            ...joint.motion,
            axes: [...joint.motion.axes, {
              id: "twist", motion: "turn" as const, direction: TWIST[1],
              rest: -AutoMovieGeometryMath.acos(0.6) * 180 / Math.PI, range: { least: -90, most: 90 },
            }],
          },
        },
      ),
    },
  } : RIG;
  const partners: Int32Array = pairHumanSides(positions, indices);
  const runCounted = (p?: Int32Array) => {
    const prepared = prepareBodyTargetPoser(bothMesh, tested);
    let poses: number = 0;
    const targets = prepareClosingTargets(bothMesh, tested, 1e-4, undefined, {
      ...prepared,
      place(values) {
        ++poses;
        return prepared.place(values);
      },
    }, p);
    return { poses, targets };
  };
  const unmirrored = runCounted(undefined);
  const mirrored = runCounted(partners);
  assert.equal(unmirrored.poses, 6);
  assert.equal(mirrored.poses, change === "symmetric" ? 3 : 6);
  assertMirroredTargets(mirrored.targets, unmirrored.targets);
}

/** A held flexion coordinate. Its factor distinguishes uneven partners. */
function tie(of: string, factor: number): IAutoMovieRigCoupling {
  return {
    type: "sum", id: of + "Limit",
    terms: [{ coordinate: { of, axis: "flexion" }, factor }],
    range: { least: -90, most: 90 },
  };
}

test("a quoted joint with a one-sided limit needs its own solve", (): void => {
  const left = 'left"upper';
  const right = 'right"upper';
  assert.equal(prepareMirroredCouplings([tie(left, 1)])(left, right), false);
  assert.ok(prepareMirroredCouplings([tie(right, 1), tie(left, 1)])(right, left));
  assert.equal(prepareMirroredCouplings([tie(left, 1), tie(right, 2)])(left, right), false);
});

for (const count of [32, 64]) {
  test(`the limits for ${count} paired joints are read independently of the number of mirror queries`, (): void => {
    const source = Array.from({ length: count }, (_, i) =>
      [tie("left" + i, 1), tie("right" + i, i ? 1 : 2)]).flat();
    let reads = 0;
    const paired = prepareMirroredCouplings(new Proxy(source, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    }));
    for (let i = 0; i < count; ++i) {
      assert.equal(paired("left" + i, "right" + i), i !== 0);
      assert.equal(paired("right" + i, "left" + i), i !== 0);
    }
    assert.ok(reads <= source.length, `${reads} coupling reads`);
  });

  test(`the search for bending children visits ${count} twist helpers once`, (): void => {
    let reads = 0;
    const helpers = Array.from({ length: count }, (_, i) => ({
      ...joint(i ? "link" + i : "leftUpper", "trunk", { x: 0, y: 0, z: 0 }, turns(TWIST)),
      get parent(): string {
        ++reads;
        return "trunk";
      },
    }));
    assert.deepEqual(prepareClosingTargets(thigh(), rigOf(helpers), 1e-4), []);
    assert.ok(reads <= count, `${reads} parent reads`);
  });
}
