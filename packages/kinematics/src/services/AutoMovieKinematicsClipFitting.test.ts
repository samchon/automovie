import type {
  IAutoMovieClip,
  IAutoMovieClipFit,
  IAutoMovieStagingValue,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsClipFitting } from "./AutoMovieKinematicsClipFitting";

describe("A recording on another body", (): void => {
  const turn = (degrees: number): readonly number[] => [Math.sin((degrees * Math.PI) / 360), 0, 0, Math.cos((degrees * Math.PI) / 360)];
  const rest = (z: number): IAutoMovieTransform => ({ translation: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
  const clip: IAutoMovieClip = {
    id: "arm", name: null, duration: 2, loop: "none",
    tracks: [
      { channel: { kind: "node", node: "upper", path: "rotation" }, times: [0, 1, 2], values: [...turn(0), ...turn(-30), ...turn(0)], interpolation: "linear" },
      { channel: { kind: "node", node: "lower", path: "rotation" }, times: [0, 2], values: [...turn(30), ...turn(60)], interpolation: "linear" },
      { channel: { kind: "node", node: "cap", path: "rotation" }, times: [0, 2], values: [...turn(0), ...turn(5)], interpolation: "linear" },
    ],
  };
  const pair = (from: string, to: string) => ({ from, to, align: "attitude" as const });
  const fit = (): IAutoMovieClipFit => {
    const rig = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING)).bodies.find((body) => body.id === "excavator")?.rig;
    assert.ok(rig);
    return acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip, rig, body: "excavator", from: { type: "instant", id: "start" },
      links: [
        { id: "chest", parent: null, rest: rest(0) }, { id: "upper", parent: "chest", rest: rest(0.2) },
        { id: "lower", parent: "upper", rest: rest(0.8) }, { id: "cap", parent: "chest", rest: rest(-0.2) },
      ],
      map: {
        place: { in: { type: "world" }, turn: { x: 0, y: 0, z: 0, w: 1 }, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        pairs: [pair("chest", "house"), pair("upper", "boom"), pair("lower", "stick")],
        chains: [], slides: [], channels: [], ends: [], contacts: [], scale: 6, pace: 1,
      },
      tolerance: { distance: 0.02, angle: 0.2, time: 0.001 },
    }));
  };

  test("its hinges have the recorded angles", (): void => {
    const { statements, start } = fit();
    const keys = statements.flatMap((statement) => (statement.type === "base" ? statement.keys : []));
    const middle = keys.find((key) => key.at.type === "instant" && key.at.offset === 1);
    const value = (values: readonly IAutoMovieStagingValue[] | undefined, of: string): number => Number(values?.find((one) => one.of === of)?.value);
    assert.ok(Math.abs(value(middle?.values, "boom") - -30) < 0.2);
    assert.ok(Math.abs(value(middle?.values, "stick") - 45) < 0.2);
    assert.ok(Math.abs(value(start.values, "stick") - 30) < 0.2);
  });

  test("what no entry names is reported, and what the rig cannot do is cut", (): void => {
    const { report } = fit();
    assert.deepEqual(report.omitted.map((one) => [one.node, one.reason]), [["cap", "unmapped"]]);
    assert.ok(report.error.angle <= 0.2);
    assert.equal(report.gravity, 6);
  });
});
