import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinWeightBinding,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { prepareHumanSkinWeightEvaluator } from "./prepareHumanSkinWeightEvaluator";

test("menton-inion skull-base ramp keeps medial trapezius free of head weight and anterior chin fully on head", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> =
    createHumanSkinTubeFrames();
  const face = createHumanSkinTubeFace();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, face.mouth),
  );
  const evaluate = prepareHumanSkinWeightEvaluator(rig, face.mouth);
  const neck = rig.jointPositions.get("neck")!;
  const head = rig.jointPositions.get("head")!;
  const neckSpan: number = Math.max(0.05, head[1] - neck[1]);
  const headWeightOf = (b: IAutoMovieHumanSkinWeightBinding): number => {
    let total: number = 0;
    for (let k: number = 0; k < 4; ++k)
      if (b.joints[k] === "head" || b.joints[k] === "jaw")
        total += b.weights[k]!;
    return total;
  };

  // Medial trapezius at vNeck = 0.25 (x aligned with head axis): strictly 0 head weight.
  const trapezius: number = headWeightOf(
    evaluate("trunk", [head[0], neck[1] + 0.25 * neckSpan, 0.075]),
  );
  assert.equal(trapezius, 0, `expected 0 head weight on trapezius, got ${trapezius}`);

  // Upper lateral neck at vNeck = 0.60 (x aligned with head axis): ~50% head crossover.
  const midNeck: number = headWeightOf(
    evaluate("trunk", [head[0], neck[1] + 0.6 * neckSpan, 0.05]),
  );
  assert.ok(
    Math.abs(midNeck - 0.5) < 0.05,
    `expected ~0.5 head weight at upper lateral neck, got ${midNeck}`,
  );

  // Anterior chin (menton: +70 mm anterior of OC-C2, at ~0.53 * neckSpan): 100% head/jaw (0 neck drag).
  const chin: number = headWeightOf(
    evaluate("trunk", [head[0] + 0.07, neck[1] + 0.53 * neckSpan, 0]),
  );
  assert.ok(
    chin > 0.999,
    `expected full head/jaw weight (>0.999) at anterior chin, got ${chin}`,
  );
});
