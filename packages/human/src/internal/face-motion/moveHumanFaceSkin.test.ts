import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FACE_BASE_NAMES } from "../face-channels/HUMAN_FACE_BASE_NAMES";
import { HUMAN_FACE_STAND_INS } from "../face-channels/HUMAN_FACE_STAND_INS";
import { createHumanFaceSheet } from "../test/skin-rig/createHumanFaceSheet";
import { HUMAN_FACE_MOTIONS } from "./HUMAN_FACE_MOTIONS";
import { moveHumanFaceSkin } from "./moveHumanFaceSkin";
import { prepareHumanFaceSystems } from "./prepareHumanFaceSystems";

test("two motions with the same ordered centres share one factorization and keep independent shifts", () => {
  const a = [0, 0, 0, 0.1] as const;
  const b = [0, 0, 0, -0.1] as const;
  let entries = 0;
  const system = prepareHumanFaceSystems((left, _, right) => {
    ++entries;
    return left === right ? 1 : 0.5;
  });
  const first = system([a, b]);
  const shift = first([1, 0.5]);
  const second = system([a, b]);
  assert.equal(second, first);
  near(second([0.5, 1]), [0, 1]);
  near(shift, [1, 0]);
  assert.equal(entries, 4);
  assert.notEqual(system([b, a]), first);
  assert.equal(entries, 8);
  const c = [0, 0, 0, -0.2] as const;
  assert.notEqual(system([a, c]), first);
  assert.equal(entries, 12);
});

/** The distance between the eyes of the sheet's stations, metres. */
const EYES: number = 0.064;

