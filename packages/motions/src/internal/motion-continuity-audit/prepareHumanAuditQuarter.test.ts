import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import { prepareHumanAuditQuarter } from "./prepareHumanAuditQuarter";

describe("prepareHumanAuditQuarter", () => {
  test("ignores smooth cubic motion whose third displacement difference vanishes", () => {
    const hips: number = AutoMovieEngineBoneIndex.hips;
    const cubic = (t: number): IHumanAuditJointPoints => {
      const pts: IHumanAuditJointPoints = [];
      pts[hips] = { x: t * t * t, y: 0.9, z: 2 * t * t };
      return pts;
    };
    const quarter = prepareHumanAuditQuarter(cubic, 0.005);
    assert.deepEqual(quarter(0, 1, cubic(0), cubic(1), 0), {
      value: 0,
      time: 0,
      where: "none",
    });
  });

  test("locates a step discontinuity on the jumping bone and reports its step magnitude", () => {
    const hand: number = AutoMovieEngineBoneIndex.leftHand;
    const hips: number = AutoMovieEngineBoneIndex.hips;
    const stepped = (t: number): IHumanAuditJointPoints => {
      const pts: IHumanAuditJointPoints = [];
      pts[hips] = { x: 0, y: 0.9, z: 0.1 * t };
      pts[hand] = { x: t >= 0.37 ? 0.08 : 0, y: 1.1, z: 0 };
      return pts;
    };
    const quarter = prepareHumanAuditQuarter(stepped, 0.005);
    const result = quarter(0, 1, stepped(0), stepped(1), 0);
    assert.equal(result.where, "leftHand");
    assert.ok(nclose(result.value, 0.08, 1e-3));
    assert.ok(Math.abs(result.time - 0.37) < 0.01);
  });
});
