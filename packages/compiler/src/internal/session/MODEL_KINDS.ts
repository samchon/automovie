import { readModelDrawn } from "../rig-reading/readModelDrawn";
import { readModelRig } from "../rig-reading/readModelRig";
import { OPTION } from "./OPTION";
import type { RegisteredKinds } from "./RegisteredKinds";

export const MODEL_KINDS = {
  model: {
    durability: 2,
    rows: {
      parts: { type: "part", choice: OPTION },
      materials: null,
      images: null,
      mirrors: null,
      unknowns: null,
      joints: null,
      bends: null,
      formings: null,
      sites: null,
      lights: null,
      lines: null,
      fragments: null,
    },
    bind: () => ({ rig: readModelRig, drawn: readModelDrawn }),
  },
  "supplied-model": {
    space: "model",
    durability: 2,
    rows: { source: { rows: { model: { rows: { parts: { type: "part" } } } } } },
    bind: () => ({ rig: readModelRig, drawn: readModelDrawn }),
  },
} satisfies Partial<RegisteredKinds>;
