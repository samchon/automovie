import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanAssistedTransfer } from "@automovie/interface";

import { assistedTransferMutual } from "./assistedTransferMutual";

test("casts each role's body act with the other role's subject as its partner", () => {
  const params: IAutoMovieMotionHumanAssistedTransfer = {
    from: { prop: "bed", point: "edge" },
    to: { prop: "chair", point: "seat" },
    clasp: { x: 0, y: 1, z: 0.2 },
  };
  const cast = { helper: "nurse", helped: "patient" };
  assert.deepEqual(assistedTransferMutual.roles, ["helper", "helped"]);
  assert.deepEqual(assistedTransferMutual.act("helper", params, cast), {
    name: "assistedTransferBody",
    params: { ...params, role: "helper", partner: "patient" },
  });
  assert.deepEqual(assistedTransferMutual.act("helped", params, cast), {
    name: "assistedTransferBody",
    params: { ...params, role: "helped", partner: "nurse" },
  });
});
