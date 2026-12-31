import { AutoMovieGeometryMeshInspectionOperations, AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanLipSheets } from "../test/skin-rig/createHumanLipSheets";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { IHumanMouthTargetInput } from "./IHumanMouthTargetInput";
import { pairHumanSides } from "./pairHumanSides";
import { prepareHumanJawPose } from "./prepareHumanJawPose";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";
import { prepareHumanMouthTargets } from "./prepareHumanMouthTargets";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { smoothSkinNormals } from "./smoothSkinNormals";

const SHEETS: ReturnType<typeof createHumanLipSheets> = createHumanLipSheets();
const SEAL: IHumanLipSeal = prepareHumanLipSeal({
  ...SHEETS, lining: new Uint8Array(SHEETS.count),
  upper: { red: 0, reach: 0.015 }, lower: { red: 0, reach: 0.015 },
})!;

/** An expression that lifts a lip in the middle by a height, metres. */
function lift(name: string, side: 1 | -1, height: number): IAutoMovieMeshMorphTarget {
  const indices: number[] = [];
  const positions: number[] = [];
  for (let column: number = 1; column < SHEETS.columns - 1; ++column) {
    const v: number = SHEETS.at(side, 0, column);
    indices.push(v);
    const lateral: number = SHEETS.positions[3 * v + 2]! / 0.025;
    positions.push(0, height * (1 - lateral * lateral), 0);
  }
  return { name, indices, positions, normals: positions.map((): number => 0) };
}

/** Store the shifts as they are. */
const shape: IHumanMouthTargetInput["shape"] = (shift, moved) => ({
  indices: [...moved],
  positions: moved.flatMap((v: number): number[] => [shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!]),
  normals: new Array<number>(3 * moved.length).fill(0),
});

/** The skin under targets, each at a weight. */
function mix(...targets: readonly (readonly [IAutoMovieMeshMorphTarget | undefined, number])[]): number[] {
  const skin: number[] = [...SHEETS.positions];
  for (const [target, weight] of targets)
    target!.indices!.forEach((v: number, row: number): void => {
      for (let axis: number = 0; axis < 3; ++axis) skin[3 * v + axis]! += weight * target!.positions[3 * row + axis]!;
    });
  return skin;
}

/** Greatest distance left between the edges, metres. */
function open(skin: readonly number[]): number {
  let widest: number = 0;
  for (let column: number = 0; column < SHEETS.columns; ++column)
    widest = Math.max(widest, Math.abs(
      skin[3 * SHEETS.at(1, 0, column) + 1]! - skin[3 * SHEETS.at(-1, 0, column) + 1]!,
    ));
  return widest;
}

