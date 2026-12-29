import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeChain as Chain } from "./AutoMovieArchetypeChain";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const mount = { frame, accepts: "both" } as const;
const link = {
  part: A.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg: 0.1 },
    },
    ports: { base: mount, tip: { ...mount, frame: { ...frame, xyz: [0, 0, 0.1] } } },
  }),
  demand: { mount: "base" },
  joint: { type: "hinge", range: [-45, 45] },
  tip: "tip",
} as const;

test("each link keeps its own rest turn", () => {
  const limb = Chain.arm({
    base: "root", body: A.frame({ socket: mount }), socket: "socket",
    links: { first: link, second: link, third: link },
  });
  readPart(limb, (part) => {
    const tip = part.port("tip", { first: 30 }).at;
    assert.ok(Math.abs(tip[0] - 0.15) < 1e-9);
    assert.ok(Math.abs(tip[2] - 0.15 * Math.sqrt(3)) < 1e-9);
  });
});

test("eight keyed legs come from one definition", () => {
  for (const count of [4, 8]) {
    const keys = Array.from({ length: count }, (_, i) => "leg[" + i + "]");
    const { part, limbs } = Chain.bodyPlan({
      base: "torso", body: A.frame(Object.fromEntries(keys.map((key) => [key, mount]))),
      limb: link,
      places: Object.fromEntries(keys.map((key, index) => [key, {
        at: A.ref("torso", key), side: index % 2 ? "left" : "right", phase: index / count,
      }])),
    });
    assert.equal(part.uses["limb"]!.copies?.length, count);
    assert.equal(limbs["leg[3]"]!.phase, 3 / count);
    assert.ok(part.controls?.[limbs["leg[3]"]!.joint]);
    readPart(part, (body) => assert.ok(Math.abs(body.weigh().mass - 0.1 * count) < 1e-9));
  }
});
