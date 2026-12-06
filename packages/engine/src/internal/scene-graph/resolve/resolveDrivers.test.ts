import type {
  IAutoMovieAimDriver,
  IAutoMovieChannel,
  IAutoMovieCopyDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieNode,
  IAutoMovieSampledChannel,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { resolveDrivers } from "./resolveDrivers";

const aim: IAutoMovieAimDriver = {
  type: "aim",
  owner: "o",
  target: "t",
  aimAxis: { x: 0, y: 0, z: -1 },
  upAxis: { x: 0, y: 1, z: 0 },
  worldUp: { x: 0, y: 1, z: 0 },
  influence: 1,
};

describe("resolveDrivers", () => {
  test("applies value drivers in dependency order and returns the rest in input order", () => {
    // /x = 1 maps to /y = 2, which maps to /z = 4; /y = 2 also maps to /w = 1.
    const xy = driven("/x", "/y", 1, 2);
    const yz = driven("/y", "/z", 2, 4);
    const yw = driven("/y", "/w", 2, 1);
    const sampled = new Map([["ptr:/x", { channel: scalar("/x"), value: [1] }]]);
    const deferred = resolveDrivers([yz, aim, yw, xy, aim], sampled, new Map());
    assert.deepEqual(
      ["/y", "/z", "/w"].map((pointer) => sampled.get(`ptr:${pointer}`)?.value),
      [[2], [4], [1]],
    );
    assert.deepEqual(deferred, [aim, aim]);
  });

  test("copies translation through a chain given in reverse", () => {
    const sampled = new Map<string, IAutoMovieSampledChannel>();
    resolveDrivers([copy("c", "a", { translation: true }), copy("a", "b", { translation: true })], sampled, nodes());
    assert.deepEqual(sampled.get("node:c:translation")?.value, [2, 4, 6]);
  });

  test("copies a half rotation along the shortest arc of an opposite-sign quaternion", () => {
    // (0, 0, -s, -s) is the quarter turn about +Z, so half of it is an eighth turn.
    const s = Math.SQRT1_2;
    const turn: IAutoMovieChannel = { kind: "node", node: "b", path: "rotation" };
    const sampled = new Map([["node:b:rotation", { channel: turn, value: [0, 0, -s, -s] }]]);
    resolveDrivers([copy("a", "b", { rotation: true, influence: 0.5 })], sampled, nodes());
    const value = sampled.get("node:a:rotation")!.value;
    const expected = [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)];
    expected.forEach((component, i) => assert.ok(Math.abs(value[i]! - component) < 1e-12));
  });

  test("refuses cycles before applying any driver", () => {
    const sampled = new Map([["ptr:/x", { channel: scalar("/x"), value: [1] }]]);
    assert.throws(
      () => resolveDrivers([driven("/x", "/y", 1, 1), driven("/a", "/b", 1, 1), driven("/b", "/a", 1, 1)], sampled, new Map()),
      /driver dependency cycle/,
    );
    assert.deepEqual([...sampled.keys()], ["ptr:/x"]);
  });
});

function scalar(pointer: string): IAutoMovieChannel {
  return { kind: "pointer", pointer, valueType: "scalar" };
}

function driven(source: string, output: string, from: number, to: number): IAutoMovieDrivenDriver {
  return {
    type: "driven",
    source: scalar(source),
    output: scalar(output),
    inRange: { from: 0, to: from },
    outRange: { from: 0, to },
  };
}

function copy(
  owner: string,
  source: string,
  change: Partial<IAutoMovieCopyDriver>,
): IAutoMovieCopyDriver {
  return {
    type: "copy",
    owner,
    source,
    translation: false,
    rotation: false,
    scale: false,
    influence: 1,
    ...change,
  };
}

function nodes(): Map<string, IAutoMovieNode> {
  return new Map(
    ([["a", 0, 0, 0], ["b", 2, 4, 6], ["c", 0, 0, 0]] as const).map(([id, x, y, z]) => [
      id,
      {
        id,
        name: null,
        parent: null,
        kind: "group",
        transform: {
          translation: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        mesh: null,
        camera: null,
        light: null,
        skin: null,
      },
    ]),
  );
}
