import type { IAutoMovieServiceNetwork, IAutoMovieServiceSchematic } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceNetworkSchematic } from "./serviceNetworkSchematic";

const NETWORK = {
  id: "n",
  systems: [{ id: "w", discipline: "plumbing", medium: "cold-water", unit: "cubic-meter-per-second", flow: "from-root", root: "A" }],
  nodes: [
    { id: "A", kind: "source", state: null, position: { x: 0, y: 5, z: 0 }, ports: [{ id: "a-out", system: "w", direction: "out", demand: 0 }] },
    { id: "B", kind: "fixture", state: null, position: { x: 3, y: 5, z: 4 }, ports: [{ id: "b-in", system: "w", direction: "in", demand: 2 }] },
    { id: "C", kind: "fixture", state: null, position: { x: 9, y: 5, z: 9 }, ports: [{ id: "c-in", system: "w", direction: "in", demand: 1 }] },
    { id: "D", kind: "fixture", state: null, position: { x: 0, y: 0, z: 0 }, ports: [{ id: "d-in", system: "gas", direction: "in", demand: 7 }] },
  ],
  segments: [
    {
      id: "s",
      system: "w",
      from: "a-out",
      to: "b-in",
      route: [
        { x: 0, y: 5, z: 0 },
        { x: 3, y: 5, z: 4 },
      ],
    },
    { id: "g", system: "gas", from: "x", to: "d-in", route: [] },
  ],
} as unknown as IAutoMovieServiceNetwork;

void test("lays a system out in plan, with its run lengths, demand and unreached nodes", (): void => {
  const schematic: IAutoMovieServiceSchematic = serviceNetworkSchematic({ network: NETWORK, system: "w" });
  assert.deepEqual(schematic, {
    system: "w",
    discipline: "plumbing",
    medium: "cold-water",
    unit: "cubic-meter-per-second",
    root: "A",
    nodes: [
      { id: "A", kind: "source", x: 0, y: 0 },
      { id: "B", kind: "fixture", x: 3, y: 4 },
      { id: "C", kind: "fixture", x: 9, y: 9 },
    ],
    edges: [
      {
        id: "s",
        from: "A",
        to: "B",
        points: [
          { x: 0, y: 0 },
          { x: 3, y: 4 },
        ],
        length: 5,
      },
    ],
    totalLength: 5,
    totalDemand: 3,
    unreachable: ["C"],
  });
});

void test("refuses an unknown system", (): void => {
  assert.throws(() => serviceNetworkSchematic({ network: NETWORK, system: "x" }), /service network "n" has no system "x"/);
});
