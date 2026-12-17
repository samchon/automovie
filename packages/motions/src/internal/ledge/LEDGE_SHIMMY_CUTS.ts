import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

export const LEDGE_SHIMMY_CUTS: ReturnType<typeof defineHumanCuts> = defineHumanCuts(
  {
    rows: [
      { target: "ledgeHang", window: { start: "arrived", end: 1 } },
      { target: "ledgeShimmy", window: { start: "arrived", end: 1 } },
      { target: "mantle", window: { start: "arrived", end: 1 } },
      { target: "climbUp", window: { start: "arrived", end: 1 } },
      { target: "dropDown", window: { start: "arrived", end: 1 } },
    ],
  },
);
