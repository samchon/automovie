import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

import type { IExportCatalog } from "../admission/IExportCatalog";
import type { IGltfShotSource } from "./IGltfShotSource";
import { settleGltfShots } from "./settleGltfShots";

const TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
};

function stage(id: string, cameras: IAutoMovieSceneDisplay["cameras"]): IAutoMovieSceneDisplay {
  return { id, name: null, nodes: [], lights: [], cameras };
}

/** Settle one shot of three frames at 24 per second from frame 0. */
function settle(change: Partial<IAutoMovieExportSource.IShot>, scene: string = "stage"): {
  shot: IGltfShotSource;
  told: [string, string | number | null][];
  catalog: IExportCatalog;
} {
  const errors: IAutoMovieExportError[] = [];
  const catalog: IExportCatalog = {
    compiler: new AutoMovieCompiler(),
    models: new Map(), resources: new Map(), appearances: new Map(),
    scenes: new Map([
      ["stage", stage("stage", [{
        id: "eye", transform: TRANSFORM, fovY: 60, near: 0.1, far: 100,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
      }])],
      ["bare", stage("bare", [])],
    ]),
    clips: new Map([["run", { id: "run", duration: 1, channels: [], sample: (): number[][] => [] }],
      ["blink", { id: "blink", duration: 1 / 24, channels: [], sample: (time: number): number[][] => [[time]] }]]),
  };
  const shots: IGltfShotSource[] = settleGltfShots([{
    start: 0, end: 3, scene,
    binding: { origin: 0, shot: "one", clip: "run", camera: "eye", aspectRatio: 2, topology: "constant", ...change },
  }], { numerator: 24, denominator: 1 }, errors, catalog);
  assert.equal(shots.length, 1);
  return {
    shot: shots[0]!, catalog,
    told: errors.map(({ kind, value }: IAutoMovieExportError): [string, string | number | null] => [kind, value]),
  };
}

describe("settleGltfShots", (): void => {
  test("keeps a sound binding on the clock of its opening", (): void => {
    const { shot, told } = settle({ rate: 2, sourceStartSeconds: 0.5 });
    assert.deepEqual(told, []);
    assert.equal(shot.begin, 0);
    assert.ok(Math.abs(shot.last - 2 / 24) <= Number.EPSILON);
    const { binding } = shot.segment;
    assert.deepEqual([binding.origin, binding.camera, binding.aspectRatio, binding.clip, binding.rate, binding.sourceStartSeconds],
      [0, "eye", 2, "run", 2, 0.5]);
  });

  const cases: [string, Partial<IAutoMovieExportSource.IShot>, string, string, Partial<IAutoMovieExportSource.IShot>][] = [
    ["a stage camera that the shot does not name", { camera: null }, "stage", "binding", { camera: "eye" }],
    ["a camera of a stage without one", {}, "bare", "binding", { camera: null }],
    ["a viewport without width", { aspectRatio: 0 }, "stage", "binding", { aspectRatio: 16 / 9 }],
    ["an opening outside the segment", { origin: 2 }, "stage", "binding", { origin: 0 }],
    ["a missing clip", { clip: "walk" }, "stage", "binding", { clip: null }],
    ["a source clock that runs backwards", { rate: -1, sourceStartSeconds: 4 }, "stage", "interval", { rate: 1, sourceStartSeconds: 0 }],
    ["a shot without a name", { shot: "" }, "stage", "identity", { shot: "" }],
    ["a changing surface", { topology: "changing" }, "stage", "binding", { topology: "constant" }],
  ];
  test.each(cases)("tells %s and writes the nearest usable binding", (_label, change, scene, kind, expected): void => {
    const { shot, told } = settle(change, scene);
    assert.deepEqual(told, [[kind, 0]]);
    for (const [key, value] of Object.entries(expected))
      assert.equal(Reflect.get(shot.segment.binding, key), value, key);
  });

  test("prolongs a clip that ends inside the shot by its last value", (): void => {
    const { shot, told, catalog } = settle({ clip: "blink" });
    assert.deepEqual(told, [["interval", 0]]);
    assert.equal(shot.segment.binding.clip, "blink");
    const held: IAutoMovieExportSource.IClip = catalog.clips.get("blink")!;
    assert.equal(held.duration, shot.last);
    assert.deepEqual(held.sample!(shot.last, "at"), [[1 / 24]]);
  });
});
