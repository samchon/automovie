import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import { selectHumanShape } from "./selectHumanShape";

const opening: IHumanSkinNode = {
  type: "difference",
  radius: 0,
  children: [
    { type: "union", radius: 1, children: ["carrier", "rim"] },
    { type: "pair", radius: 0, child: "hole" },
    "lining",
  ],
};

test("the inspection keeps a paired cutter and a lining in cutting order", (): void => {
  const selected: IHumanSkinNode = selectHumanShape(
    opening,
    new Set(["lining", "hole", "carrier"]),
  );
  assert.deepEqual(selected, {
    type: "difference",
    radius: 0,
    children: ["carrier", { type: "pair", radius: 0, child: "hole" }, "lining"],
  });
  assert.equal(selectHumanShape(opening, new Set(["rim"])), "rim");
});

test("an isolated cut never turns a detached cutter into a solid", (): void => {
  const cutters: Set<string> = new Set(["lining", "hole"]);
  assert.throws(() => selectHumanShape(opening, cutters), /No material remains/u);
  const assembly: IHumanSkinNode = {
    type: "union",
    radius: 1,
    children: ["neighbour", opening],
  };
  cutters.add("neighbour");
  assert.equal(selectHumanShape(assembly, cutters), "neighbour");
});

test("inspection rejects repeated names before it prunes the assembly", (): void => {
  assert.throws(() => selectHumanShape(opening, ["carrier", "rim", "rim"]), /Duplicate part: rim/u);
});
