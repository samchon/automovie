import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceMedium, IAutoMovieServiceNode, IAutoMovieServiceSystem } from "@automovie/interface";

import { wastePortsOf } from "./wastePortsOf";

const SYSTEMS: ReadonlyMap<string, IAutoMovieServiceSystem> = new Map([
  ["waste", { id: "waste", medium: "sap", flow: "to-root" }],
  ["vent", { id: "vent", medium: "air", flow: "to-root" }],
  ["cold", { id: "cold", medium: "sap", flow: "from-root" }],
] as [string, IAutoMovieServiceSystem][]);
const MEDIA: IAutoMovieServiceMedium[] = [
  { id: "sap", units: ["cubic-meter-per-second"], liquid: true },
  { id: "air", units: ["cubic-meter-per-second"], liquid: false },
];

void test("keeps only outlet ports of a system that takes a liquid to its root", (): void => {
  const node = {
    ports: [
      { id: "a", system: "waste", direction: "out" },
      { id: "b", system: "waste", direction: "in" },
      { id: "c", system: "vent", direction: "out" },
      { id: "d", system: "cold", direction: "out" },
      { id: "e", system: "missing", direction: "out" },
    ],
  } as unknown as IAutoMovieServiceNode;
  assert.deepEqual(wastePortsOf(node, SYSTEMS, MEDIA), [node.ports[0]]);
});
