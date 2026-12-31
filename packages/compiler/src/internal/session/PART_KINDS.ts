import { createPartModelDrawnReader } from "./part-model/createPartModelDrawnReader";
import { createPartModelRigReader } from "./part-model/createPartModelRigReader";
import type { RegisteredKinds } from "./RegisteredKinds";

export const PART_KINDS = {
  "part-model": {
    durability: 2,
    diagnosticOrder: ["coats"],
    rows: {},
    bind: (open) => ({
      rig: createPartModelRigReader(open),
      drawn: createPartModelDrawnReader(open),
    }),
  },
} satisfies Partial<RegisteredKinds>;
