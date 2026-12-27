import assert from "node:assert/strict";
import { test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { holdRest } from "./holdRest";
import { listRests } from "./listRests";

test("a rest needs every chosen direction, including a zero offset", (): void => {
  const contact = meetAt("rests", spanOf(atMoment("begin"), atMoment("end")),
    onBody("cart", "top"), onBody("crate", "under"), {
      hold: { x: { type: "rested" }, z: { type: "rested" }, turnY: { type: "open" } },
    });
  withTimed(createDrive([contact]), ({ staging }) => {
    const one = staging.statements[4]!;
    assert.equal(listRests(staging, staging).size, 0);
    const settled = (x: number | null, z: number | null) => listRests(staging, {
      ...staging,
      statements: staging.statements.map((row) => {
        if (row !== one || row.statement.type !== "relation") return row;
        return {
          ...row,
          statement: {
            ...row.statement,
            hold: {
              ...row.statement.hold,
              x: x === null ? { type: "rested" as const } : { type: "held" as const, value: x },
              z: z === null ? { type: "rested" as const } : { type: "held" as const, value: z },
            },
          },
        };
      }),
    });
    assert.equal(settled(0, null).size, 0);
    assert.equal(settled(null, -0.01).size, 0);
    const chosen = settled(0, -0.01);
    assert.equal(chosen.size, 1);
    const values = [...chosen.values()][0]!.values;
    assert.ok(values);
    const { statement } = holdRest(one, values);
    assert.ok(statement.type === "relation");
    assert.deepEqual(statement.hold?.x, { type: "held", value: 0 });
    assert.deepEqual(statement.hold?.z, { type: "held", value: -0.01 });
    assert.deepEqual(statement.hold?.turnY, { type: "open" });
  });
});
