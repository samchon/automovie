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

test("bind and propose require caller-declared rigs and expose no built-in subject table", (): void => {
  assert.equal("humanoid" in AutoMovieIngestJoints, false);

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

  // Empty caller conventions propose nothing (no hidden default body table).
  assert.deepEqual(
    AutoMovieIngestJoints.propose(craneNodes, {
      parents: craneRig.parents,
      main: craneRig.main,
      namings: [],
    }),
    [],
  );

  // Caller-declared multi-convention rig with custom prefix canonicalizer and fallback.
  type LimbJoint = "root" | "link1" | "link2" | "branchA" | "tipA";
  const callerPrefixTable: ReadonlyMap<string, LimbJoint> = new Map<string, LimbJoint>([
    ["root", "root"],
    ["link1", "link1"],
    ["link2", "link2"],
    ["brancha", "branchA"],
    ["tipa", "tipA"],
  ]);
  const callerRig: IAutoMovieJointRig<LimbJoint> = {
    parents: {
      root: null,
      link1: "root",
      link2: "link1",
      branchA: "root",
      tipA: "branchA",
    },
    main: new Set<LimbJoint>(["root", "link1", "branchA"]),
    canonicalize: (name: string): string =>
      name.toLowerCase().replace(/^rig:/u, "").replace(/[\s_.:|-]/gu, ""),
    namings: [
      {
        name: "complete-strict",
        complete: true,
        jointOf: (_name: string, canonical: string): LimbJoint | undefined =>
          canonical === "root" ? "root" : undefined,
      },
      {
        name: "caller-prefix",
        jointOf: (_name: string, canonical: string): LimbJoint | undefined =>
          callerPrefixTable.get(canonical),
      },
    ],
  };
  const joints: readonly (readonly [name: string, parent: string | null, joint: LimbJoint])[] = [
    ["rig:Root", null, "root"],
    ["rig:Link_1", "rig:Root", "link1"],
    ["rig:Link.2", "rig:Link_1", "link2"],
    ["rig:Branch-A", "rig:Root", "branchA"],
    ["rig:Tip A", "rig:Branch-A", "tipA"],
  ];
  const nodes: Parameters<typeof AutoMovieIngestJoints.propose>[0] = [
    ...STRANGERS.map((name: string, index: number) => ({ id: `stranger-${index}`, name, parent: null })),
    ...joints.map(([name, parent]) => ({ id: name, name, parent })),
  ];
  assert.deepEqual(
    new Map(AutoMovieIngestJoints.propose(nodes, callerRig).map(({ node, joint }): [string, string] => [node, joint])),
    new Map(joints.map(([name, , joint]): [string, string] => [name, joint])),
  );
});
