import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanResolveSwivel } from "./humanResolveSwivel";

describe("humanResolveSwivel", async () => {
  const average: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("formats a tab-separated swivel and strain table across named and grid places", () => {
    const table: string = humanResolveSwivel([{ name: "m-average", body: average }]);
    const lines: string[] = table.split("\n");
    assert.equal(lines[0], "place (swivel from hang, strain solved / hang)\tm-average");
    assert.ok(lines.length > 5);

    let solvedCount: number = 0;
    for (const line of lines.slice(1)) {
      const cols: string[] = line.split("\t");
      assert.equal(cols.length, 2);
      assert.ok(cols[0]!.length > 0);
      if (cols[1] !== "out of reach") {
        assert.match(cols[1]!, /^\d+ deg, \d+\.\d{3} \/ \d+\.\d{3}$/);
        ++solvedCount;
      }
    }
    assert.ok(solvedCount > 0);

    const empty: string[] = humanResolveSwivel([]).split("\n");
    assert.equal(empty[0], "place (swivel from hang, strain solved / hang)");
    assert.equal(empty.length, lines.length);
  });
});
