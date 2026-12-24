import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExpression } from "@automovie/interface";

import { prepareInterpolateExpression } from "./prepareInterpolateExpression";

const expand: ReturnType<typeof Rig.prepareExpression> = Rig.prepareExpression({}, Channels.HUMAN_FACE_SHAPES);

/** The face's channel weights over the segment, both ends included. */
function play(
  a: IAutoMovieExpression | null,
  b: IAutoMovieExpression | null,
  channel: string,
): number[] {
  const read: ReturnType<typeof prepareInterpolateExpression> = prepareInterpolateExpression(a, b);
  return Array.from({ length: 101 }, (_, i): number => expand(read(i / 100)).weights.get(channel) ?? 0);
}

function shown(expression: IAutoMovieExpression | null, channel: string): number {
  return expand(expression).weights.get(channel) ?? 0;
}

const happy: IAutoMovieExpression = { preset: "happy", intensity: 0.8, blendshapes: null };
const angry: IAutoMovieExpression = { preset: "angry", intensity: 0.5, blendshapes: null };
const surprised: IAutoMovieExpression = {
  preset: "surprised", intensity: 1, blendshapes: [{ channel: "jawOpen", weight: 0.2 }],
};

describe("prepareInterpolateExpression", () => {
  test("carries every channel in a line from the one face to the other", () => {
    const calm: IAutoMovieExpression = {
      preset: "neutral", intensity: 1, blendshapes: [{ channel: "jawOpen", weight: 0.6 }],
    };
    const faces: readonly (IAutoMovieExpression | null)[] = [happy, angry, surprised, calm, null];
    for (const a of faces) for (const b of faces)
      for (const channel of ["mouthSmileLeft", "browDownLeft", "browInnerUp", "jawOpen"]) {
        const [from, to] = [shown(a, channel), shown(b, channel)];
        for (const [i, weight] of play(a, b, channel).entries())
          assert.ok(
            nclose(weight, from + (to - from) * i / 100, 1e-12),
            `${a?.preset} to ${b?.preset}, ${channel} at ${i / 100}: ${weight}`,
          );
      }
  });

  test("starts an override from what its preset already shows on the channel", () => {
    const wide: IAutoMovieExpression = { ...surprised, blendshapes: null };
    const jaw: number[] = play(wide, surprised, "jawOpen");
    assert.ok(nclose(jaw[0]!, 0.75, 1e-12));
    assert.ok(nclose(jaw[50]!, (0.75 + 0.2) / 2, 1e-12));
    assert.ok(nclose(jaw[100]!, 0.2, 1e-12));
  });

  test("names the coming preset and the one it takes over from", () => {
    assert.deepEqual(prepareInterpolateExpression(happy, angry)(0.25), {
      preset: "angry", intensity: 0.125, leaving: { preset: "happy", intensity: 0.8 * 0.75 }, blendshapes: null,
    });
    assert.deepEqual(prepareInterpolateExpression(null, happy)(0.25), {
      preset: "happy", intensity: 0.2, blendshapes: null,
    });
  });

  test("leaves the expression unset when neither side has one", () => {
    assert.equal(prepareInterpolateExpression(null, null)(0.5), null);
  });
});
