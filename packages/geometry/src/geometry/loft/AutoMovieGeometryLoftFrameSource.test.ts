import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryLoftFrameSource } from "./AutoMovieGeometryLoftFrameSource";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "./IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "./IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "./IAutoMovieViewAxisJet";

function makeFrame(y: number, xShift: number = 0): IAutoMovieLoftSectionFrame {
  return {
    origin: [xShift, y, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  };
}

function makeChain(stations: readonly number[], xSlope: number): IAutoMovieLoftChain {
  return {
    layers: stations.map((y: number) => ({
      y,
      frame: makeFrame(y, xSlope * y),
    })) as IAutoMovieLoftChain.ILayer[],
  } as IAutoMovieLoftChain;
}

describe("AutoMovieGeometryLoftFrameSource", (): void => {
  test("retains analytic axes, validates retained sources, reads actual jets and interpolates frames across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const chain: IAutoMovieLoftChain = makeChain([0, scale, 2 * scale], 0.25);
      const axis: IAutoMovieViewAxis.IAxis = {
        at: (y: number): IAutoMovieLoftSectionFrame => makeFrame(y, 0.5 * y),
        jet: (y: number): IAutoMovieViewAxisJet.IJet => ({
          value: makeFrame(y, 0.5 * y),
          first: { origin: [0.5, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
          second: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
        }),
      } as unknown as IAutoMovieViewAxis.IAxis;

      // retain attaches axis + derivatives onto every layer
      const retained: IAutoMovieLoftChain = AutoMovieGeometryLoftFrameSource.retain(chain, axis);
      assert.equal(retained.layers.length, 3);
      for (const layer of retained.layers) {
        const valid = AutoMovieGeometryLoftFrameSource.validate(layer);
        assert.equal(valid.success, true);
      }

      // actual reads common-source jet, or null on layer-defined span
      const midJet = AutoMovieGeometryLoftFrameSource.actual(
        retained.layers[0]!,
        retained.layers[1]!,
        0.5 * scale,
      );
      assert.equal(midJet.success, true);
      if (midJet.success) {
        assert.ok(midJet.value !== null);
        assert.ok(Math.abs(midJet.value!.value.origin[0] - 0.25 * scale) <= 1e-11 * scale);
      }
      const noSourceJet = AutoMovieGeometryLoftFrameSource.actual(
        chain.layers[0]!,
        chain.layers[1]!,
        0.5 * scale,
      );
      assert.equal(noSourceJet.success, true);
      if (noSourceJet.success) assert.equal(noSourceJet.value, null);

      // frame evaluates both retained analytic axis and layer-defined Hermite (bracketed & unbracketed)
      const fRetained = AutoMovieGeometryLoftFrameSource.frame(retained, 0.5 * scale, 0, 1);
      assert.equal(fRetained.success, true);
      if (fRetained.success) {
        assert.ok(Math.abs(fRetained.value.origin[0] - 0.25 * scale) <= 1e-11 * scale);
      }
      const fHermite = AutoMovieGeometryLoftFrameSource.frame(chain, 1.5 * scale);
      assert.equal(fHermite.success, true);
      if (fHermite.success) {
        assert.ok(Math.abs(fHermite.value.origin[0] - 0.375 * scale) <= 1e-10 * scale);
      }
    }

    // Refusals: tampered retained source fails validate; null-jet axis fails actual; out-of-range station fails frame
    const baseChain: IAutoMovieLoftChain = makeChain([0, 1], 0);
    const nullJetAxis: IAutoMovieViewAxis.IAxis = {
      at: (y: number): IAutoMovieLoftSectionFrame => makeFrame(y, 0),
      jet: (): null => null,
    } as unknown as IAutoMovieViewAxis.IAxis;
    const retainedNull = AutoMovieGeometryLoftFrameSource.retain(baseChain, nullJetAxis);
    const missingJet = AutoMovieGeometryLoftFrameSource.actual(
      retainedNull.layers[0]!,
      retainedNull.layers[1]!,
      0.5,
    );
    assert.equal(missingJet.success, false);

    const tampered: IAutoMovieLoftChain.ILayer = {
      ...retainedNull.layers[0]!,
      y: 99,
    };
    assert.equal(AutoMovieGeometryLoftFrameSource.validate(tampered).success, false);
    assert.equal(AutoMovieGeometryLoftFrameSource.frame(baseChain, 5).success, false);
  });
});
