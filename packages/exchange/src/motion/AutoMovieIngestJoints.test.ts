import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieIngestJoints } from "./AutoMovieIngestJoints";
import type { IAutoMovieJointRig } from "./IAutoMovieJointRig";

/** Names that are no joint, above all those that a plain object answers. */
const STRANGERS: readonly string[] = ["constructor", "__proto__", "toString", "hasOwnProperty", "lamp", ""];

test("resolver requires caller aliases and never strips Mixamo prefixes globally", (): void => {
  const horse: (name: string) => string | undefined = AutoMovieIngestJoints.resolver(
    ["withers", "spine", "cannonLeft"],
    (name: string): string | undefined => (name === "T3" ? "withers" : undefined),
  );
  assert.deepEqual(
    ["T3", "Withers", "cannon_left", "mixamorig:Spine", "mixamorig:Spine1", ...STRANGERS].map(horse),
    ["withers", "withers", "cannonLeft", undefined, undefined, ...STRANGERS.map((): undefined => undefined)],
  );

  // A caller convention can supply its own prefix-stripping canonicalizer and aliases.
  const mixamoCanonical = (name: string): string =>
    name.toLowerCase().replace(/^mixamorig:?/u, "").replace(/[\s_.:|-]/gu, "");
  const mixamoAliases: ReadonlyMap<string, string> = new Map([
    ["leftupleg", "leftUpperLeg"],
    ["spine1", "chest"],
    ["righttoebase", "rightToes"],
  ]);
  const read: (name: string) => string | undefined = AutoMovieIngestJoints.resolver(
    ["leftUpperLeg", "spine", "chest", "rightToes"],
    (name: string): string | undefined => mixamoAliases.get(mixamoCanonical(name)),
    mixamoCanonical,
  );
  const names: readonly (readonly [string, string | undefined])[] = [
    ["mixamorig:LeftUpLeg", "leftUpperLeg"],
    ["MixamoRig: LEFT._Up-Leg", "leftUpperLeg"],
    ["Left Upper Leg", "leftUpperLeg"],
    ["Right|Toe:Base", "rightToes"],
    ["mixamorig:Spine", "spine"],
    ["mixamorig:Spine1", "chest"],
    ["mixamorig:Spine2", undefined],
    ["mixamorig:RightUpLeg", undefined],
    ...STRANGERS.map((name: string): [string, undefined] => [name, undefined]),
  ];
  for (const [name, joint] of names) assert.equal(read(name), joint, name);
});

test("bind and propose work on unrelated rigs as well as the humanoid rig", (): void => {
  const craneNodes: Parameters<typeof AutoMovieIngestJoints.propose>[0] = [
    { id: "n0", name: "BaseTurntable", parent: null },
    { id: "n1", name: "MainBoom", parent: "n0" },
    { id: "n2", name: "DipperStick", parent: "n1" },
  ];
  const bound = AutoMovieIngestJoints.bind(craneNodes, {
    name: "excavator",
    entries: [
      { from: "BaseTurntable", to: "slewing" },
      { from: "MainBoom", to: "boom" },
    ],
  });
  assert.deepEqual(bound.pairs, [
    { node: "n0", joint: "slewing" },
    { node: "n1", joint: "boom" },
  ]);
  assert.deepEqual(bound.unmapped, ["n2"]);

  const craneRig: IAutoMovieJointRig<"slewing" | "boom" | "stick"> = {
    parents: { slewing: null, boom: "slewing", stick: "boom" },
    main: new Set(["slewing", "boom"]),
    namings: [
      {
        name: "excavator",
        jointOf: (name: string): "slewing" | "boom" | "stick" | undefined =>
          name === "BaseTurntable"
            ? "slewing"
            : name === "MainBoom"
              ? "boom"
              : name === "DipperStick"
                ? "stick"
                : undefined,
      },
    ],
  };
  assert.deepEqual(AutoMovieIngestJoints.propose(craneNodes, craneRig), [
    { node: "n0", joint: "slewing" },
    { node: "n1", joint: "boom" },
    { node: "n2", joint: "stick" },
  ]);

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
