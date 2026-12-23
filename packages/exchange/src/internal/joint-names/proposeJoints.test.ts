import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieJointRig } from "../../motion/IAutoMovieJointRig";
import { proposeJoints } from "./proposeJoints";

type Joint = "chassis" | "boom" | "stick";

const DIGGER: IAutoMovieJointRig<Joint> = {
  parents: { chassis: null, boom: "chassis", stick: "boom" },
  main: new Set<Joint>(["boom"]),
  namings: [
    {
      name: "shop",
      jointOf: (name: string): Joint | undefined =>
        ({ body: "chassis", boom: "boom", arm: "stick" } as Record<string, Joint | undefined>)[name],
    },
  ],
};

test("proposeJoints pairs the joints of a digger and leaves a contested one out", (): void => {
  const nodes: { id: string; name: string | null; parent: string | null }[] = [
    { id: "a", name: "arm", parent: "b" },
    { id: "b", name: "boom", parent: "c" },
    { id: "c", name: "body", parent: null },
    { id: "d", name: null, parent: "c" },
  ];
  assert.deepEqual(proposeJoints(nodes, DIGGER), [
    { node: "a", joint: "stick" },
    { node: "b", joint: "boom" },
    { node: "c", joint: "chassis" },
  ]);
  assert.deepEqual(proposeJoints([...nodes, { id: "e", name: "arm", parent: "b" }], DIGGER), [
    { node: "b", joint: "boom" },
    { node: "c", joint: "chassis" },
  ]);
});
