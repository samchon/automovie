import assert from "node:assert/strict";
import { test } from "vitest";

import { sharedQuadrupedSites } from "./sharedQuadrupedSites";

for (const count of [8, 16])
  for (const cohorts of [1, 2, 4])
    test(`checks ${count} rig sites across ${cohorts} cohorts without pairwise searches`, () => {
      let reads = 0;
      const rows = Array.from({ length: cohorts }, (_, row) => ({
        sites: Array.from({ length: count }, (_, index) => ({
          get id() {
            ++reads;
            return `site${row % 2 ? count - index - 1 : index}`;
          },
        })),
      }));
      const shared = sharedQuadrupedSites(rows);
      assert.equal(shared.length, count);
      for (const [i, site] of shared.entries()) assert.equal(site, rows[0]!.sites[i]);
      assert.ok(reads <= (cohorts === 1 ? 0 : cohorts * count), `${reads} site reads`);
    });

test("keeps original order and duplicate sites but excludes equipment missing in one cohort", () => {
  const first = [{ id: "leftBit" }, { id: "rightBit" }, { id: "leftBit" }, { id: "leftRing" }];
  const rows = [
    { sites: first },
    { sites: [{ id: "leftRing" }, { id: "leftBit" }, { id: "leftBit" }] },
    { sites: [{ id: "rightBit" }, { id: "leftBit" }] },
  ];
  const shared = sharedQuadrupedSites(rows);
  assert.equal(shared.length, 2);
  assert.equal(shared[0], first[0]);
  assert.equal(shared[1], first[2]);
  assert.deepEqual(sharedQuadrupedSites([...rows, { sites: [] }]), []);
  assert.deepEqual(sharedQuadrupedSites([{ sites: [] }, ...rows]), []);
  const single = { sites: [first[0]!] };
  assert.deepEqual(sharedQuadrupedSites([single, ...rows]), single.sites);
  assert.deepEqual(sharedQuadrupedSites([single, { sites: [first[1]!] }]), []);
});
