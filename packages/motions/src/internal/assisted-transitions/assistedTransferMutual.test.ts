import type { IAutoMovieMotionHumanAssistedTransfer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assistedTransferMutual } from "./assistedTransferMutual";

test("casts each role's body act with the other role's subject as its partner", () => {
  const params = { seat: "chair" } as unknown as IAutoMovieMotionHumanAssistedTransfer;
  const cast = { helper: "nurse", helped: "patient" };
  assert.deepEqual(assistedTransferMutual.roles, ["helper", "helped"]);
  assert.deepEqual(assistedTransferMutual.act("helper", params, cast), {
    name: "assistedTransferBody",
    params: { seat: "chair", role: "helper", partner: "patient" },
  });
  assert.deepEqual(assistedTransferMutual.act("helped", params, cast), {
    name: "assistedTransferBody",
    params: { seat: "chair", role: "helped", partner: "nurse" },
  });
});
