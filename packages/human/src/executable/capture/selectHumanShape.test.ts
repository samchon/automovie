import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ASSEMBLY } from "../../internal/profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import { humanSurfaceOwners } from "../../internal/skin-rig/humanSurfaceOwners";
import { HUMAN_SHAPE_REGIONS } from "./HUMAN_SHAPE_REGIONS";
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

test("the full drawing includes every signed bilateral operand and its registered owner", () => {
  const digits = ["thumb", "index", "middle", "ring", "pinky",
    "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"];
  const pairs = ["ear", "helix", "conchaBack", "noseWing", "noseRim", "lids", "scapula",
    "patella", "arm", "leg", "foot", ...digits.flatMap((name) => [name, name + "Nail"])];
  const cuts = ["earHollow", "concha", "earCanal", "nostril", "globe", "infrapatellarHollow"];
  const both = (name: string) => [name, name + ".right"];
  const tissue = ["trunk", "head", "nose", "noseTip", "columella", "lips", ...pairs.flatMap(both)];
  const removed = ["spinalGroove", "lipSlit", "mouth.sac", ...cuts.flatMap(both)];
  const read = (node: IHumanSkinNode, negative = false, suffix = ""): void => {
    if (typeof node === "string") {
      (negative ? consumed : supplied).add(node + suffix);
    } else if (node.type === "pair") {
      read(node.child, negative);
      read(node.child, negative, ".right");
    } else {
      // The pinna is also subtracted from the hollow. Its double
      // negation protects the same positive shell, never a new cutter.
      node.children.forEach((child, i) =>
        read(child, negative !== (node.type === "difference" && i > 0), suffix));
    }
  };
  const supplied = new Set<string>();
  const consumed = new Set<string>();
  const selected = selectHumanShape(HUMAN_SKIN_ASSEMBLY, HUMAN_SHAPE_REGIONS.shape!.parts);
  assert.deepEqual(selected, HUMAN_SKIN_ASSEMBLY);
  read(selected);
  assert.deepEqual(supplied, new Set(tissue));
  assert.deepEqual(consumed, new Set(removed));
  const parts = [...supplied, ...consumed];
  assert.equal(new Set(humanSurfaceOwners(parts)).size, parts.length);
  assert.deepEqual(new Set(HUMAN_SHAPE_REGIONS.shape!.parts),
    new Set(parts.filter((name) => !name.endsWith(".right"))));
});
