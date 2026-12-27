import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFoldSheet } from "../test/skin-rig/createHumanFoldSheet";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { prepareHumanMixTargets } from "./prepareHumanMixTargets";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { weighHumanExpression } from "./weighHumanExpression";

type Sheet = ReturnType<typeof createHumanFoldSheet>;

const SHEET: Sheet = createHumanFoldSheet();
const COUNT: number = SHEET.positions.length / 3;

/** The correctives of a sheet on the head under some presses, each with its depth in millimetres. */
function correct(
  presses: Readonly<Record<string, readonly [side: 1 | -1, depth: number]>>,
  combined: readonly IAutoMovieMeshMorphTarget[] = [],
  work?: { indices: number; weights: number; placed: [number, number][] },
  channels = Object.keys(presses),
  reflection?: { partners?: Int32Array; held: Uint8Array },
): {
  targets: IAutoMovieMeshMorphTarget[];
  correctives: IAutoMovieMeshMorphTarget[];
  mesh: IAutoMovieMesh;
  rig: ReturnType<typeof prepareHumanSkinPoser>;
} {
  const targets: IAutoMovieMeshMorphTarget[] = Object.entries(presses).map(
    ([name, [side, depth]]): IAutoMovieMeshMorphTarget => ({ name, ...SHEET.press(side, depth) }),
  );
  targets.push(...combined);
  const weights: number[] = new Array<number>(4 * COUNT).fill(0);
  for (let v: number = 0; v < COUNT; ++v) weights[4 * v] = 1;
  const boneIndices = new Array<number>(4 * COUNT).fill(0);
  if (work) {
    for (const key of ["weights", "indices"] as const) {
      const array = key === "weights" ? weights : boneIndices;
      Object.defineProperty(array, Symbol.iterator, {
        value(): ArrayIterator<number> {
          ++work[key];
          return array.values();
        },
      });
    }
  }
  const rig = prepareHumanSkinPoser({
    rig: {
      type: "rig",
      id: "head",
      links: [{ id: "head", mass: null, solids: [] }],
      channels: channels.map((id) => ({
        id, unit: "share", range: { least: 0, most: 1 }, rest: 0,
      })),
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const positions = reflection
    ? SHEET.positions.map((x, i) => i % 3 === 2 ? x - 0.005 : x)
    : SHEET.positions;
  const mesh: IAutoMovieMesh = {
    positions, normals: SHEET.normals, indices: SHEET.indices, uvs: null, targets,
    skin: { joints: ["head"], method: "linear", boneIndices, weights },
  };
  const correctives: IAutoMovieMeshMorphTarget[] = prepareHumanMixTargets({
    accuracy: HUMAN_SKIN_ACCURACY,
    mesh,
    rig: {
      ...rig,
      place(values) {
        work?.placed.push([work.indices, work.weights]);
        return rig.place(values);
      },
    },
    channels: [],
    vertices: SHEET.indices,
    seen: new Uint8Array(COUNT).fill(1),
    held: reflection?.held ?? new Uint8Array(COUNT),
    ...(reflection?.partners && { partners: reflection.partners }),
    shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ ...SHEET, positions }),
  });
  return { targets, correctives, mesh, rig };
}

/** Width of the gap that the presses close, millimetres, in each row of the sheet. */
function gaps(...targets: readonly IAutoMovieMeshMorphTarget[]): number[] {
  const x: number[] = Array.from({ length: COUNT }, (_: unknown, v: number): number => SHEET.positions[3 * v]!);
  for (const { indices, positions } of targets)
    indices!.forEach((v: number, row: number): void => { x[v]! += positions[3 * row]!; });
  return Array.from({ length: COUNT / 31 }, (_: unknown, row: number): number => 1000 * (x[31 * row + 16]! - x[31 * row + 15]!));
}

/** The names that drive a corrective. */
function drivers({ weight }: IAutoMovieMeshMorphTarget): string[] {
  return weight!.factors.map(({ coordinate }): string => coordinate.of);
}

describe("prepareHumanMixTargets", (): void => {
  test("channel order is independent of the declared order of overlapping displacements", (): void => {
    const presses = { mouthPressLeft: [1, 0.6], mouthPressRight: [1, 0.3], mouthRollLower: [-1, 0.6] } as const;
    const reverse = Object.fromEntries(Object.entries(presses).reverse());
    const channels = Object.keys(presses);
    const measurements = [presses, reverse].map((series) =>
      [channels, channels.slice().reverse()].map((names) => {
        const work = { indices: 0, weights: 0, placed: [] as [number, number][] };
        const { targets, correctives, rig, mesh } = correct(series, [], work, names);
        const after = [work.indices, work.weights];
        const prior = correctives.filter((target) => drivers(target).length === 2);
        const all = [...targets, ...prior];
        const weigh = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(all, rig.poser);
        const place = AutoMovieGeometrySkinning.prepareSkinMeshInto({ ...mesh, targets: all }, rig.rest);
        const surfaces = [
          ["mouthPressLeft"], ["mouthPressRight"], ["mouthRollLower"],
          ["mouthPressLeft", "mouthRollLower"], ["mouthPressLeft", "mouthPressRight"], channels,
        ].map((members) => {
          const { bones, posed } = rig.place(members.map((of) => ({ coordinate: { of }, value: 1 })));
          const weights = weigh(posed);
          const expected = Float64Array.from(SHEET.positions);
          for (const [i, target] of all.entries()) {
            const active = target.weight ? drivers(target).every((id) => members.includes(id)) : members.includes(target.name);
            assert.equal(weights[i], active ? 1 : 0);
            if (!active) continue;
            target.indices!.forEach((v, j) => {
              for (let k = 0; k < 3; ++k) expected[3 * v + k]! += target.positions[3 * j + k]!;
            });
          }
          const actual = place(bones, new Float64Array(expected.length), weights);
          assert.deepEqual(actual, expected);
          return actual;
        });
        return { surfaces, correctives, after, last: work.placed.at(-1) };
      }));
    for (const pair of measurements) assert.deepEqual(pair[0], pair[1]);
    const forward = measurements[0]![0]!;
    const backward = measurements[1]![0]!;
    const differs = forward.surfaces.map((values, i) =>
      values.some((x, j) => !Object.is(x, backward.surfaces[i]![j])));
    assert.deepEqual(differs, [false, false, false, false, true, true]);
    assert.deepEqual(forward.correctives[0], backward.correctives[0]);
    assert.notDeepEqual(forward.correctives[1]!.positions, backward.correctives[1]!.positions);
    for (const row of measurements.flat()) assert.deepEqual(row.after, row.last);
  });

  for (const [name, presses, sizes] of [
    ["empty", {}, []],
    ["neither", { browDownLeft: [1, 0.5], noseSneerLeft: [-1, 0.4] }, []],
    ["halves", { browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }, [2]],
    ["whole", { mouthPressLeft: [1, 0.35], mouthPressRight: [1, 0.35], mouthRollLower: [-1, 0.5] }, [3]],
    ["both", { mouthPressLeft: [1, 0.6], mouthPressRight: [1, 0.3], mouthRollLower: [-1, 0.6] }, [2, 3]],
  ] as const)
    test(`a mixture prepares no unused influence rows after its last pose for ${name}`, (): void => {
      const work = { indices: 0, weights: 0, placed: [] as [number, number][] };
      const { targets, correctives } = correct(presses, [], work);
      const reversed = Object.keys(presses).reverse();
      assert.deepEqual(correctives, correct(presses, [], undefined, reversed).correctives);
      assert.deepEqual(correctives.map((entry) => drivers(entry).length), sizes);
      if (sizes.length) {
        assert.ok(Math.max(...gaps(...targets)) < 0);
        assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
      }
      const last = work.placed.at(-1) ?? [0, 0];
      if (Object.keys(presses).length) assert.ok(last[0]! > 0 && last[1]! > 0);
      assert.deepEqual([work.indices, work.weights], last);
    });

  test("opens what two expressions fold together, by the product of their weights", (): void => {
    const { targets, correctives } = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] });
    assert.deepEqual(correctives.map(drivers), [["browDownLeft", "noseSneerLeft"]]);
    assert.ok(Math.max(...gaps(...targets)) < -0.29);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
    // The sheet stays flat, so the corrective turns no normal.
    for (const value of correctives[0]!.normals!) assert.ok(Math.abs(value) < 1e-9);
  });

  test("leaves expressions alone that fold nothing together", (): void => {
    assert.deepEqual(correct({ browDownLeft: [1, 0.5], noseSneerLeft: [-1, 0.4] }).correctives, []);
  });

  test("opens a fold that only a combination shape of the two makes", (): void => {
    const presses: Parameters<typeof correct>[0] = { browDownLeft: [1, 0.2], noseSneerLeft: [-1, 0.2] };
    const combined: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft_noseSneerLeft", ...SHEET.press(1, 0.9),
      weight: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
    };
    assert.deepEqual(correct(presses).correctives, []);
    const { targets, correctives } = correct(presses, [combined]);
    assert.deepEqual(correctives.map(drivers), [["browDownLeft", "noseSneerLeft"]]);
    // The pair has a target of its own by now, and a name belongs to one target.
    assert.ok(targets.every(({ name }): boolean => name !== correctives[0]!.name));
    assert.ok(Math.max(...gaps(...targets)) < -0.29);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
  });

  test.each(["Left", "Right"])("a %s-only combination cannot borrow the opposite opening", (side) => {
    const presses = {
      browDownLeft: [1, 0.2], browDownRight: [1, 0.2],
      noseSneerLeft: [-1, 0.2], noseSneerRight: [-1, 0.2],
    } as const;
    const names = [`browDown${side}`, `noseSneer${side}`];
    const push = {
      name: names.join("_"), ...SHEET.press(1, 0.9),
      weight: { factors: names.map(weighHumanExpression) },
    };
    const partners = Int32Array.from({ length: COUNT }, (_, v) => 31 * (10 - Math.floor(v / 31)) + v % 31);
    const held = new Uint8Array(COUNT);
    const solve = (pair: boolean) => correct(presses, [push], undefined, Object.keys(presses), {
      held, ...(pair && { partners }),
    });
    const { targets, correctives } = solve(true);
    const paired = correctives.filter((t) => drivers(t).length === 2);
    assert.deepEqual(paired.map(drivers), [names]);
    const active = targets.filter(({ name }) => names.includes(name) || name === push.name);
    assert.ok(gaps(...active).every((gap) => gap < -0.29));
    assert.ok(gaps(...active, ...paired).every((gap) => gap > 0));
    assert.deepEqual(correctives, solve(false).correctives);
    held[15] = 1;
    assert.deepEqual(solve(true).correctives, solve(false).correctives);
  });

  test("takes both halves of an expression as one where only the two together fold", (): void => {
    const { targets, correctives } = correct({
      mouthPressLeft: [1, 0.35], mouthPressRight: [1, 0.35], mouthRollLower: [-1, 0.5],
    });
    assert.deepEqual(correctives.map(drivers), [["mouthPressLeft", "mouthPressRight", "mouthRollLower"]]);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
  });

  test("reflects the mixture that the other side's expressions made", (): void => {
    // The sheet with the median plane along its middle row, and presses that lean to one side of it.
    const positions: number[] = SHEET.positions.map((value: number, i: number): number => i % 3 === 2 ? value - 0.005 : value);
    const partners: Int32Array = Int32Array.from({ length: COUNT }, (_: unknown, v: number): number =>
      31 * (10 - Math.floor(v / 31)) + v % 31);
    const lean = (name: string, side: 1 | -1, depth: number): IAutoMovieMeshMorphTarget[] =>
      ([["Right", 40], ["Left", -40]] as const).map(([end, slope]): IAutoMovieMeshMorphTarget => {
        const press: ReturnType<Sheet["press"]> = SHEET.press(side, depth);
        return { name: `${name}${end}`, ...press, positions: press.positions.map((shift: number, i: number): number =>
          shift * (1 + slope * positions[3 * press.indices[Math.floor(i / 3)]! + 2]!)) };
      });
    const targets: IAutoMovieMeshMorphTarget[] = [...lean("browDown", 1, 0.7), ...lean("noseSneer", -1, 0.6)];
    const rig = prepareHumanSkinPoser({
      rig: {
        type: "rig", id: "head", links: [{ id: "head", mass: null, solids: [] }],
        channels: targets.map(({ name }) => ({ id: name, unit: "share", range: { least: 0, most: 1 }, rest: 0 })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const solve = (across?: Int32Array): { readonly correctives: IAutoMovieMeshMorphTarget[]; readonly posed: number } => {
      let posed: number = 0;
      const correctives: IAutoMovieMeshMorphTarget[] = prepareHumanMixTargets({
        accuracy: HUMAN_SKIN_ACCURACY,
        mesh: {
          positions, normals: SHEET.normals, indices: SHEET.indices, uvs: null, targets,
          skin: {
            joints: ["head"], method: "linear", boneIndices: new Array<number>(4 * COUNT).fill(0),
            weights: Array.from({ length: 4 * COUNT }, (_: unknown, i: number): number => i % 4 === 0 ? 1 : 0),
          },
        },
        rig: { ...rig, place: (values) => {
          ++posed;
          return rig.place(values);
        } },
        channels: [], vertices: SHEET.indices, seen: new Uint8Array(COUNT).fill(1), held: new Uint8Array(COUNT),
        ...(across === undefined ? {} : { partners: across }),
        shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ ...SHEET, positions }),
      });
      return { correctives, posed };
    };
    const alone: ReturnType<typeof solve> = solve();
    const paired: ReturnType<typeof solve> = solve(partners);
    // With no partner even at the first vertex, each of the four singles
    // and two whole expressions fails its reflection exactly once.
    let looked: number = 0;
    const missing = new Proxy(new Int32Array(COUNT).fill(-1), {
      get(rows, key): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++looked;
        return Reflect.get(rows, key, rows);
      },
    });
    assert.deepEqual(solve(missing), alone);
    assert.equal(looked, 6);
    assert.ok(alone.correctives.length > 1 && paired.posed < alone.posed, `${paired.posed} of ${alone.posed} poses`);
    assert.deepEqual(paired.correctives.map(drivers), alone.correctives.map(drivers));
    assert.deepEqual(paired.correctives, alone.correctives);
    // The faces of the sheet are cut one way, so the two sides open by a little more or less.
    for (const corrective of paired.correctives.filter((mixture): boolean => drivers(mixture).length === 2)) {
      const pressed: IAutoMovieMeshMorphTarget[] = targets.filter(({ name }): boolean => drivers(corrective).includes(name));
      assert.ok(Math.min(...gaps(...pressed, corrective)) > 0, drivers(corrective).join());
    }
  });

  test("asks nothing of two ways of one jaw", (): void => {
    assert.deepEqual(correct({ jawForward: [1, 0.7], jawLeft: [-1, 0.6] }).correctives, []);
  });

  test("keeps raiseTogether on empty moved-face intersections and produces identical corrective arrays", (): void => {
    // Two disjoint base expressions (moving opposite outer edges) plus a combination target driven by both.
    const leftEdge: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft",
      indices: [0],
      positions: [0.0005, 0, 0],
      normals: null,
    };
    const rightEdge: IAutoMovieMeshMorphTarget = {
      name: "noseSneerLeft",
      indices: [30],
      positions: [-0.0005, 0, 0],
      normals: null,
    };
    const combined: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft_noseSneerLeft",
      ...SHEET.press(1, 0.9),
      weight: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
    };
    const posedCalls: string[][] = [];
    const baseRig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: [{ id: "head", mass: null, solids: [] }],
        channels: ["browDownLeft", "noseSneerLeft"].map((id) => ({
          id, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const weights: number[] = new Array<number>(4 * COUNT).fill(0);
    for (let v: number = 0; v < COUNT; ++v) weights[4 * v] = 1;
    prepareHumanMixTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      mesh: {
        positions: SHEET.positions,
        normals: SHEET.normals,
        indices: SHEET.indices,
        uvs: null,
        targets: [leftEdge, rightEdge, combined],
        skin: { joints: ["head"], method: "linear", boneIndices: new Array<number>(4 * COUNT).fill(0), weights },
      },
      rig: {
        ...baseRig,
        place: (values) => {
          posedCalls.push(values.map(({ coordinate }) => coordinate.of));
          return baseRig.place(values);
        },
      },
      channels: [],
      vertices: SHEET.indices,
      seen: new Uint8Array(COUNT).fill(1),
      held: new Uint8Array(COUNT),
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(SHEET),
    });
    // Even though browDownLeft and noseSneerLeft have an empty face intersection, raiseTogether still triggers posing the pair.
    assert.ok(
      posedCalls.some((names) => names.length === 2 && names.includes("browDownLeft") && names.includes("noseSneerLeft")),
    );

    // Deterministic repeatability of corrective arrays across identical runs.
    const first = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    const second = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    assert.deepEqual(first, second);
  });
});