describe("moveHumanFaceSkin", (): void => {
  const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
  const count: number = sheet.region.vertices.length;
  const whole: Float64Array = new Float64Array(count).fill(1);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const targets: Map<string, IAutoMovieMeshMorphTarget> = byName(
    moveHumanFaceSkin({ ...sheet, mobility: whole }, notes),
  );

  const rows = new Map<string, Int32Array>();
  for (const [name, { indices }] of targets) {
    const at = new Int32Array(count).fill(-1);
    for (let n: number = 0; n < indices!.length; ++n) at[indices![n]!] = n;
    rows.set(name, at);
  }

  test("carries every direct channel, and none that a joint or a law of its own moves", (): void => {
    const others: RegExp = /^(jaw|eyeLook)|^(mouthClose|tongueOut)$/;
    for (const name of HUMAN_FACE_BASE_NAMES)
      assert.equal(targets.has(name), !others.test(name), name);
  });

  test("carries every further channel but those of the neck and the tongue", (): void => {
    for (const name of Object.keys(HUMAN_FACE_STAND_INS))
      assert.equal(targets.has(name), !/^(neck|tongue)/.test(name), name);
  });

  test("names no channel that the face does not have", (): void => {
    const known: ReadonlySet<string> = new Set([...HUMAN_FACE_BASE_NAMES, ...Object.keys(HUMAN_FACE_STAND_INS)]);
    assert.deepEqual([...targets.keys()].filter((name: string): boolean => !known.has(name)), []);
  });

  test("bounds face scans by distinct places and reproduces all channel rows", (): void => {
    let reads: number = 0;
    const mobility: Float64Array = new Proxy(whole, {
      get(target, key) {
        if (key === "0") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const repeated: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin({ ...sheet, mobility }, []);
    assert.deepEqual(repeated, [...targets.values()]);
    // At y=1440 on the midline only the chin, its side and the sublabial
    // place reach this row within 0.9 * 64 mm. Six motions use them,
    // including lipSuckInward whose chin centre has zero target shift.
    assert.equal(reads, 1 + 6);
    reads = 0;
    const dense = moveHumanFaceSkin({ ...sheet, mobility, accuracy: 0 }, []);
    assert.equal(reads, 1 + targets.size);
    assert.equal(dense.length, targets.size);
    for (const target of dense) {
      assert.equal(target.indices!.length, count);
      const other = targets.get(target.name)!;
      for (let i = 0; i < other.indices!.length; ++i) {
        const at = other.indices![i]!;
        assert.equal(target.indices![at], at);
        for (let k = 0; k < 3; ++k)
          assert.equal(target.positions[3 * at + k], other.positions[3 * i + k]);
      }
    }
  });

  test.each([16, 32])("Test regional face motion scaling when only eye separation changes with %i rows", (size) => {
    const measure = (scale: number, apart: number): number => {
      const face = scale === 1 ? sheet : createHumanFaceSheet(scale);
      const { globe, cheilion } = face.stations;
      const moved: AutoMovieVector3Tuple = [globe[0], globe[1], apart * globe[2]];
      const vertices = Int32Array.from({ length: size }, (_, i) => face.find(1508, 24 - i * 2));
      const lips = Int8Array.from(vertices, (v) => face.region.lips[v]!);
      const seen: number[] = [];
      const positions = new Proxy(face.positions, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) seen.push(Number(key));
          return Reflect.get(target, key, target);
        },
      });
      const actions = moveHumanFaceSkin({
        ...face, positions,
        stations: { ...face.stations, globe: moved },
        region: { ...face.region, vertices, lips, lipSides: lips.slice() },
        mobility: new Float64Array(size).fill(1),
      }, []);
      assert.equal(seen.length, 3 * size);
      const smile = byName(actions).get("mouthSmileRight")!;
      const row = smile.indices!.indexOf(vertices[0]!);
      assert.ok(row >= 0);
      return 1000 * smile.positions[3 * row + 1]! / (2 * cheilion[2]);
    };
    const reference = measure(1, 1);
    const wider = measure(1, 1.1);
    const scaled = measure(0.5, 1);
    near([scaled], [reference]);
    // This records the sensitivity of the eye-normalized calibration.
    // The measured corner does not have to move by exactly ten percent.
    assert.notEqual(wider, reference);
    assert.equal(measure(1, 1), reference);
  });

  test("smile, pucker and nostril fields keep their sampled support across density and uniform scale", () => {
    const measure = (size: number, scale: number, eyes: number, mouth: number) => {
      const face = scale === 1 ? sheet : createHumanFaceSheet(scale);
      const { globe, cheilion } = face.stations;
      // Every second point of the longer trace belongs to the shorter
      // one. The three traces cross a corner, the lip and the nasal ala.
      const sites = [24, 0, 16].flatMap((z) => Array.from({ length: size }, (_, i) =>
        face.find(1480 + i * 128 / size, z, undefined)));
      const vertices = Int32Array.from(sites);
      const lips = Int8Array.from(vertices, (v) => face.region.lips[v]!);
      const actions = byName(moveHumanFaceSkin({
        ...face,
        stations: {
          ...face.stations,
          globe: [globe[0], globe[1], eyes * globe[2]],
          cheilion: [cheilion[0], cheilion[1], mouth * cheilion[2]],
        },
        region: { ...face.region, vertices, lips, lipSides: lips.slice() },
        mobility: new Float64Array(vertices.length).fill(1),
      }, []));
      return ["mouthSmileRight", "mouthPucker", "nostrilDilateRight"].map((name) => {
        const target = actions.get(name)!;
        const rows = new Map(Array.from(target.indices!, (v, i) => [v, i] as const));
        const common = sites.filter((_, i) => i % (size / 16) === 0);
        const support = common.filter((v) => rows.has(v));
        assert.ok(support.length > 0, name);
        const shifts = support.flatMap((v) => [0, 1, 2].map((k) =>
          target.positions[3 * rows.get(v)! + k]! / scale));
        return { support, shifts };
      });
    };
    const original = measure(16, 1, 1, 1);
    for (const [eyes, mouth] of [[1, 1], [1.1, 1], [1, 1.1]] as const) {
      const current = measure(16, 1, eyes, mouth);
      for (const next of [measure(32, 1, eyes, mouth), measure(16, 0.5, eyes, mouth)])
        current.forEach(({ support, shifts }, i) => {
          assert.deepEqual(next[i]!.support, support);
          near(next[i]!.shifts, shifts);
        });
      if (eyes !== 1 || mouth !== 1) assert.notDeepEqual(current, original);
    }
  });

  test.each([16, 32])("Clear and threshold only touched face motion rows on sparse expressions with %i distant vertices", (n) => {
    const core = [sheet.find(1600, 16), sheet.find(1600, -16), sheet.find(1508, 0, 1), sheet.find(1508, 0, -1)];
    const evaluate = (extra: number) => {
      const positions = [
        ...core.flatMap((v) => [...sheet.positions.slice(3 * v, 3 * v + 3)]),
        ...Array.from({ length: extra }, (_, i) => [2 + i, 2, 2]).flat(),
      ];
      const size = core.length + extra;
      const lips = Int8Array.from({ length: size }, (_, i) => i < core.length ? sheet.region.lips[core[i]!]! : 0);
      const region = {
        vertices: Int32Array.from({ length: size }, (_, i) => i),
        head: new Float64Array(size).fill(1),
        lips,
        lipSides: lips.slice(),
        lining: [],
      };
      let farReads = 0;
      const mobility = new Proxy(new Float64Array(size).fill(1), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= core.length) ++farReads;
          return Reflect.get(target, key, target);
        },
      });
      const told: IAutoMovieConstructionDiagnostic[] = [];
      const actions = moveHumanFaceSkin({ ...sheet, region, positions, mobility }, told);
      return { result: { actions, told }, farReads };
    };
    const expected = evaluate(0);
    assert.ok(expected.result.actions.some(({ indices }) => indices!.length > 0));
    const actual = evaluate(n);
    assert.deepEqual(actual.result, expected.result);
    assert.equal(actual.farReads, n);
  });

  test("an asymmetric sheet keeps ascending vertices and leaves distant rows out of later motions", (): void => {
    const positions = sheet.positions.slice();
    for (let v = 0; v < count; ++v)
      if (positions[3 * v + 2]! < 0) positions[3 * v]! -= 0.003;
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const actions = byName(moveHumanFaceSkin({ ...sheet, positions, mobility: whole }, told));
    assert.deepEqual(told, []);
    assert.deepEqual([...actions.keys()], [...targets.keys()]);
    for (const { indices } of actions.values())
      for (let i = 1; i < indices!.length; ++i) assert.ok(indices![i]! > indices![i - 1]!);
    const brow = sheet.find(1600, 16);
    const lip = sheet.find(1508, 0, 1);
    assert.ok(actions.get("browInnerUp")!.indices!.includes(brow));
    assert.ok(!actions.get("browInnerUp")!.indices!.includes(lip));
    assert.ok(actions.get("mouthFunnel")!.indices!.includes(lip));
    assert.ok(!actions.get("mouthFunnel")!.indices!.includes(brow));
  });

  test("moves the skin at a stated place by the stated shift", (): void => {
    const row: number = nearest([90 - 0.06 * 64, 1508, 25 + 0.17 * 64]);
    const [forward, up, out] = HUMAN_FACE_MOTIONS.mouthSmile!.shifts.modiolus!;
    // The nearest vertex of the sheet lies up to a millimetre and a half beside the place.
    near(shiftOf("mouthSmileRight", row), [forward * EYES, up * EYES, out * EYES], 0.0006);
  });

  test("moves the left side as the mirror of the right one", (): void => {
    for (const name of ["mouthSmile", "browDown", "mouth"]) {
      const right: IAutoMovieMeshMorphTarget = targets.get(`${name}Right`)!;
      assert.equal(targets.get(`${name}Left`)!.indices!.length, right.indices!.length);
      Array.from(right.indices!).forEach((v: number, n: number): void => {
        const [x, y, z] = [0, 1, 2].map((k: number): number => right.positions[3 * n + k]!) as [number, number, number];
        near(shiftOf(`${name}Left`, twin(v)), [x, y, -z]);
      });
    }
  });

  test("splits a motion of both sides into two that add up to it, each strongest on its own side", (): void => {
    const [inner, twinned]: number[] = [1600, 1600].map((y: number, n: number): number => sheet.find(y, n === 0 ? 16 : -16));
    for (let v: number = 0; v < count; ++v) {
      const [left, right, whole]: number[][] = ["browInnerUpLeft", "browInnerUpRight", "browInnerUp"].map(
        (name: string): number[] => shiftOf(name, v));
      // Each target leaves out a shift below 0.01 mm, so the sum may miss two of them.
      near([0, 1, 2].map((k: number): number => left![k]! + right![k]!), whole!, 2e-5);
    }
    assert.ok(shiftOf("browInnerUpRight", inner!)[1]! > 3 * shiftOf("browInnerUpRight", twinned!)[1]!);
  });

  test("widens and narrows one nostril, and leaves the other one and the lip", (): void => {
    const [own, other]: number[] = [15, -15].map((z: number): number => nearest([108 - 0.05 * 64, 1528 + 0.12 * 64, z * 1.07]));
    const lip: number = sheet.find(1514, 0, 1);
    for (const [name, way] of [["nostrilDilateRight", 1], ["nostrilCompressRight", -1]] as const) {
      assert.ok(way * shiftOf(name, own!)[2]! > 0.0015, name);
      assert.ok(AutoMovieGeometryMath.hypot(...shiftOf(name, other!)) < 0.0004, name);
      assert.ok(AutoMovieGeometryMath.hypot(...shiftOf(name, lip)) < 0.0004, name);
    }
  });

  test("bites each lip farther in than it rolls, and leaves the other lip", (): void => {
    for (const [bite, roll, own] of [["lipBiteLower", "mouthRollLower", -1], ["lipBiteUpper", "mouthRollUpper", 1]] as const) {
      const edge: number = sheet.find(1508, 0, own);
      assert.ok(shiftOf(bite, edge)[0]! < shiftOf(roll, edge)[0]!, bite);
      assert.ok(AutoMovieGeometryMath.hypot(...shiftOf(bite, sheet.find(1508, 0, own === 1 ? -1 : 1))) < 1e-6, bite);
    }
  });

  test("parts the lips where they touch, and moves the corner of the mouth as one", (): void => {
    const upper: number[] = shiftOf("mouthFunnel", sheet.find(1508, 0, 1));
    const lower: number[] = shiftOf("mouthFunnel", sheet.find(1508, 0, -1));
    const { upperEdge, lowerEdge } = HUMAN_FACE_MOTIONS.mouthFunnel!.shifts;
    near(upper, upperEdge!.map((s: number): number => s * EYES));
    near(lower, lowerEdge!.map((s: number): number => s * EYES));
    near(shiftOf("mouthFunnel", sheet.find(1508, 24, 1)), shiftOf("mouthFunnel", sheet.find(1508, 24, -1)), 0.001);
  });

  test("moves a face a tenth as large, to a tenth of the error, by a tenth of the shifts", (): void => {
    const small: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet(0.1);
    const target: IAutoMovieMeshMorphTarget = byName(
      moveHumanFaceSkin({ ...small, mobility: whole }, []),
    ).get("mouthStretchRight")!;
    Array.from(target.indices!).forEach((v: number, n: number): void => {
      near([0, 1, 2].map((k: number): number => target.positions[3 * n + k]! / 0.1), shiftOf("mouthStretchRight", v), 1e-6);
    });
  });

  test("moves a skin so coarse that several places share a vertex", (): void => {
    const rows: number[] = Array.from({ length: count }, (_, v: number): number => v).filter((v: number): boolean => v % 97 === 0);
    const coarse: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin({
      ...sheet,
      region: { ...sheet.region, vertices: Int32Array.from(rows), lips: new Int8Array(rows.length) },
      mobility: new Float64Array(rows.length).fill(1),
    }, []);
    assert.equal(coarse.length, targets.size);
    bounded(coarse);
  });

  test("takes places that are one on a face as one and names them", (): void => {
    assert.deepEqual(notes, []);
    const told: IAutoMovieConstructionDiagnostic[] = [];
    // The chin stands at the fold above it.
    const stations = { ...sheet.stations, pogonion: sheet.stations.sublabiale };
    const moved: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin({ ...sheet, stations, mobility: whole }, told);
    assert.equal(moved.length, targets.size);
    assert.deepEqual(told.map(({ node }): string => node).sort(), ["chinDimple", "lipBiteLower", "mouthLowerDownLeft", "mouthLowerDownRight", "mouthRollLower"]);
    for (const { detail } of told) assert.match(detail, /^sublabial and chin are one place/u);
    bounded(moved);
  });

  test("leaves what the skin may not follow at rest", (): void => {
    const held: Float64Array = Float64Array.from(whole, (_: number, v: number): number => (v % 2 === 0 ? 1 : 0));
    let reads: number = 0;
    const positions = new Proxy(sheet.positions, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) {
          assert.equal(Math.floor(Number(key) / 3) % 2, 0);
          ++reads;
        }
        return Reflect.get(target, key, target);
      },
    });
    for (const { indices } of moveHumanFaceSkin({ ...sheet, positions, mobility: held }, []))
      assert.ok(Array.from(indices!).every((v: number): boolean => v % 2 === 0));
    assert.equal(reads, 3 * Math.ceil(count / 2));
  });

  function shiftOf(name: string, v: number): AutoMovieVector3Tuple {
    const { positions }: IAutoMovieMeshMorphTarget = targets.get(name)!;
    const n: number = rows.get(name)![v]!;
    return n < 0 ? [0, 0, 0] : [positions[3 * n]!, positions[3 * n + 1]!, positions[3 * n + 2]!];
  }

  /** The vertex nearest to a place in millimetres. */
  function nearest([x, y, z]: AutoMovieVector3Tuple): number {
    const far = (v: number): number => AutoMovieGeometryMath.hypot(
      1000 * sheet.positions[3 * v]! - x,
      1000 * sheet.positions[3 * v + 1]! - y,
      1000 * sheet.positions[3 * v + 2]! - z,
    );
    let found: number = 0;
    for (let v: number = 1; v < count; ++v) if (far(v) < far(found)) found = v;
    return found;
  }

  // Both halves follow the same order after the single row down the middle.
  const middle: number = sheet.region.vertices.findIndex((v) => sheet.positions[3 * v + 2] !== 0);
  const half: number = (count - middle) / 2;

  /** The vertex on the other side of the median plane, on the same lip. */
  function twin(v: number): number {
    const z: number = sheet.positions[3 * v + 2]!;
    const other: number = v + Math.sign(z) * half;
    assert.equal(sheet.positions[3 * other + 1], sheet.positions[3 * v + 1]);
    assert.ok(sheet.positions[3 * other + 2] === -z);
    assert.equal(sheet.region.lips[other], sheet.region.lips[v]);
    return other;
  }
});

function byName(targets: readonly IAutoMovieMeshMorphTarget[]): Map<string, IAutoMovieMeshMorphTarget> {
  const byChannel = new Map(targets.map((t: IAutoMovieMeshMorphTarget): [string, IAutoMovieMeshMorphTarget] => [t.name, t]));
  assert.equal(byChannel.size, targets.length);
  return byChannel;
}

/** No skin of a face moves farther than its eyes stand apart, also where places that lie together are hard to tell apart. */
function bounded(targets: readonly IAutoMovieMeshMorphTarget[]): void {
  for (const { name, positions } of targets) assert.ok(Array.from(positions).every((shift: number): boolean => Math.abs(shift) < EYES), name);
}

function near(actual:readonly number[], expected: readonly number[], within: number = 1e-9): void {
  actual.forEach((value: number, k: number): void => {
    assert.ok(Math.abs(value - expected[k]!) <= within, `${actual.join(", ")} is not ${expected.join(", ")}`);
  });
}
