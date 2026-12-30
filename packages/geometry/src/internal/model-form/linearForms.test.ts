import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhysicalShapeSupport } from "../physical-shape-reads/preparePhysicalShapeSupport";
import { linearForms } from "./linearForms";

for (const rim of ["from", "to", "both"] as const)
  test(`a round strut trimmed at ${rim} touches the stated levels with its faceted solid`, () => {
    for (const rise of [-0.3, 0.3])
      for (const [x, z] of [[0.13, -0.21], [-0.13, -0.21], [0, 0]] as const) {
        const [form] = linearForms({
          type: "strut", radius: 0.025, rim,
          from: { part: null, offset: { y: 0.45 } },
          to: { part: null, offset: { x, y: 0.45 + rise, z } },
        });
        assert.ok(form?.solid?.kind === "hull");
        const support = preparePhysicalShapeSupport(form.solid);
        const pose = { position: form.frame.translation, rotation: form.frame.rotation };
        const sign = Math.sign(rise);
        const over = 0.025 * Math.hypot(x, z) / Math.hypot(x, rise, z);
        const start = support(pose, { x: 0, y: -sign, z: 0 });
        const end = support(pose, { x: 0, y: sign, z: 0 });
        const first = 0.45 - (rim === "to" ? sign * over : 0);
        const last = 0.45 + rise + (rim === "from" ? sign * over : 0);
        assert.ok(Math.abs(start.y - first) < 1e-14, `first rim at ${start.y} instead of ${first}`);
        assert.ok(Math.abs(end.y - last) < 1e-14, `last rim at ${end.y} instead of ${last}`);
      }
  });
