import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieIngestJoints } from "./AutoMovieIngestJoints";

/** Names that are no joint, above all those that a plain object answers. */
const STRANGERS: readonly string[] = ["constructor", "__proto__", "toString", "hasOwnProperty", "lamp", ""];

test("resolver reads a human name in any spelling and gives only what is asked for", (): void => {
  const read: (name: string) => string | undefined =
    AutoMovieIngestJoints.resolver(["leftUpperLeg", "spine", "chest", "rightToes"]);
  const names: readonly (readonly [string, string | undefined])[] = [
    ["mixamorig:LeftUpLeg", "leftUpperLeg"],
    ["MixamoRig: LEFT._Up-Leg", "leftUpperLeg"],
    ["Left Upper Leg", "leftUpperLeg"],
    ["Right|Toe:Base", "rightToes"],
    ["mixamorig:Spine", "spine"],
    ["mixamorig:Spine1", "chest"],
    // A known bone that nobody asked for.
    ["mixamorig:Spine2", undefined],
    ["mixamorig:RightUpLeg", undefined],
    ...STRANGERS.map((name: string): [string, undefined] => [name, undefined]),
  ];
  for (const [name, joint] of names) assert.equal(read(name), joint, name);
  // Another body brings its own names, and no human one is left.
  const horse: (name: string) => string | undefined = AutoMovieIngestJoints.resolver(
    ["withers", "spine"],
    (name: string): string | undefined => (name === "T3" ? "withers" : undefined),
  );
  assert.deepEqual(["T3", "Withers", "mixamorig:Spine1"].map(horse), ["withers", "withers", undefined]);
});

test("propose finds a person among names that are no joint", (): void => {
  const bones: readonly (readonly [name: string, parent: string | null, joint: string])[] = [
    ["mixamorig:Hips", null, "hips"],
    ["mixamorig:Spine", "mixamorig:Hips", "spine"],
    ["mixamorig:Spine1", "mixamorig:Spine", "chest"],
    ["mixamorig:LeftUpLeg", "mixamorig:Hips", "leftUpperLeg"],
    ["mixamorig:LeftLeg", "mixamorig:LeftUpLeg", "leftLowerLeg"],
  ];
  const nodes: Parameters<typeof AutoMovieIngestJoints.propose>[0] = [
    ...STRANGERS.map((name: string, index: number) => ({ id: `stranger-${index}`, name, parent: null })),
    ...bones.map(([name, parent]) => ({ id: name, name, parent })),
  ];
  assert.deepEqual(
    new Map(AutoMovieIngestJoints.propose(nodes, AutoMovieIngestJoints.humanoid).map(({ node, joint }): [string, string] => [node, joint])),
    new Map(bones.map(([name, , joint]): [string, string] => [name, joint])),
  );
});
