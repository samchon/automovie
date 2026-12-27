import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createTake } from "../../test/export/createTake";
import { packTrack } from "./packTrack";

describe("laying out the keys of a glTF channel", (): void => {
  test("tells a cubic that can fall to zero, and reads no rate outside the interval", (): void => {
    const calls: string[] = [];
    const { channels, told } = createTake({
      path: "scale", times: [0, 1], interpolation: "CUBICSPLINE",
      derivative: (time, side): number[] => {
        calls.push(String(time) + side);
        return [time ? 3 : 1, 0, 0];
      },
    }, [0, 1], (): number[] => [1, 1, 1]);
    assert.deepEqual(channels[0]!.values, [[0, 0, 0, 1, 1, 1, 1, 0, 0], [3, 0, 0, 1, 1, 1, 0, 0, 0]]);
    assert.deepEqual(told, [["interval", 1]]);
    assert.deepEqual(calls, ["0after", "1before"]);
  });

  test("tells a half turn, which has two shortest ways, and writes the sign of the nearer way", (): void => {
    const half = createTake({ path: "rotation", times: [0, 1], interpolation: "LINEAR" }, [0, 1],
      (time): number[] => time ? [0, 2, 0, 0] : [0, 0, 0, 1]);
    assert.deepEqual(half.channels[0]!.values, [[0, 0, 0, 1], [0, 1, 0, 0]]);
    assert.deepEqual(half.told, [["interval", 1]]);
    const near = createTake({ path: "rotation", times: [0, 1], interpolation: "LINEAR" }, [0, 1],
      (time): number[] => time ? [0, -0.6, 0, -0.8] : [0, 0, 0, 1]);
    assert.deepEqual(near.channels[0]!.values, [[0, 0, 0, 1], [-0, 0.6, -0, 0.8]]);
    assert.deepEqual(near.told, []);
  });

  test("tells a cubic turn that passes zero", (): void => {
    const { told } = createTake({
      path: "rotation", times: [0, 1], interpolation: "CUBICSPLINE", derivative: (): number[] => [0, 0, 0, 0],
    }, [0, 1], (time): number[] => [0, 0, 0, time ? -1 : 1]);
    assert.deepEqual(told, [["interval", 1]]);
  });

  test("writes keys and values that binary32 rounds, and tells those of a cubic or a step", (): void => {
    // 0.1 has no exact binary32 instant and no exact binary32 value.
    const cubic = createTake({
      path: "translation", times: [0, 0.1, 1], interpolation: "CUBICSPLINE", derivative: (): number[] => [0.5, 0, 0],
    }, [0, 0.1, 1], (time): number[] => [0.5 * time, 0, 0]);
    assert.deepEqual(cubic.channels[0]!.times, [0, 0.1, 1]);
    assert.deepEqual(cubic.told, [["interval", 0.1], ["loss", 0.1]]);
    const step = createTake({ path: "translation", times: [0, 0.1, 1], interpolation: "STEP" }, [0, 0.1, 1],
      (time): number[] => [time, 0, 0]);
    assert.deepEqual(step.told, [["interval", 0.1]]);
    const line = createTake({ path: "translation", times: [0, 0.1, 1], interpolation: "LINEAR" }, [0, 0.1, 1],
      (time): number[] => [time, 0, 0]);
    assert.deepEqual(line.told, []);
  });

  test("leaves out the later of two keys on one encoded instant", (): void => {
    const next: number = 1 + Number.EPSILON;
    const { channels, take, told } = createTake({ path: "translation", times: [0, 1, next, 2], interpolation: "LINEAR" },
      [0, 1, next, 2], (time): number[] => [time, 0, 0]);
    assert.deepEqual(channels[0]!.times, [0, 1, 2]);
    assert.deepEqual(take.tracks[0]!.law.times, [0, 1, 2]);
    assert.deepEqual(told, [["interval", next]]);
  });

  test("gives the two edges of a spot one clock and two addresses, and any other pointer its own", (): void => {
    const prefix: `/${string}` = "/extensions/KHR_lights_punctual/lights/0/spot/";
    const pack = (path: "coneAngle" | "intensity", pointer: `/${string}`, width: number): (readonly [string, readonly number[], unknown])[] => {
      const packed = packTrack({
        channel: { source: ["scene", "set", "light", "lamp"], path, times: [2, 3], interpolation: "LINEAR" },
        binding: { type: "pointer", pointer, entryId: "move", path: ["move", path] },
        keys: [2, 3], editorial: false,
        read: (time): Float64Array => Float64Array.of(time / 4, time / 8).subarray(0, width),
        rate: (): never => assert.fail("no rate of a line"),
        tell: (finding): never => assert.fail(finding.reason),
      });
      assert.ok(packed.type === "packed");
      return packed.channels.map((channel) => {
        assert.ok(channel.type === "pointer");
        return [channel.pointer, channel.times, channel.values];
      });
    };
    assert.deepEqual(pack("coneAngle", `${prefix}outerConeAngle`, 2), [
      [`${prefix}outerConeAngle`, [0, 1], [[0.5], [0.75]]],
      [`${prefix}innerConeAngle`, [0, 1], [[0.25], [0.375]]],
    ]);
    const strength: `/${string}` ="/materials/0/extensions/KHR_materials_emissive_strength/emissiveStrength";
    assert.deepEqual(pack("intensity", strength, 1), [[strength, [0, 1], [[0.5], [0.75]]]]);
  });
});
