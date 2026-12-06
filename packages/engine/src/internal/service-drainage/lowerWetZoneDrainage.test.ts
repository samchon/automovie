import type { IAutoMovieFluidDomain, IAutoMovieServiceNetwork } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { lowerWetZoneDrainage } from "./lowerWetZoneDrainage";

// A 2 x 2 lattice of 1 m cells whose bed rises by 0.1 m per cell index.
const DOMAIN = {
  id: "floor",
  grid: { columns: 2, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  bed: [0, 0.1, 0.2, 0.3],
  sources: [{ id: "authored" }],
  drains: [],
} as unknown as IAutoMovieFluidDomain;
const network = (unit: string = "cubic-meter-per-second"): IAutoMovieServiceNetwork =>
  ({
    id: "n",
    systems: [
      { id: "cold", discipline: "plumbing", medium: "cold-water", unit },
      { id: "waste", discipline: "drainage", medium: "waste-water", unit: "cubic-meter-per-second" },
      { id: "power", discipline: "electrical", medium: "power", unit: "watt" },
    ],
    nodes: [
      {
        id: "basin",
        space: "bath",
        position: { x: 0.5, y: 0.8, z: 1.5 },
        ports: [
          { id: "basin-in", system: "cold", direction: "in", unit, demand: 0.002 },
          { id: "lamp", system: "power", direction: "in", unit: "watt", demand: 60 },
        ],
      },
      { id: "gully", space: "bath", position: { x: 1.5, y: 0, z: 1.5 }, ports: [{ id: "gully-out", system: "waste", direction: "out", demand: 0.003 }] },
      { id: "sink", space: "hall", position: { x: 0.5, y: 0, z: 0.5 }, ports: [{ id: "sink-in", system: "cold", direction: "in", unit, demand: 0.001 }] },
    ],
    zones: [{ id: "z", space: "bath", drains: ["gully"] }],
  }) as unknown as IAutoMovieServiceNetwork;

void test("adds the zone's plumbing inlets as sources and its drains' waste outlets at the bed", (): void => {
  const lowered: IAutoMovieFluidDomain = lowerWetZoneDrainage({ network: network(), domain: DOMAIN, zone: "z" });
  assert.deepEqual(lowered.sources, [
    { id: "authored" },
    { id: "z/basin-in", column: 0, row: 1, flowRate: 0.002, start: 0, end: null },
  ]);
  assert.deepEqual(lowered.drains, [{ id: "z/gully-out", column: 1, row: 1, flowRate: 0.003, sillLevel: 0.3, start: 0, end: null }]);
  assert.deepEqual(DOMAIN.drains, []);
});

void test("refuses an unknown zone, a non-volumetric inlet and an undeclared drain", (): void => {
  assert.throws(() => lowerWetZoneDrainage({ network: network(), domain: DOMAIN, zone: "q" }), /service network "n" has no wet zone "q"/);
  assert.throws(
    () => lowerWetZoneDrainage({ network: network("watt"), domain: DOMAIN, zone: "z" }),
    /wet zone "z" inlet "basin-in" requires cubic-meter-per-second demand/,
  );
  const missing: IAutoMovieServiceNetwork = { ...network(), zones: [{ id: "z", space: "bath", drains: ["ghost"] } as never] };
  assert.throws(
    () => lowerWetZoneDrainage({ network: missing, domain: DOMAIN, zone: "z" }),
    /wet zone "z" cites drain node "ghost", which the network does not declare/,
  );
});
