import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicsCache,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePhysicsCache } from "../../physics/AutoMovieEnginePhysicsCache";
import { decodePhysicalPlayback } from "./decodePhysicalPlayback";
import { encodePhysicalPlayback } from "./encodePhysicalPlayback";

describe("decodePhysicalPlayback", () => {
  const budget = { maximumBytes: 1_000_000, maximumFrames: 3, maximumSegments: 2 };

  it("admits an archive, returning an owned copy, its frozen header and the record offset", async () => {
    const source = await encodePhysicalPlayback(cache(), 1_000_000);
    const result = await decodePhysicalPlayback(source, IDENTITY, budget);
    assert.notEqual(result.bytes, source);
    assert.deepEqual([...result.bytes], [...source]);
    source[8] = 0;
    assert.notEqual(result.bytes[8], 0);
    assert.deepEqual(result.header.held, [{ segment: 1, from: 0, to: 2 }]);
    assert.ok(Object.isFrozen(result.header) && Object.isFrozen(result.header.segments[0]));
    assert.equal(result.offset % 8, 0);
    assert.equal(result.bytes.length, result.offset + 4 * 13 * 8 + 32);
  });

  it("refuses a malformed identity, a short archive and an oversized one", async () => {
    const source = await encodePhysicalPlayback(cache(), 1_000_000);
    for (const [bytes, identity, limits] of [
      [source, "sha256:abc", budget],
      [source.subarray(0, 39), IDENTITY, budget],
      [source, IDENTITY, { ...budget, maximumBytes: source.length - 1 }],
    ] as const)
      await assert.rejects(
        decodePhysicalPlayback(bytes, identity, limits),
        /Invalid physical playback archive or allocation budget/,
      );
  });

  it("refuses another magic and a damaged byte", async () => {
    const source = await encodePhysicalPlayback(cache(), 1_000_000);
    const foreign = source.slice();
    foreign[0] = 0;
    await assert.rejects(decodePhysicalPlayback(foreign, IDENTITY, budget), /Unknown physical playback archive format/);
    const damaged = source.slice();
    damaged[damaged.length - 40] = damaged[damaged.length - 40]! ^ 1;
    await assert.rejects(decodePhysicalPlayback(damaged, IDENTITY, budget), /Damaged physical playback archive/);
  });

  it("refuses a stale identity and a film past the frame or segment budget", async () => {
    const source = await encodePhysicalPlayback(cache(), 1_000_000);
    for (const [identity, limits] of [
      ["sha256:" + "1".repeat(64), budget],
      [IDENTITY, { ...budget, maximumFrames: 2 }],
      [IDENTITY, { ...budget, maximumSegments: 1 }],
    ] as const)
      await assert.rejects(
        decodePhysicalPlayback(source, identity, limits),
        /Incompatible or malformed physical playback metadata/,
      );
  });
});

/** Three frames at 2 Hz: the root moves, the tip holds its first record. */
function cache(): IAutoMoviePhysicsCache {
  function state(x: number, z: number = 0): IAutoMoviePhysicalSegmentState {
    return {
      position: { x, y: 2, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      velocity: { x: 0.5, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
  }
  function refuse(): never {
    throw new Error("Not read by the archive");
  }
  return {
    protocol: AutoMovieEnginePhysicsCache.protocol,
    identity: IDENTITY,
    rate: 2,
    end: 1,
    frames: [0, 1, 2].map((frame: number) => ({
      time: frame / 2,
      bodies: { ball: { root: state(frame), tip: state(-1) } },
    })),
    checkpoints: [],
    controllerCheckpoints: [],
    balanceCheckpoints: [],
    ownership: [
      { body: "ball", bone: "root", time: 0, kind: "dynamic" },
      { body: "ball", bone: "tip", time: 0, kind: "dynamic" },
    ],
    supportWrenches: [],
    recovery: {},
    contacts: [],
    impulses: [],
    at: refuse,
    ownershipAt: refuse,
  };
}

const IDENTITY: string = "sha256:" + "0".repeat(64);