describe("prepareHumanMouthTargets", (): void => {
  const run = (
    face: readonly IAutoMovieMeshMorphTarget[],
    jaw?: IHumanMouthTargetInput["jaw"],
  ): Map<string, IAutoMovieMeshMorphTarget> => new Map(
    prepareHumanMouthTargets({
      accuracy: HUMAN_SKIN_ACCURACY, seal: SEAL, positions: SHEETS.positions, face, shape, ...(jaw ? { jaw } : {}),
    })
      .map((target: IAutoMovieMeshMorphTarget): [string, IAutoMovieMeshMorphTarget] => [target.name, target]),
  );

  test.each([8, 16])("checks prepareHumanMouthTargets against an independent control with %i non-oral rows", (n) => {
    const work = { remote: 0, shape: 0, separation: 0 };
    const rest = [...SHEETS.positions];
    const partners = Array.from(pairHumanSides(SHEETS.positions, []));
    const indices = Array.from({ length: n }, (_, i) => SHEETS.count + i);
    for (const i of indices) {
      rest.push(0, i / 1000, 0);
      partners.push(i);
    }
    function count(array: number[], key: "remote" | "shape", from: number) {
      return new Proxy(array, {
        get(target, property, receiver) {
          if (typeof property === "string" && /^\d+$/u.test(property) && Number(property) >= from) ++work[key];
          return Reflect.get(target, property, receiver);
        },
      });
    }
    const brow = {
      name: "browInnerUp", indices, positions: count(indices.flatMap(() => [0, 0.001, 0]), "shape", 0),
      normals: new Array<number>(3 * n).fill(0),
    };
    const expected = run([]).get("mouthClose")!;
    const read = () => prepareHumanMouthTargets({
      accuracy: HUMAN_SKIN_ACCURACY, shape, partners: Int32Array.from(partners),
      positions: count(rest, "remote", SHEETS.positions.length), face: [brow],
      seal: {
        ...SEAL,
        separation: (posed) => {
          ++work.separation;
          return SEAL.separation(posed);
        },
      },
    });
    for (const withEdit of [false, true]) {
      if (withEdit) {
        const oral = run([lift("mouthRollLower", -1, -0.002)]);
        assert.ok(oral.has("mouthRollLower_mouthClose"));
      }
      const targets = read();
      assert.equal(targets[0], brow);
      assert.deepEqual(targets.slice(1), [expected]);
      assert.ok(SEAL.separation(mix([targets[1], 1])) < HUMAN_SKIN_ACCURACY);
    }
    assert.deepEqual(work, { remote: 0, shape: 0, separation: 0 });
  });

  test.each([1, 2])("a closed midpoint does not hide a lip opening in %i off-centre spans", (count) => {
    // Each span starts and ends closed and has no opening at its centre.
    // One has a linear tent on the left and the next one on the right.
    const fall = lift("fall", -1, -0.0001);
    const height = (angle: number): number =>
      Math.max(0, 1 - Math.abs(angle - 2) / 2, count === 2 ? 1 - Math.abs(angle - 14) / 2 : 0);
    const probes: number[] = [];
    const targets = run([], {
      full: 24, limit: 24, corrective: { name: "jaw_open_corrective", positions: [], indices: [], normals: [] },
      pose: (angle, active, subset) => {
        if (subset?.length === SEAL.edges.length) probes.push(angle);
        return {
          skin: Float64Array.from(mix(...active, [fall, height(angle)])),
          turnBack: (_, shift, out) => {
            for (let i = 0; i < 3; ++i) out[i] = shift[i]!;
          },
        };
      },
    });
    const steps = [...targets.values()].map((target) => {
      const curve = target.weight?.factors.find(({ coordinate }) => coordinate.of === "jaw")?.curve;
      return { target, at: curve ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve) : () => 1 };
    });
    let worst = 0;
    for (let a = 0; a <= 24; a += 0.25) {
      const posed = mix([fall, height(a)], ...steps.map(({ target, at }) => [target, at(a)] as const));
      worst = Math.max(worst, SEAL.separation(posed));
    }
    assert.ok(worst < 0.000015, JSON.stringify({ worst, probes }));
    assert.equal(new Set(probes).size, probes.length);
  });

  test("a peak between all jaw probes stays in an explicitly unresolved interval", () => {
    const fall = lift("fall", -1, -0.0001);
    const height = (angle: number): number => Math.max(0, 1 - Math.abs(angle - 1));
    let uncovered = false;
    prepareHumanMouthTargets({
      accuracy: HUMAN_SKIN_ACCURACY, positions: SHEETS.positions, face: [], shape, seal: SEAL,
      onUnresolvedClosure: (angles, tolerance) => {
        assert.ok(SEAL.separation(mix([fall, height(1)])) > tolerance);
        uncovered = angles.some((angle, i) => angle < 1 && angles[i + 1]! > 1);
      },
      jaw: {
        full: 24, limit: 24, corrective: { name: "jaw_open_corrective", positions: [], indices: [], normals: [] },
        pose: (angle, active) => ({
          skin: Float64Array.from(mix(...active, [fall, height(angle)])),
          turnBack: (_, shift, out) => {
            for (let i = 0; i < 3; ++i) out[i] = shift[i]!;
          },
        }),
      },
    });
    assert.ok(uncovered);
  });

  test.each([false, true])("a final jaw correction reports only a remaining excess, limited travel %s", (limited) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const prepare: (input: IHumanMouthTargetInput, notes: IAutoMovieConstructionDiagnostic[]) =>
      readonly IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets;
    const fall = lift("fall", -1, -0.0001);
    // Three broad tents can be closed in full. Only the final tent
    // exceeds a seam restricted to 0.04 mm travel on either lip.
    const height = (a: number): number => a >= 8 ? 0 : [8, 4, 2, 1].reduce((sum, span) =>
      sum + (span === 1 ? 1 : 0.25) * (1 - Math.abs(2 * (a % span) / span - 1)), 0);
    const targets = prepare({
      accuracy: HUMAN_SKIN_ACCURACY, positions: SHEETS.positions, face: [], shape,
      seal: {
        ...SEAL,
        close(posed, out) {
          SEAL.close(posed, out);
          if (limited && SEAL.separation(posed) < 0.0002)
            for (let i = 0; i < out.length; ++i)
              out[i] = Math.max(-0.00004, Math.min(0.00004, out[i]!));
        },
      },
      jaw: {
        full: 24, limit: 24, corrective: { name: "jaw_open_corrective", positions: [], indices: [], normals: [] },
        pose: (a, active) => ({
          skin: Float64Array.from(mix(...active, [fall, height(a)])),
          turnBack: (_, shift, out) => {
            for (let i = 0; i < 3; ++i) out[i] = shift[i]!;
          },
        }),
      },
    }, notes);
    const posed = mix([fall, height(0.5)], ...targets.map((target) => {
      const curve = target.weight?.factors.find(({ coordinate }) => coordinate.of === "jaw")?.curve;
      return [target, curve ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve)(0.5) : 1] as const;
    }));
    assert.equal(open(posed) > 0.000015, limited);
    assert.deepEqual(notes.map(({ node }) => node), limited ? ["jaw"] : []);
    if (limited) assert.match(notes[0]!.detail, /0\.5 degrees/);
  });

  test.each([1, 2])("only poses refinable jaw intervals in %i curved spans", (count) => {
    // On each active span the fall is the sum of four nested linear tents.
    // Each midpoint contributes another 0.1 mm. The fifth level is linear.
    const fall = lift("fall", -1, -0.0001);
    const height = (a: number): number => {
      if (a >= 8 * count) return 0;
      let sum = 0;
      for (const span of [8, 4, 2, 1]) sum += 1 - Math.abs(2 * (a % span) / span - 1);
      return sum;
    };
    const leaves: number[] = [];
    const targets = run([], {
      full: 24, limit: 24, corrective: { name: "jaw_open_corrective", positions: [], indices: [], normals: [] },
      pose: (a, active) => {
        if (!Number.isInteger(2 * a)) leaves.push(a);
        return {
          skin: Float64Array.from(mix(...active, [fall, height(a)])),
          turnBack: (_, shift, out) => {
            for (let i = 0; i < 3; ++i) out[i] = shift[i]!;
          },
        };
      },
    });
    const steps = [...targets.values()].map((target) => {
      const curve = target.weight?.factors.find(({ coordinate }) => coordinate.of === "jaw")?.curve;
      return { target, at: curve ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve) : () => 1 };
    });
    for (let a = 0; a <= 24; a += 0.25) {
      const posed = mix([fall, height(a)], ...steps.map(({ target, at }) => [target, at(a)] as const));
      assert.ok(SEAL.separation(posed) < 0.000015, String(a));
    }
    assert.ok(steps.length > 1);
    assert.deepEqual(leaves, []);
  });

  test("parts an expression that crosses the lips by itself", (): void => {
    const targets: ReturnType<typeof run> = run([lift("press", -1, 0.004)]);
    assert.deepEqual([...targets.keys()].slice(0, 2), ["press", "mouthClose"]);
    assert.ok(SEAL.crossing(mix([lift("press", -1, 0.004), 1])) > 0.001);
    assert.ok(SEAL.crossing(mix([targets.get("press"), 1])) < 1e-9);
  });

  test("corrects a crossing pair by the product of its two weights", (): void => {
    const raise: IAutoMovieMeshMorphTarget = lift("raise", -1, 0.0015);
    const drop: IAutoMovieMeshMorphTarget = lift("drop", 1, -0.0015);
    const brow: IAutoMovieMeshMorphTarget = {
      name: "brow", indices: [SHEETS.at(1, 12, 10)], positions: [0, 0.01, 0], normals: [0, 0, 0],
    };
    const targets: ReturnType<typeof run> = run([raise, brow, drop]);
    assert.deepEqual([...targets.keys()].slice(0, 5), ["raise", "brow", "drop", "mouthClose", "raise_drop"]);
    // Expressions that stay clear of the lips' edges, or on their own side, pass untouched.
    for (const target of [raise, brow, drop]) assert.equal(targets.get(target.name), target);
    const corrective: IAutoMovieMeshMorphTarget = targets.get("raise_drop")!;
    assert.deepEqual(
      corrective.weight!.factors.map(({ coordinate }) => coordinate.of),
      ["raise", "drop"],
    );
    assert.ok(Math.abs(SEAL.crossing(mix([raise, 1], [drop, 1])) - 0.001) < 1e-9);
    assert.ok(SEAL.crossing(mix([raise, 1], [drop, 1], [corrective, 1])) < 1e-9);
  });

  test("indexes each stored shade once without mapping rows into temporary pairs", (): void => {
    const face: IAutoMovieMeshMorphTarget[] = [
      lift("raise", -1, 0.0015), lift("drop", 1, -0.0015), lift("wide", -1, -0.003),
    ];
    for (const target of face) target.normals = Array.from(target.positions, (x) => x + 1);
    let maps: number = 0;
    let storedRows: number = 0;
    let reads: number = 0;
    const input: IHumanMouthTargetInput = {
      accuracy: HUMAN_SKIN_ACCURACY, seal: SEAL, positions: SHEETS.positions, face, shape,
    };
    const expected: IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets(input);
    const actual: IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets({
      ...input,
      shape: (shift, moved, pose) => {
        const stored = shape(shift, moved, pose);
        if (!pose) return stored;
        storedRows += stored.indices.length;
        return {
          ...stored,
          indices: new Proxy(stored.indices, {
            get(target, key, receiver) {
              if (key === "map") ++maps;
              if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
              return Reflect.get(target, key, receiver);
            },
          }),
        };
      },
    });
    assert.ok(storedRows > 0);
    assert.equal(reads, storedRows);
    assert.equal(maps, 0);
    assert.deepEqual(actual, expected);
  });

  test("reflects what the other side's expressions gave", (): void => {
    /** The half of an expression that leans to one side. */
    const half = (name: string, lip: 1 | -1, height: number, side: "Left" | "Right"): IAutoMovieMeshMorphTarget => {
      const whole: IAutoMovieMeshMorphTarget = lift(`${name}${side}`, lip, height);
      return {
        ...whole,
        positions: Array.from(whole.positions, (shift: number, i: number): number => {
          const lateral: number = SHEETS.positions[3 * whole.indices![Math.floor(i / 3)]! + 2]! / 0.025;
          return shift * (1 + (side === "Right" ? lateral : -lateral)) / 2;
        }),
      };
    };
    const face: IAutoMovieMeshMorphTarget[] = [
      ...(["Right", "Left"] as const).flatMap((side) => [half("press", -1, 0.006, side), half("raise", -1, 0.003, side)]),
      ...(["Right", "Left"] as const).map((side) => half("drop", 1, -0.003, side)),
      lift("sink", 1, -0.0015),
    ];
    // The way over the skin follows its edges, so the right half is cut as the reflection of the left one.
    const partners: Int32Array = pairHumanSides(SHEETS.positions, []);
    const indices: number[] = [];
    for (let t: number = 0; t < SHEETS.indices.length; t += 3) {
      const [a, b, c]: number[] = SHEETS.indices.slice(t, t + 3);
      if ([a!, b!, c!].every((v: number): boolean => SHEETS.positions[3 * v + 2]! < 1e-9))
        indices.push(a!, b!, c!, partners[a!]!, partners[c!]!, partners[b!]!);
    }
    assert.deepEqual([...pairHumanSides(SHEETS.positions, indices)], [...partners]);
    const seal: IHumanLipSeal = prepareHumanLipSeal({
      ...SHEETS, indices, lining: new Uint8Array(SHEETS.count),
      upper: { red: 0, reach: 0.015 }, lower: { red: 0, reach: 0.015 },
    })!;
    const solve = (
      across?: Int32Array,
      expressions: readonly IAutoMovieMeshMorphTarget[] = face,
      gains?: Readonly<Record<string, number>>,
    ): { readonly targets: IAutoMovieMeshMorphTarget[]; readonly solved: number } => {
      let solved: number = 0;
      const targets: IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets({
        accuracy: HUMAN_SKIN_ACCURACY, seal, positions: SHEETS.positions, face: expressions,
        ...(across === undefined ? {} : { partners: across }),
        ...(gains && { gains }),
        shape: (...given) => {
          ++solved;
          return shape(...given);
        },
      });
      return { targets, solved };
    };
    const alone: ReturnType<typeof solve> = solve();
    const paired: ReturnType<typeof solve> = solve(partners);
    assert.ok(paired.solved < 0.75 * alone.solved, `${paired.solved} of ${alone.solved}`);
    assert.deepEqual(paired.targets.map(({ name, weight }) => [name, weight]), alone.targets.map(({ name, weight }) => [name, weight]));
    paired.targets.forEach(({ name, indices, positions }: IAutoMovieMeshMorphTarget, n: number): void => {
      assert.deepEqual(indices, alone.targets[n]!.indices, name);
      positions.forEach((shift: number, i: number): void =>
        assert.ok(Math.abs(shift - alone.targets[n]!.positions[i]!) < 1e-12, name));
    });

    // Sides that move differently are both solved.
    const uneven: IAutoMovieMeshMorphTarget[] = face.map((target) => target.name.endsWith("Left")
      ? { ...target, positions: Array.from(target.positions, (shift: number): number => 0.99 * shift) } : target);
    assert.equal(solve(partners, uneven).solved, solve(undefined, uneven).solved);

    // Even a difference below the dropped shift is deliberate when one side
    // has its own gain. No solved expression may replace that side.
    const gains = { pressLeft: 0.99999, raiseLeft: 0.99999, dropLeft: 0.99999 };
    const slight = face.map((target) => target.name.endsWith("Left")
      ? { ...target, positions: Array.from(target.positions, (v) => v * gains.pressLeft) }
      : target);
    const independent = solve(undefined, slight, gains);
    const shared = solve(partners, slight, gains);
    assert.equal(shared.solved, independent.solved);
    assert.deepEqual(shared.targets, independent.targets);
  });

  test("leaves a pair alone whose crossing no one sees", (): void => {
    const targets: ReturnType<typeof run> = run([lift("raise", -1, 0.0012), lift("drop", 1, -0.0012)]);
    assert.ok(!targets.has("raise_drop"));
  });

  test("seals the lips at any jaw", (): void => {
    /** A jaw that lowers the middle of the lower lip by 1 mm a degree. */
    const fall = (flexion: number, skin: number[]): number[] =>
      skin.map((value: number, i: number): number => {
        if (i % 3 !== 1 || i < 3 * SHEETS.lower) return value;
        const lateral: number = SHEETS.positions[i + 1]! / 0.025;
        return value - 0.001 * flexion * (1 - lateral * lateral);
      });
    const corrective: IAutoMovieMeshMorphTarget = {
      name: "jaw_open_corrective", indices: [], positions: [], normals: [],
    };
    const targets: ReturnType<typeof run> = run(
      [],
      {
        corrective,
        full: 10,
        limit: 15,
        pose: (flexion, active) => ({
          skin: Float64Array.from(fall(flexion, mix(...active))),
          turnBack: (_, shift, out): void => { [out[0], out[1], out[2]] = shift as [number, number, number]; },
        }),
      },
    );
    assert.deepEqual([...targets.keys()], [
      "mouthClose", "mouthClose_jaw_1", "mouthClose_jaw_2", "mouthClose_jaw_3",
    ]);
    const close: IAutoMovieMeshMorphTarget = targets.get("mouthClose")!;
    assert.equal(close.weight, undefined);
    assert.ok(open(mix([close, 1])) < 1e-9);
    const keys: number[] = [5, 10, 15];
    keys.forEach((flexion: number, n: number): void => {
      const key: IAutoMovieMeshMorphTarget = targets.get(`mouthClose_jaw_${n + 1}`)!;
      assert.ok(open(fall(flexion, mix([close, 1], [key, 1]))) < 1e-9, `at ${flexion} degrees`);
      const [channel, turn] = key.weight!.factors;
      assert.deepEqual(channel!.coordinate, { of: "mouthClose" });
      assert.deepEqual(turn!.coordinate, { of: "jaw", axis: "flexion" });
      assert.deepEqual(
        turn!.curve.points.filter(({ output }): boolean => output === 1).map(({ source }): number => source),
        [flexion],
      );
    });
  });

  test("keeps lips sealed when mouthClose combines with an upper lip roll", (): void => {
    const indices: number[] = [];
    const positions: number[] = [];
    for (let column: number = 1; column < SHEETS.columns - 1; ++column) {
      const v: number = SHEETS.at(1, 0, column);
      const u: number = SHEETS.positions[3 * v + 2]! / 0.025;
      const w: number = 1 - u * u;
      indices.push(v);
      positions.push(-0.004 * w, -0.001 * w, 0);
    }
    const rollUpper: IAutoMovieMeshMorphTarget = {
      name: "mouthRollUpper",
      indices,
      positions,
      normals: positions.map((): number => 0),
    };
    const targets: ReturnType<typeof run> = run([rollUpper]);
    const close: IAutoMovieMeshMorphTarget = targets.get("mouthClose")!;
    const pair: IAutoMovieMeshMorphTarget | undefined = targets.get("mouthRollUpper_mouthClose");
    assert.ok(pair !== undefined, "expected mouthRollUpper_mouthClose combination corrective");
    // Combined at partial weight (like PP's 0.6), the lips stay sealed in 3D.
    const posed: number[] = mix([close, 1], [targets.get("mouthRollUpper"), 0.6], [pair, 0.6]);
    assert.ok(SEAL.separation(posed) < 1e-9, `PP-like mix left ${SEAL.separation(posed)} m`);
  });

  test("keeps PP closed with both rolls and a narrowing jaw", () => {
    // Hold the bones still. Give each material point a known linear
    // travel, so any remaining gap is in the combination of shapes.
    function turn(name: string, side: 1 | -1, x: number, y: number, z: number): IAutoMovieMeshMorphTarget {
      const target = lift(name, side, y);
      const positions = target.positions.map((value, i) => {
        const v = target.indices![Math.floor(i / 3)]!;
        const u = SHEETS.positions[3 * v + 2]! / 0.025;
        const w = 1 - u * u;
        return i % 3 === 0 ? x * w : i % 3 === 2 ? z * u * w : value;
      });
      return { ...target, positions };
    }
    const corrective = turn("jaw_open_corrective", -1, -0.007, -0.025, -0.004);
    const targets = run([
      turn("mouthRollUpper", 1, -0.004, -0.0005, -0.001),
      turn("mouthRollLower", -1, -0.002, 0.0005, 0.001),
    ], {
      corrective, full: 20, limit: 30,
      pose: (_, active) => ({
        skin: Float64Array.from(mix(...active)),
        turnBack: (_, shift, out) => {
          for (let i = 0; i < 3; ++i) out[i] = shift[i]!;
        },
      }),
    });
    const gaps = [0, 0.13, 0.5, 1, 1.5].map((drive) => {
      const weights: Record<string, number> = {
        mouthRollUpper: 0.6, mouthRollLower: 0.22, mouthClose: 1, jaw: 20 * drive,
      };
      const active = [...targets.values()].map((target) => {
        const weight = target.weight?.factors.reduce((w, { coordinate, curve }) =>
          w * AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve)(weights[coordinate.of]!), 1,
        ) ?? weights[target.name]!;
        return [target, weight] as const;
      });
      const skin = mix([corrective, drive], ...active);
      return 1000 * SEAL.separation(skin);
    });
    assert.ok(gaps.every((gap) => gap < 1e-9), JSON.stringify(gaps));
  });

  test.each([0, 4, 8])("groups repeated jaw flexions, probes only rim edges, skips storage on rejected probes, and matches full-mesh skinning bit-for-bit with %i remote triangles driven", (count): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const positions: number[] = [...SHEETS.positions];
    const indices: number[] = [...SHEETS.indices];
    // Append a remote triangle disconnected from the lips to prove probes and
    // stored correctives never skin remote vertices.
    const remoteBase: number = SHEETS.count;
    for (let i = 0; i < Math.max(1, count); ++i) {
      const x = 0.5 + 0.05 * i;
      const first = remoteBase + 3 * i;
      positions.push(x, 0.5, 0.5, x + 0.02, 0.5, 0.5, x, 0.52, 0.5);
      indices.push(first, first + 1, first + 2);
    }
    const totalVertices: number = positions.length / 3;
    const boneIndices: number[] = new Array<number>(4 * totalVertices).fill(0);
    const weights: number[] = new Array<number>(4 * totalVertices).fill(0);
    for (let v: number = 0; v < totalVertices; ++v) {
      if (v >= SHEETS.lower && v < SHEETS.count) boneIndices[4 * v] = 1;
      else if (v >= remoteBase) boneIndices[4 * v] = 1;
      weights[4 * v] = 1;
    }
    const normals: number[] = smoothSkinNormals(positions, indices);
    const mesh: IAutoMovieMesh = {
      positions,
      normals,
      indices,
      uvs: null,
      skin: { joints: ["head", "jaw"], method: "dual-quaternion", boneIndices, weights },
    };
    const baseRig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: ["head", "jaw"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{
          id: "jaw",
          parent: "head",
          child: "jaw",
          frame: { position: { x: 0, y: -0.04, z: 0 }, rotation: still },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: -1 }, range: null, rest: 0 }],
          },
        }],
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    });
    const seal: IHumanLipSeal = prepareHumanLipSeal({
      positions,
      indices,
      rimSides: Int8Array.from({ length: totalVertices }, (_, v) =>
        v < SHEETS.count ? SHEETS.rimSides[v]! : 0),
      lining: new Uint8Array(totalVertices),
      upper: { red: 0, reach: 0.015 },
      lower: { red: 0, reach: 0.015 },
    })!;
    const realShape = AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({
      positions,
      normals,
      indices,
    });
    const makeExpr = (name: string, side: 1 | -1, dx: number, dy: number): IAutoMovieMeshMorphTarget => {
      const shift: Float64Array = new Float64Array(positions.length);
      const moved: number[] = [];
      for (let column: number = 1; column < SHEETS.columns - 1; ++column) {
        const v: number = SHEETS.at(side, 0, column);
        const u: number = positions[3 * v + 2]! / 0.025;
        const w: number = 1 - u * u;
        shift[3 * v] = dx * w;
        shift[3 * v + 1] = dy * w;
        moved.push(v);
      }
      return { name, ...realShape(shift, moved) };
    };
    // `lowerDrop` moves the lower lip (jaw-bound) so jaw flexion opens the
    // sealed rim past tolerance; `upperSlight` moves only the upper lip so its
    // 3-factor probe stays sealed and stores 0 jaw-triple keys.
    const face: IAutoMovieMeshMorphTarget[] = [
      makeExpr("lowerDrop", -1, -0.005, -0.003),
      makeExpr("upperSlight", 1, 0, 0.00004),
    ];
    const work = { rim: 0, closure: 0, halo: 0 };
    let stage: keyof typeof work | undefined;
    const remote = Array.from({ length: 3 * count }, (_, i) => remoteBase + i);
    const corrective: IAutoMovieMeshMorphTarget = {
      name: "jaw_open_corrective",
      indices: new Proxy(remote, {
        get(target, key, receiver) {
          if (stage && typeof key === "string" && /^\d+$/u.test(key)) ++work[stage];
          return Reflect.get(target, key, receiver);
        },
      }),
      positions: remote.flatMap(() => [0.0001, 0, 0]),
      normals: new Array<number>(3 * remote.length).fill(0),
    };
    const turnVertices: number[] = AutoMovieGeometryMeshInspectionOperations.spreadMeshVertices(
      indices,
      [...face.flatMap((t) => Array.from(t.indices ?? [])), ...seal.vertices],
      2,
    );

    // Baseline: full-mesh skinning with no subset optimization.
    const fullPose = prepareHumanJawPose({ mesh, rig: baseRig, vertices: turnVertices });
    const expected: IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      seal,
      positions,
      face,
      shape: realShape,
      jaw: {
        corrective,
        full: 18,
        limit: 24,
        pose: (flexion, active) => {
          const r = fullPose(flexion, active);
          return { skin: r.skin, turnBack: r.turnBack };
        },
      },
    });

    // Optimized run with deterministic placement, probe, subset, and storage counters.
    let placeCalls: number = 0;
    const distinctFlexions: Set<number> = new Set();
    let probeCalls: number = 0;
    let storeCalls: number = 0;
    const countedRig: typeof baseRig = {
      ...baseRig,
      place: (values) => {
        ++placeCalls;
        return baseRig.place(values);
      },
    };
    const rawPose = prepareHumanJawPose({ mesh, rig: countedRig, vertices: turnVertices });
    const rimSet: ReadonlySet<number> = new Set(seal.edges);
    const closureSet: ReadonlySet<number> = new Set([...seal.edges, ...seal.vertices]);
    const fanRequested: Set<number> = new Set();
    const observe = (subset: Int32Array, pose: typeof rawPose): typeof rawPose =>
      (flexion, active) => {
        distinctFlexions.add(flexion);
        if (subset.length === rimSet.size) {
          ++probeCalls;
          for (const v of subset) assert.ok(rimSet.has(v));
        } else {
          for (const v of subset) assert.ok(closureSet.has(v));
        }
        stage = subset.length === rimSet.size ? "rim" : "closure";
        const result = pose(flexion, active, subset);
        stage = undefined;
        // Remote vertices are never touched in the scoped workspace buffer.
        assert.equal(result.skin[3 * remoteBase], 0);
        return {
          ...result,
          ensure: (moved) => {
            stage = "halo";
            result.ensure?.(moved);
            stage = undefined;
          },
        };
      };
    const counted: typeof rawPose = (flexion, active, subset) => {
      assert.ok(subset !== undefined);
      return observe(subset, rawPose)(flexion, active);
    };
    counted.prepare = (subset) => {
      assert.ok(rawPose.prepare);
      return observe(subset, rawPose.prepare(subset));
    };
    const actual: IAutoMovieMeshMorphTarget[] = prepareHumanMouthTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      seal,
      positions,
      face,
      shape: (shift, moved, pose) => {
        ++storeCalls;
        return realShape(
          shift,
          moved,
          pose === undefined
            ? undefined
            : {
                at: (v, out) => {
                  fanRequested.add(v);
                  pose.at(v, out);
                },
                back: pose.back,
              },
        );
      },
      jaw: {
        corrective,
        full: 18,
        limit: 24,
        pose: counted,
      },
    });

    // Exact placement count equals distinct flexions queried.
    assert.equal(placeCalls, distinctFlexions.size);
    // Probes ran (subdivision + pair probes) and upperSlight triggered 0 triple keys.
    assert.ok(probeCalls >= 3);
    assert.ok(actual.some((t) => t.name.startsWith("lowerDrop_mouthClose_jaw_")));
    assert.ok(actual.some((t) => t.name === "upperSlight_mouthClose"));
    assert.ok(!actual.some((t) => t.name.startsWith("upperSlight_mouthClose_jaw_")));
    assert.ok(!fanRequested.has(remoteBase));
    assert.ok(storeCalls > 0);
    // Verify exact target order, weights, and Object.is bit-identical arrays.
    assert.equal(actual.length, expected.length);
    for (let i: number = 0; i < expected.length; ++i) {
      const a: IAutoMovieMeshMorphTarget = actual[i]!;
      const e: IAutoMovieMeshMorphTarget = expected[i]!;
      assert.equal(a.name, e.name);
      assert.deepEqual(a.weight, e.weight);
      assert.deepEqual(a.indices, e.indices);
      assert.equal(a.positions.length, e.positions.length);
      for (let k: number = 0; k < e.positions.length; ++k)
        assert.equal(Object.is(a.positions[k], e.positions[k]), true, `${a.name} pos[${k}]`);
      assert.equal(a.normals!.length, e.normals!.length);
      for (let k: number = 0; k < e.normals!.length; ++k)
        assert.equal(Object.is(a.normals![k], e.normals![k]), true, `${a.name} norm[${k}]`);
    }

    // Three shapes close the lips over the whole turn of the jaw, and two more under an expression.
    const closing: IAutoMovieMeshMorphTarget[] = actual.filter((t) => t.name.startsWith("mouthClose"));
    const under: IAutoMovieMeshMorphTarget[] = actual.filter((t) => t.name.startsWith("lowerDrop"));
    assert.deepEqual(closing.map((t) => t.name), ["mouthClose", "mouthClose_jaw_1", "mouthClose_jaw_2", "mouthClose_jaw_3"]);
    assert.deepEqual(under.map((t) => t.name), [
      "lowerDrop", "lowerDrop_mouthClose", "lowerDrop_mouthClose_jaw_1", "lowerDrop_mouthClose_jaw_2",
    ]);
    const weigh = (target: IAutoMovieMeshMorphTarget, flexion: number): number => {
      const turn = target.weight?.factors.find(({ coordinate }) => coordinate.of === "jaw");
      return turn ? AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(turn.curve)(flexion) : 1;
    };
    for (let flexion: number = 0; flexion <= 24; flexion += 0.5)
      for (const targets of [closing, [...closing, ...under]]) {
        const { skin } = fullPose(flexion, targets.map((target) => [target, weigh(target, flexion)] as const));
        assert.ok(seal.separation(skin) < 1.5e-5, `${targets.length} shapes leave ${seal.separation(skin)} m at ${flexion} degrees`);
      }
    // Each fixed set may visit the unrelated sparse rows only once.
    // Dynamic normal fans have a separate, pose-dependent support.
    assert.ok(work.rim <= remote.length && work.closure <= remote.length, JSON.stringify(work));
  });
});
