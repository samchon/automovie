import assert from "node:assert/strict";
import { test } from "vitest";

import { listLinkParents } from "../skin-rig/listLinkParents";
import { carryHumanLinks } from "./carryHumanLinks";

test("the skin of a link without a bone counts for the bone that carries it", (): void => {
  const carriers: ReadonlyMap<string, string> = carryHumanLinks(listLinkParents({
    links: ["head", "jaw", "tongueBase", "tongueTip", "rightUpperLid"].map((id) => ({ id })),
    joints: [
      { parent: "head", child: "jaw" },
      { parent: "jaw", child: "tongueBase" },
      { parent: "tongueBase", child: "tongueTip" },
      { parent: "head", child: "rightUpperLid" },
    ],
  }));
  assert.deepEqual([...carriers], [
    ["head", "head"],
    ["jaw", "jaw"],
    ["tongueBase", "jaw"],
    ["tongueTip", "jaw"],
    ["rightUpperLid", "head"],
  ]);
});

test("a link without any bone above it counts for itself", (): void => {
  const parents: ReadonlyMap<string, string | null> = listLinkParents({
    links: [{ id: "stand" }, { id: "arm" }],
    joints: [{ parent: "stand", child: "arm" }],
  });
  assert.deepEqual([...parents], [["stand", null], ["arm", "stand"]]);
  assert.deepEqual([...carryHumanLinks(parents)], [["stand", "stand"], ["arm", "arm"]]);
});
