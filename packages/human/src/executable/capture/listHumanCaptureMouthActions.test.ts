import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { listHumanCaptureMouthActions } from "./listHumanCaptureMouthActions";

test("the jaw opens by quarters of the person's own reach", (): void => {
  for (const scale of [0.55, 1]) {
    const { skin }: { readonly skin: IAutoMovieHumanPreparedSkin } = prepareHumanSkinTube(false, scale);
    for (const jaw of [skin.jaw, { ...skin.jaw, protrusion: 0, lateral: 0 }]) {
      const asked = listHumanCaptureMouthActions({ skeleton: skin.skeleton, tongueMotions: skin.tongueMotions, jaw })
        .flatMap(({ jaw: request }) => request ? [request] : []);
      const openings: number[] = asked.flatMap(({ opening }) => opening === undefined ? [] : [opening]);
      assert.deepEqual(openings, [0, 0.25, 0.5, 0.75, 1].map((share) => share * jaw.travel));
      // A person whose jaw does not glide is not asked to.
      assert.equal(asked.some(({ protrusion }) => protrusion !== undefined), jaw.protrusion !== 0);
      assert.equal(asked.some(({ lateralExcursion }) => lateralExcursion !== undefined), jaw.lateral !== 0);
    }
  }
});
