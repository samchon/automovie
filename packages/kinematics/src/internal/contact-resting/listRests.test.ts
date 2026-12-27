import assert from "node:assert/strict";
import { test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { addressKey } from "../staging-reading/addressKey";
import { askHold } from "../statement-measuring/askHold";
import { holdRest } from "./holdRest";
import { keepRests } from "./keepRests";
import { listRests } from "./listRests";
import { readHold } from "./readHold";

test("a rest with its own moment leaves later keys intact in this leg and the next", () => {
  for (const at of [undefined, atMoment("begin")]) {
    const contact = meetAt("rests", spanOf(atMoment("begin"), atMoment("end")),
      onBody("cart", "top"), onBody("crate", "under"), {
        hold: {
          x: { type: "rested", at },
          y: { type: "held", value: { keys: [
            { at: atMoment("half"), value: 0.25 }, { at: atMoment("end"), value: 0.5 },
          ] } },
        },
      });
    withTimed(createDrive([contact]), (timed) => {
      const row = timed.staging.statements[4]!;
      const values = Float64Array.of(0.1, 0, 0, 0, 0, 0);
      const rests = new Map([[addressKey(row.address), { turned: [null, null] as const, values }]]);
      const next = keepRests(timed, { bodies: new Set(), finished: { rests } });
      const { seconds } = timed.schedule;
      for (const held of [holdRest(row, values), next.staging.statements[4]!]) {
        assert.ok(held.statement.type === "relation");
        assert.deepEqual(Array.from(held.moments, (moment) => seconds[moment]), [0, 4, 2, 4]);
        const ask = askHold(held, 4, held.statement.hold!, seconds, 2, "right", [])[1];
        assert.ok(ask?.type === "range");
        assert.equal(ask.least, 0.25);
        assert.deepEqual(readHold(next.staging, seconds, 4, null)?.bends, [0, 2, 4]);
      }
      assert.equal(row.moments.length, at ? 5 : 4);
    });
  }
});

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
