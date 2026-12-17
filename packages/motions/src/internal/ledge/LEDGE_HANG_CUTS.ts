import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

export const LEDGE_HANG_CUTS: ReturnType<typeof defineHumanCuts> = defineHumanCuts(
  {
    rows: [
      { target: "ledgeShimmy", window: { start: "hanging", end: 1 } },
      { target: "mantle", window: { start: "hanging", end: 1 } },
      { target: "climbUp", window: { start: "hanging", end: 1 } },
      { target: "dropDown", window: { start: "hanging", end: 1 } },
    ],
  },
);
