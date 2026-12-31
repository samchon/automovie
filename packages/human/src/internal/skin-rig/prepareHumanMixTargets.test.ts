import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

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
  test("single and bilateral poses copy no disconnected rest vertices", (): void => {
    const { mesh, rig, correctives } = correct({
      mouthPressLeft: [1, 0.6], mouthPressRight: [1, 0.3], mouthRollLower: [-1, 0.6],
    });
    assert.deepEqual(correctives.map((entry) => drivers(entry).length), [2, 3]);
    for (const extra of [COUNT, 2 * COUNT]) {
      const count: number = COUNT + extra;
      const positions: number[] = SHEET.positions.concat(new Array<number>(3 * extra).fill(1));
      const normals: number[] = Array.from({ length: 3 * count }, (_, i) => i % 3 === 1 ? 1 : 0);
      let copied: number = 0;
      let remote: number = 0;
      const source = Float32Array.from(positions);
      const rounded = new Proxy(source, {
        get(rows, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= 3 * COUNT) ++remote;
          if (key === Symbol.iterator || key === "values") return Array.prototype.values;
          if (key === "slice")
            return (start?: number, end?: number): Float32Array => {
              const copy: Float32Array = rows.slice(start, end);
              copied += copy.length;
              return copy;
            };
          return Reflect.get(rows, key, key === "length" ? rows : receiver);
        },
      });
      // Each way of bulk copying a pose must be visible to this guard.
      const destination = new Float32Array(positions.length);
      for (const read of [
        () => Float32Array.from(rounded),
        () => new Float32Array(rounded),
        () => destination.set(rounded),
      ]) {
        read();
        assert.equal(remote, 3 * extra);
        remote = 0;
      }
      const actual = prepareHumanMixTargets({
        accuracy: HUMAN_SKIN_ACCURACY, restPositions: rounded, rig,
        mesh: {
          ...mesh, positions, normals,
          skin: {
            joints: ["head"], method: "linear",
            boneIndices: new Array<number>(4 * count).fill(0),
            weights: Array.from({ length: 4 * count }, (_, i) => i % 4 === 0 ? 1 : 0),
          },
        },
        channels: [], vertices: SHEET.indices,
        seen: new Uint8Array(count).fill(1), held: new Uint8Array(count),
        shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ ...SHEET, positions, normals }),
      });
      assert.deepEqual(actual, correctives);
      assert.equal(copied, 0);
      assert.equal(remote, 0);
    }
  });

  test("packed offsets restore a bent sheet after an intervening straight pose", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const names = ["browDownLeft", "mouthPressLeft", "noseSneerLeft"];
    const rig = prepareHumanSkinPoser({
      rig: {
        type: "rig", id: "head",
        links: ["head", "jaw"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{
          id: "jaw", parent: "head", child: "jaw",
          frame: { position: { x: 0.015, y: 0, z: 0 }, rotation: still },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
          },
        }],
        channels: names.map((id) => ({ id, unit: "share", range: { least: 0, most: 1 }, rest: 0 })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    });
    // The isolated first vertex makes the offsets in a packed pose differ
    // from their addresses in the mesh. The jaw carries column 16 only.
    const count: number = COUNT + 1;
    const positions = [1, 1, 1, ...SHEET.positions];
    const normals = [0, 1, 0, ...SHEET.normals];
    const indices = SHEET.indices.map((v) => v + 1);
    const moved = Array.from({ length: 11 }, (_, row) => 31 * row + 17);
    const targets: IAutoMovieMeshMorphTarget[] = [SHEET.press(1, 0.7), SHEET.press(-1, 0.6)].map(
      (press, i) => ({ ...press, name: names[2 * i]!, indices: press.indices.map((v) => v + 1) }),
    );
    const field: IAutoMovieMesh = {
      positions, normals, indices, targets, uvs: null,
      skin: {
        joints: ["head", "jaw"], method: "linear",
        boneIndices: Array.from({ length: 4 * count }, (_, i) => i % 4 === 0 && moved.includes(i / 4) ? 1 : 0),
        weights: Array.from({ length: 4 * count }, (_, i) => i % 4 === 0 ? 1 : 0),
        correctives: {
          moved,
          folds: [{
            center: { x: 0.016, y: 0, z: 0.005 }, radius: { x: 0.01, y: 0.01, z: 0.01 },
            plateau: 0.6, share: 0.5, passes: 2, from: 0.05, to: 0.25,
            swings: [{ bone: "jaw", parent: "head", axis: { x: 1, y: 0, z: 0 }, toward: { x: 0, y: 1, z: 0 } }],
          }],
        },
      },
    };
    const turn = (value: number) => ({ coordinate: { of: "jaw", axis: "flexion" }, value });
    const offsets = AutoMovieGeometrySkinning.prepareSkinOffsets(field, rig.rest);
    assert.ok(offsets(rig.place([turn(20)]).bones).some((d) => d !== 0));
    assert.ok(offsets(rig.rest).every((d) => d === 0));
    const bends: number[] = [];
    const reads: number[] = [];
    const rows = new Proxy(moved, {
      get(input, key, receiver): unknown {
        if (reads.length && typeof key === "string" && /^\d+$/u.test(key)) ++reads[reads.length - 1]!;
        return Reflect.get(input, key, receiver);
      },
    });
    const solve = (channels: string[], mesh: IAutoMovieMesh) => prepareHumanMixTargets({
      accuracy: HUMAN_SKIN_ACCURACY, mesh, channels, vertices: indices,
      seen: new Uint8Array(count).fill(1), held: new Uint8Array(count),
      rig: {
        ...rig,
        place(values) {
          const angle: number = values.some(({ coordinate }) => coordinate.of === names[1]) ? 0 : 20;
          bends.push(angle);
          reads.push(0);
          return rig.place([...values, turn(angle)]);
        },
      },
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({ positions, normals, indices }),
    });
    const direct = solve([], field);
    assert.ok(direct.length > 0);
    bends.length = reads.length = 0;
    // The fold graph can keep its own row indices after preparation.
    // Count real evaluations even when a pose never rereads the input.
    const evaluated: number[] = [];
    const prepare = AutoMovieGeometrySkinning.prepareSkinOffsets;
    const spy = vi.spyOn(AutoMovieGeometrySkinning, "prepareSkinOffsets").mockImplementation((mesh, rest) => {
      const apply = prepare(mesh, rest);
      return (bones) => {
        evaluated.push(bends.length - 1);
        return apply(bones);
      };
    });
    try {
      const interleaved = solve([names[1]!], {
        ...field, skin: { ...field.skin!, correctives: { ...field.skin!.correctives!, moved: rows } },
      });
      assert.deepEqual(bends.slice(0, 3), [20, 0, 20]);
      assert.equal(spy.mock.calls.length, 1);
      assert.deepEqual(evaluated, [0, 1]);
      assert.ok(reads[0]! > 0);
      // Even the intervening straight pose uses only the prepared support.
      assert.ok(reads.slice(1).every((n) => n === 0), JSON.stringify(reads));
      assert.deepEqual(interleaved, direct);
    } finally {
      spy.mockRestore();
    }
  });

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

  test.each([2, 4])("skips skinning %i jaw channels without a mixture", (count) => {
    const names = ["jawForward", "jawLeft", "jawRight", "jawOpen"].slice(0, count);
    const presses = Object.fromEntries(names.map((name, i) => [name, i ? [-1, 0.6] as const : [1, 0.7] as const]));
    const work = { indices: 0, weights: 0, placed: [] as [number, number][] };
    const { correctives } = correct(presses, [], work);
    assert.deepEqual(correctives, []);
    // A non-jaw channel enables a real correction. Removing it leaves
    // exactly the same forbidden pairs, even after an active call.
    const active = correct({ jawForward: [1, 0.7], mouthRollLower: [-1, 0.6] });
    assert.deepEqual(active.correctives.map(drivers), [["jawForward", "mouthRollLower"]]);
    assert.ok(Math.min(...gaps(...active.targets, ...active.correctives)) > 0);
    assert.deepEqual(correct(presses, [], work, names.slice().reverse()).correctives, []);
    assert.deepEqual(work, { indices: 0, weights: 0, placed: [] });
  });

  test("asks nothing of two ways of one jaw", (): void => {
    assert.deepEqual(correct({ jawForward: [1, 0.7], jawLeft: [-1, 0.6] }).correctives, []);
  });

  test.each([[0.9, 2], [1.3, 2], [1.3, 33]] as const)("keeps raiseTogether on disjoint edges under a %s mm press with %s factors", (depth, count): void => {
    // The edge motions touch no common triangle. Only the driven press
    // can close the millimetre gap in the middle of the sheet.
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
      ...SHEET.press(1, depth),
      // The last factor can be the first one in a second mask word.
      weight: { factors: Array.from({ length: count }, (_, i) =>
        weighHumanExpression(i === count - 1 ? rightEdge.name : leftEdge.name)) },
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
    const input: Parameters<typeof prepareHumanMixTargets>[0] = {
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
    };
    const actual = prepareHumanMixTargets(input);
    // Even though browDownLeft and noseSneerLeft have an empty face intersection, raiseTogether still triggers posing the pair.
    assert.ok(
      posedCalls.some((names) => names.length === 2 && names.includes("browDownLeft") && names.includes("noseSneerLeft")),
    );

    const plain = prepareHumanMixTargets({ ...input, rig: baseRig });
    assert.deepEqual(actual, plain);
    const targets = [leftEdge, rightEdge, combined];
    if (depth > 1) {
      assert.ok(Math.max(...gaps(...targets)) < -0.29);
      assert.deepEqual(actual.map(drivers), [[leftEdge.name, rightEdge.name]]);
      assert.ok(Math.min(...gaps(...targets, ...actual)) > 0);
    } else {
      assert.ok(Math.min(...gaps(...targets)) > 0);
      assert.deepEqual(actual, []);
    }
  });

  test("repeats correctives for overlapping presses", (): void => {
    const first = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    const second = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    assert.deepEqual(first, second);
  });

  test("reuses mirrored mixture solutions on a mirror-symmetric triangulation and falls back when asymmetric", (): void => {
    const columns: number = 31;
    const rows: number = 11;
    const positions: number[] = SHEET.positions.map((value: number, i: number): number =>
      i % 3 === 2 ? value - 0.005 : value,
    );
    const symIndices: number[] = [];
    for (let r: number = 1; r < rows; ++r)
      for (let c: number = 1; c < columns; ++c) {
        const a: number = (r - 1) * columns + c - 1;
        const b: number = (r - 1) * columns + c;
        const d: number = r * columns + c;
        const e: number = r * columns + c - 1;
        if (r <= 5) symIndices.push(a, d, b, a, e, d);
        else symIndices.push(e, d, b, e, b, a);
      }
    const partners: Int32Array = Int32Array.from({ length: COUNT }, (_: unknown, v: number): number =>
      columns * (rows - 1 - Math.floor(v / columns)) + v % columns,
    );
    const lean = (name: string, side: 1 | -1, depth: number): IAutoMovieMeshMorphTarget[] =>
      ([["Right", 40], ["Left", -40]] as const).map(([end, slope]): IAutoMovieMeshMorphTarget => {
        const press: ReturnType<Sheet["press"]> = SHEET.press(side, depth);
        return {
          name: `${name}${end}`,
          ...press,
          positions: press.positions.map((shift: number, i: number): number =>
            shift * (1 + slope * positions[3 * press.indices[Math.floor(i / 3)]! + 2]!),
          ),
        };
      });
    const baseTargets: IAutoMovieMeshMorphTarget[] = [
      ...lean("browDown", 1, 0.7),
      ...lean("noseSneer", -1, 0.6),
    ];
    const rig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: [{ id: "head", mass: null, solids: [] }],
        channels: baseTargets.map(({ name }) => ({
          id: name, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const baseShape = AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({
      positions,
      normals: SHEET.normals,
      indices: symIndices,
    });
    const solve = (
      opts: {
        readonly partners?: Int32Array;
        readonly held?: Uint8Array;
        readonly extraTargets?: readonly IAutoMovieMeshMorphTarget[];
      },
    ) => {
      let posed: number = 0;
      let shaped: number = 0;
      const correctives = prepareHumanMixTargets({
        accuracy: HUMAN_SKIN_ACCURACY,
        mesh: {
          positions,
          normals: SHEET.normals,
          indices: symIndices,
          uvs: null,
          targets: [...baseTargets, ...(opts.extraTargets ?? [])],
          skin: {
            joints: ["head"],
            method: "linear",
            boneIndices: new Array<number>(4 * COUNT).fill(0),
            weights: Array.from({ length: 4 * COUNT }, (_: unknown, i: number): number => i % 4 === 0 ? 1 : 0),
          },
        },
        rig: {
          ...rig,
          place: (values) => {
            ++posed;
            return rig.place(values);
          },
        },
        channels: [],
        vertices: symIndices,
        seen: new Uint8Array(COUNT).fill(1),
        held: opts.held ?? new Uint8Array(COUNT),
        ...(opts.partners !== undefined ? { partners: opts.partners } : {}),
        shape: (shifts, moved, deformed) => {
          ++shaped;
          return baseShape(shifts, moved, deformed);
        },
      });
      return { correctives, posed, shaped };
    };

    const alone = solve({});
    const mirrored = solve({ partners });
    // Positive control: without mirror reuse every folding side solves independently (`alone.shaped`).
    assert.ok(alone.shaped >= 4, `expected >=4 shaped mixtures without partners, got ${alone.shaped}`);
    assert.ok(
      mirrored.shaped <= alone.shaped - 2,
      `expected mirrored reuse to cut shaped mixtures (mirrored=${mirrored.shaped}, alone=${alone.shaped})`,
    );
    assert.ok(
      mirrored.posed < alone.posed,
      `expected mirrored reuse to cut rig.place calls (mirrored=${mirrored.posed}, alone=${alone.posed})`,
    );
    assert.deepEqual(mirrored.correctives.map(drivers), alone.correctives.map(drivers));
    for (let i: number = 0; i < alone.correctives.length; ++i) {
      const a = alone.correctives[i]!;
      const m = mirrored.correctives[i]!;
      assert.deepEqual(m.indices, a.indices);
      assert.equal(m.positions.length, a.positions.length);
      for (let j: number = 0; j < a.positions.length; ++j)
        assert.ok(
          Math.abs(m.positions[j]! - a.positions[j]!) <= HUMAN_SKIN_ACCURACY * 1e-3,
          `corrective ${a.name} pos[${j}]: mirrored=${m.positions[j]} vs alone=${a.positions[j]}`,
        );
      if (a.normals && m.normals) {
        assert.equal(m.normals.length, a.normals.length);
        for (let j: number = 0; j < a.normals.length; ++j)
          assert.ok(
            Math.abs(m.normals[j]! - a.normals[j]!) <= 1e-6,
            `corrective ${a.name} nrm[${j}]: mirrored=${m.normals[j]} vs alone=${a.normals[j]}`,
          );
      }
    }

    // Asymmetric held constraint disables mirror reuse and matches un-paired result identically.
    const asymmetricHeld = new Uint8Array(COUNT);
    asymmetricHeld[15] = 1;
    const asymAlone = solve({ held: asymmetricHeld });
    const asymPaired = solve({ partners, held: asymmetricHeld });
    assert.equal(asymPaired.shaped, asymAlone.shaped);
    assert.deepEqual(asymPaired.correctives, asymAlone.correctives);

    // Unilateral combination target prevents borrowing the opposite opening on that pair.
    const unilateral: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft_noseSneerLeft",
      ...SHEET.press(1, 0.3),
      weight: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
    };
    const uniAlone = solve({ extraTargets: [unilateral] });
    const uniPaired = solve({ partners, extraTargets: [unilateral] });
    assert.deepEqual(uniPaired.correctives.map(drivers), uniAlone.correctives.map(drivers));
    for (let i: number = 0; i < uniAlone.correctives.length; ++i) {
      const a = uniAlone.correctives[i]!;
      const m = uniPaired.correctives[i]!;
      assert.deepEqual(m.indices, a.indices);
      for (let j: number = 0; j < a.positions.length; ++j)
        assert.ok(Math.abs(m.positions[j]! - a.positions[j]!) <= HUMAN_SKIN_ACCURACY * 1e-3);
    }
    // The opening can be symmetric while its shading is not. The right
    // mixture must remove the normal already supplied on its own side.
    const shade: IAutoMovieMeshMorphTarget = {
      name: "rightShade", indices: [16], positions: [0, 0, 0], normals: [0.1, 0, 0],
      weight: { factors: [weighHumanExpression("browDownRight")] },
    };
    const shaded = solve({ extraTargets: [shade] });
    const reflected = solve({ partners, extraTargets: [shade] });
    const matching = (target: IAutoMovieMeshMorphTarget): boolean =>
      drivers(target).join() === "browDownRight,noseSneerRight";
    const expected = shaded.correctives.find(matching)!;
    const obtained = reflected.correctives.find(matching)!;
    assert.deepEqual(obtained.indices, expected.indices);
    const vertex: number = Array.from(expected.indices!).indexOf(16);
    assert.ok(vertex >= 0 && Math.abs(expected.normals![3 * vertex]! + 0.1) < 1e-6);
    assert.equal(obtained.normals!.length, expected.normals!.length);
    for (let i: number = 0; i < expected.normals!.length; ++i)
      assert.ok(Math.abs(expected.normals![i]! - obtained.normals![i]!) <= 1e-6,
        `normal ${i}: ${obtained.normals![i]} instead of ${expected.normals![i]}`);

    // Less than the cutoff for a shift can still change which pairs fold.
    const right = baseTargets[0]!;
    const extra: IAutoMovieMeshMorphTarget = {
      name: "rightBias", indices: [right.indices![0]!],
      positions: [HUMAN_SKIN_ACCURACY / 20, 0, 0], normals: null,
      weight: { factors: [weighHumanExpression(right.name)] },
    };
    const independent = solve({ extraTargets: [extra] });
    const withPartners = solve({ partners, extraTargets: [extra] });
    const affected = (target: IAutoMovieMeshMorphTarget): boolean =>
      drivers(target).includes(right.name);
    assert.ok(independent.correctives.some(affected));
    assert.deepEqual(withPartners.correctives.filter(affected), independent.correctives.filter(affected));
  });

  test("skips building body corrective fold graphs when facial poses leave every fold at rest", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const rig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "body",
        links: ["head", "leftUpperArm", "leftLowerArm"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          {
            id: "leftUpperArm",
            parent: "head",
            child: "leftUpperArm",
            frame: { position: { x: 0, y: -0.2, z: 0.2 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
            },
          },
          {
            id: "leftLowerArm",
            parent: "leftUpperArm",
            child: "leftLowerArm",
            frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
            },
          },
        ],
        channels: ["browDownLeft", "noseSneerLeft"].map((id) => ({
          id, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: still },
    });
    let movedReads: number = 0;
    const moved = new Proxy([0, 1, 2], {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++movedReads;
        return Reflect.get(target, key);
      },
    });
    const weights: number[] = new Array<number>(4 * COUNT).fill(0);
    for (let v: number = 0; v < COUNT; ++v) weights[4 * v] = 1;
    const targets: IAutoMovieMeshMorphTarget[] = [
      { name: "browDownLeft", ...SHEET.press(1, 0.7) },
      { name: "noseSneerLeft", ...SHEET.press(-1, 0.6) },
    ];
    const correctives = prepareHumanMixTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      mesh: {
        positions: SHEET.positions,
        normals: SHEET.normals,
        indices: SHEET.indices,
        uvs: null,
        targets,
        skin: {
          joints: ["head", "leftUpperArm", "leftLowerArm"],
          method: "linear",
          boneIndices: new Array<number>(4 * COUNT).fill(0),
          weights,
          correctives: {
            moved,
            folds: [{
              center: { x: 0, y: -0.3, z: 0.2 },
              radius: { x: 0.05, y: 0.05, z: 0.05 },
              plateau: 0.5,
              share: 0.5,
              passes: 2,
              from: 0.5,
              to: 1.5,
              swings: [{
                bone: "leftLowerArm",
                parent: "leftUpperArm",
                axis: { x: 0, y: -1, z: 0 },
                toward: { x: 1, y: 0, z: 0 },
              }],
            }],
          },
        },
      },
      rig,
      channels: [],
      vertices: SHEET.indices,
      seen: new Uint8Array(COUNT).fill(1),
      held: new Uint8Array(COUNT),
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(SHEET),
    });
    assert.deepEqual(correctives.map(drivers), [["browDownLeft", "noseSneerLeft"]]);
    assert.equal(movedReads, 0);
  });

  test("reflects symmetric pairs despite remote unmatched vertices in face support, but rejects unmatched active support", (): void => {
    const columns: number = 31;
    const rows: number = 11;
    const basePositions: number[] = SHEET.positions.map((value: number, i: number): number =>
      i % 3 === 2 ? value - 0.005 : value,
    );
    const symIndices: number[] = [];
    for (let r: number = 1; r < rows; ++r)
      for (let c: number = 1; c < columns; ++c) {
        const a: number = (r - 1) * columns + c - 1;
        const b: number = (r - 1) * columns + c;
        const d: number = r * columns + c;
        const e: number = r * columns + c - 1;
        if (r <= 5) symIndices.push(a, d, b, a, e, d);
        else symIndices.push(e, d, b, e, b, a);
      }
    // Append a remote triangle inside `vertices` whose corners have `partners[v] = -1`
    // (as happens at closed mouth-slit vertices on a real symmetric face mesh).
    const remoteBase: number = COUNT;
    const totalCount: number = COUNT + 3;
    const positions: number[] = [
      ...basePositions,
      0.5, 0.5, 0.001,
      0.52, 0.5, 0.001,
      0.5, 0.52, 0.001,
    ];
    const normals: number[] = [...SHEET.normals, 0, 0, 1, 0, 0, 1, 0, 0, 1];
    const indices: number[] = [...symIndices, remoteBase, remoteBase + 1, remoteBase + 2];
    const partners: Int32Array = new Int32Array(totalCount).fill(-1);
    for (let v: number = 0; v < COUNT; ++v)
      partners[v] = columns * (rows - 1 - Math.floor(v / columns)) + v % columns;

    const lean = (name: string, side: 1 | -1, depth: number): IAutoMovieMeshMorphTarget[] =>
      ([["Right", 40], ["Left", -40]] as const).map(([end, slope]): IAutoMovieMeshMorphTarget => {
        const press: ReturnType<Sheet["press"]> = SHEET.press(side, depth);
        return {
          name: `${name}${end}`,
          ...press,
          positions: press.positions.map((shift: number, i: number): number =>
            shift * (1 + slope * basePositions[3 * press.indices[Math.floor(i / 3)]! + 2]!),
          ),
        };
      });
    const targets: IAutoMovieMeshMorphTarget[] = [
      ...lean("browDown", 1, 0.7),
      ...lean("noseSneer", -1, 0.6),
    ];
    const rig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: [{ id: "head", mass: null, solids: [] }],
        channels: targets.map(({ name }) => ({
          id: name, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const baseShape = AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape({
      positions,
      normals,
      indices,
    });
    const run = (across?: Int32Array) => {
      let posed: number = 0;
      let shaped: number = 0;
      const correctives = prepareHumanMixTargets({
        accuracy: HUMAN_SKIN_ACCURACY,
        mesh: {
          positions,
          normals,
          indices,
          uvs: null,
          targets,
          skin: {
            joints: ["head"],
            method: "linear",
            boneIndices: new Array<number>(4 * totalCount).fill(0),
            weights: Array.from({ length: 4 * totalCount }, (_, i) => i % 4 === 0 ? 1 : 0),
          },
        },
        rig: {
          ...rig,
          place: (values) => {
            ++posed;
            return rig.place(values);
          },
        },
        channels: [],
        vertices: indices,
        seen: new Uint8Array(totalCount).fill(1),
        held: new Uint8Array(totalCount),
        ...(across === undefined ? {} : { partners: across }),
        shape: (shifts, moved, deformed) => {
          ++shaped;
          return baseShape(shifts, moved, deformed);
        },
      });
      return { correctives, posed, shaped };
    };

    const alone = run();
    const withRemoteUnmatched = run(partners);
    assert.ok(withRemoteUnmatched.shaped <= alone.shaped - 2,
      `expected remote unmatched vertices not to block local mirror reuse (${withRemoteUnmatched.shaped} vs ${alone.shaped})`);
    assert.ok(withRemoteUnmatched.posed < alone.posed);
    assert.deepEqual(withRemoteUnmatched.correctives.map(drivers), alone.correctives.map(drivers));
    for (let i: number = 0; i < alone.correctives.length; ++i) {
      const a = alone.correctives[i]!;
      const m = withRemoteUnmatched.correctives[i]!;
      assert.deepEqual(m.indices, a.indices);
      for (let j: number = 0; j < a.positions.length; ++j)
        assert.ok(Math.abs(m.positions[j]! - a.positions[j]!) <= HUMAN_SKIN_ACCURACY * 1e-3);
      for (let j: number = 0; j < a.normals!.length; ++j)
        assert.ok(Math.abs(m.normals![j]! - a.normals![j]!) <= 1e-6);
    }

    // Negative control: clearing a partner inside the active fold support disables mirror reuse.
    const brokenActive = partners.slice();
    brokenActive[15] = -1;
    const withBrokenActive = run(brokenActive);
    assert.equal(withBrokenActive.shaped, alone.shaped);
    assert.deepEqual(withBrokenActive.correctives, alone.correctives);
  });
});
