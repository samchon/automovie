import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryLoftReliefCompose as ReliefCompose } from "./AutoMovieGeometryLoftReliefCompose";
import type { IAutoMovieLoftRelief } from "./IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "./IAutoMovieLoftSurfaceJet";

function makeBump(
  axis: AutoMovieVector3Tuple,
  scale: number,
  turn?: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief {
  return {
    name: "bump",
    stations: { start: 10 * scale, end: 30 * scale },
    phases: { start: 0, end: 1 },
    axis,
    turn,
    rows: 7,
    columns: 7,
    heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
      index === 24 ? 9 * scale : 0,
    ),
  };
}

describe("AutoMovieGeometryLoftReliefCompose", (): void => {
  test("point, preparePointStation, phase and jet agree across axes, scales, turning directions and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const bumpX: IAutoMovieLoftRelief = makeBump([1, 0, 0], scale);
      const bumpZ: IAutoMovieLoftRelief = makeBump([0, 0, 1], scale, [0, 1, 0]);
      const reliefs: readonly IAutoMovieLoftRelief[] = [bumpX, bumpZ];

      assert.equal(ReliefCompose.preparePointStation([], 20 * scale), null);
      assert.equal(
        ReliefCompose.preparePointStation(reliefs, 5 * scale),
        null,
      );
      assert.equal(
        ReliefCompose.preparePointStation(reliefs, 35 * scale),
        null,
      );

      const prepared = ReliefCompose.preparePointStation(reliefs, 20 * scale);
      assert.ok(prepared !== null);

      for (const phaseAngle of [0.25, 0.5, 0.75, 2.0]) {
        const directP: AutoMovieVector3Tuple = [scale, -2 * scale, 3 * scale];
        const prepP: AutoMovieVector3Tuple = [...directP];
        const phaseVal: ReliefCompose.IPhaseValue = {
          p: [...directP],
          t: [0, 0, 0],
        };
        const jetVal: IAutoMovieLoftSurfaceJet = {
          p: [...directP],
          s: [0, 1, 0],
          t: [0, 0, 0],
          ss: [0, 0, 0],
          st: [0, 0, 0],
          tt: [0, 0, 0],
        };

        const rDirect = ReliefCompose.point(directP, reliefs, 20 * scale, phaseAngle);
        const rPrep = prepared(prepP, phaseAngle);
        const rPhase = ReliefCompose.phase(phaseVal, reliefs, 20 * scale, phaseAngle);
        const rJet = ReliefCompose.jet(jetVal, reliefs, 20 * scale, phaseAngle);
        assert.ok(rDirect.success && rPrep.success && rPhase.success && rJet.success);

        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Object.is(prepP[k], directP[k]));
          assert.ok(Math.abs(phaseVal.p[k]! - directP[k]!) <= 1e-12 * scale);
          assert.ok(Math.abs(jetVal.p[k]! - directP[k]!) <= 1e-12 * scale);
          assert.ok(Math.abs(jetVal.t[k]! - phaseVal.t[k]!) <= 1e-12 * scale);
        }
      }
    }

    const bump: IAutoMovieLoftRelief = makeBump([1, 0, 0], 1);
    const polePoint: AutoMovieVector3Tuple = [1, 2, 3];
    const poleRes = ReliefCompose.point(polePoint, [bump], 20, 0.5, true);
    assert.equal(poleRes.success, false);
    assert.deepEqual(polePoint, [1, 2, 3]);

    const polePhase: ReliefCompose.IPhaseValue = { p: [1, 2, 3], t: [0, 1, 0] };
    const polePhaseRes = ReliefCompose.phase(polePhase, [bump], 20, 0.5, true);
    assert.equal(polePhaseRes.success, false);
    assert.deepEqual(polePhase, { p: [1, 2, 3], t: [0, 1, 0] });

    const malformedBearing: IAutoMovieLoftRelief = {
      ...bump,
      bearing: { turn: new Array<number>(49).fill(0) },
    };
    const jetTarget: IAutoMovieLoftSurfaceJet = {
      p: [0, 0, 0],
      s: [0, 1, 0],
      t: [1, 0, 0],
      ss: [0, 0, 0],
      st: [0, 0, 0],
      tt: [0, 0, 0],
    };
    const badJet = ReliefCompose.jet(jetTarget, [malformedBearing], 20, 0.5);
    assert.equal(badJet.success, false);
    assert.deepEqual(jetTarget.p, [0, 0, 0]);
  });
});
