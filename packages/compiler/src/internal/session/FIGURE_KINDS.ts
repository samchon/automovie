import { readProductRig } from "../rig-reading/readProductRig";
import type { RegisteredKinds } from "./RegisteredKinds";

export const FIGURE_KINDS = {
  human: {
    durability: 2,
    rows: { branches: null },
    bind: () => ({ rig: readProductRig }),
  },
  skin: {
    durability: 2,
    rows: {},
    bind: () => ({ rig: readProductRig, coverField: "human" }),
  },
} satisfies Partial<RegisteredKinds>;
