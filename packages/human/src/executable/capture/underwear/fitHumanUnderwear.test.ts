import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

test("an unmeasurable waist starts no placement in the supplied session", (): void => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (type === "execute" || type === "reuse") work.push(name);
    },
  });
  try {
    const { skin } = bindHumanTube(false);
    assert.throws(() => fitHumanUnderwear(skin, {
      top: "bra", bottom: "boxerBriefs", color: "#124155",
    }, compiler), /Cannot measure the wearer/u);
    assert.deepEqual(work, []);
  } finally {
    compiler.close();
  }
});
