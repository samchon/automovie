import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import { listHumanCaptureMouthActions } from "./listHumanCaptureMouthActions";

test("the jaw opens by quarters of the person's own reach, measured or not", (): void => {
  for (const scale of [0.55, 1]) {
    const { skin }: { readonly skin: IAutoMovieHumanPreparedSkin } = prepareHumanSkinTube(false, scale);
    const maximum: number = 60 * scale;
    const phase: number = 0.04;
    const flexionLimit: number =
      (phase + 2 * Math.asin(Math.sqrt(maximum * maximum - 9) / 200)) * 180 / Math.PI;
    const travel: number = 200 * Math.sin(flexionLimit * Math.PI / 360);
    const jaws: readonly (readonly [IAutoMovieHumanPreparedSkin["jaw"], number])[] = [
      [skin.jaw, AutoMovieHumanJawPose.opening(skin, skin.skeleton.bones.find(({ bone }) => bone === "jaw")!.constraint!.flexion!.max)],
      [{
        type: "central-edge-ruler-v2", source: "measured", observation: "trial",
        maximum, flexionLimit, phase, minimumDistance: 3, diameter: 200,
        neutral: Math.hypot(3, 200 * Math.sin(phase / 2)),
        reach: 100, protrusion: 0, lateral: 0, left: 0, right: 0, travel,
      }, travel],
    ];
    for (const [jaw, widest] of jaws) {
      const asked = listHumanCaptureMouthActions({ skeleton: skin.skeleton, tongueMotions: skin.tongueMotions, jaw })
        .flatMap(({ jaw: request }) => request ? [request] : []);
      const openings: number[] = asked.flatMap(({ opening }) => opening === undefined ? [] : [opening]);
      assert.deepEqual(openings, [0, 0.25, 0.5, 0.75, 1].map((share) => share * widest));
      // A person who cannot glide or whose glide is unknown is not asked to.
      assert.equal(asked.some(({ protrusion }) => protrusion !== undefined), jaw.protrusion !== 0);
      assert.equal(asked.some(({ lateralExcursion }) => lateralExcursion !== undefined), jaw.lateral !== 0);
    }
  }
});
