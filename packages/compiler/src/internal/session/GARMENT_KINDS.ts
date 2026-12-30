import type { IRowChoice } from "../records/inputs/IRowChoice";
import { readDressingRig } from "../rig-reading/readDressingRig";
import { readGarmentRig } from "../rig-reading/readGarmentRig";
import type { RegisteredKinds } from "./RegisteredKinds";

const PRESENCE: IRowChoice = {
  field: "when",
  variable: "figure",
  admits: "positive",
};

export const GARMENT_KINDS = {
  garment: {
    durability: 2,
    rows: {
      figures: { type: "figure" },
      unknowns: { type: "unknown" },
      pieces: {
        type: "piece",
        rows: {
          points: { type: "point", choice: PRESENCE },
          runs: {
            type: "run",
            choice: PRESENCE,
            rows: { notches: { type: "notch" } },
          },
          innerDarts: { type: "inner-dart", choice: PRESENCE },
          openings: { type: "opening", choice: PRESENCE },
        },
      },
      seams: { type: "seam" },
      overlays: { type: "overlay", choice: PRESENCE },
      folds: { type: "fold", choice: PRESENCE },
      closures: { type: "closure" },
      sites: { type: "site", choice: PRESENCE },
      solids: { type: "solid", choice: PRESENCE },
    },
    bind: () => ({ rig: readGarmentRig }),
  },
  dressing: {
    durability: 2,
    rows: { layers: { type: "layer" } },
    bind: () => ({ rig: readDressingRig, wearerField: "wearer" }),
  },
} satisfies Partial<RegisteredKinds>;
