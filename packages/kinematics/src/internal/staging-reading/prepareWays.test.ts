import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { relateBodies } from "../test/relateBodies";
import type { IStatementSources } from "./IStatementSources";
import { numberUnknowns } from "./numberUnknowns";
import { prepareWays } from "./prepareWays";

/** One comparison of some links of the only body, with the world or among themselves. */
const compare = (links: readonly number[], world: boolean): Pick<IStatementSources, "compared" | "moved" | "lets"> => ({
  compared: [{ ends: links.map((link) => ({ body: 0, link, target: false })), unknowns: [], world }],
  moved: null,
  lets: "all",
});

for (const [name, rig] of Object.entries({ EXCAVATOR_RIG, FOUR_LEGGED_RIG })) {
  const { staging }: relateBodies.IRelated = relateBodies({ end: 1, bodies: [{ rig }], relations: [] });
  const { links, coordinates }: IAutoMovieResolvedRig = staging.bodies[0]!.rig;
  const last: number = links.length - 1;
  /** What moves a link against its parent, behind the number of the root. */
  const own: readonly number[] = Array.from({ length: links[last]!.count }, (_, slot) => links[last]!.first + slot)
    .filter((one) => coordinates[one]!.least !== coordinates[one]!.most)
    .map((one) => 1 + one);

  test(`${name}: only what moves two links against each other is read, and all of the way against the world`, (): void => {
    const ways = prepareWays(staging, numberUnknowns(staging), []);
    const parent: number = links[last]!.parent;
    assert.deepEqual([...ways(compare([last, parent], false)).reads].sort((a, b) => a - b), own);
    const { reads } = ways(compare([last, parent], true));
    assert.ok(reads.has(0) && own.every((one) => reads.has(one)));
    assert.equal(ways({ ...compare([last], true), lets: "none" }).may.size, 0);
  });

  test(`${name}: the way of a link is walked once, however many statements read it`, (): void => {
    let walks: number = 0;
    const counted: IAutoMovieResolvedStaging = {
      ...staging,
      bodies: staging.bodies.map((body) => ({ ...body, get rig(): IAutoMovieResolvedRig {
        ++walks;
        return body.rig;
      } })),
    };
    const ways = prepareWays(counted, numberUnknowns(staging), []);
    const first = ways(compare([last, 0], false));
    assert.equal(walks, 2);
    assert.deepEqual(ways(compare([last, 0], false)), first);
    ways(compare([last], true));
    assert.equal(walks, 2);
    ways(compare([links[last]!.parent, last], true));
    assert.equal(walks, links[last]!.parent === 0 ? 2 : 3);
  });
}

test("RD13: prepareWays indexes moved.ends once instead of scanning moved.ends per compared end", (): void => {
  const { staging }: relateBodies.IRelated = relateBodies({ end: 1, bodies: [{ rig: FOUR_LEGGED_RIG }], relations: [] });
  const ways = prepareWays(staging, numberUnknowns(staging), []);
  const linkCount: number = staging.bodies[0]!.rig.links.length;
  const ends = Array.from({ length: linkCount }, (_, link) => ({ body: 0, link, target: false }));
  let movedEndReads: number = 0;
  const movedEnds = Array.from({ length: linkCount }, (_, link) => ({
    get body(): number {
      ++movedEndReads;
      return 0;
    },
    link,
    target: false,
  }));
  const result = ways({
    compared: [{ ends, unknowns: [], world: true }],
    moved: { ends: movedEnds, unknowns: [], world: false },
    lets: "moved",
  });
  assert.ok(result.reads.size > 0);
  assert.deepEqual(result.may, result.reads);
  assert.equal(movedEndReads, linkCount);
});
