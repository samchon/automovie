import { BOAT_MODELS } from "./BOAT_MODELS";

export const BOAT_LAYUPS = {
  prospector16: "tuffStuffExpedition",
  discovery169: "polyethylene",
  spiritII: "superLite",
  minnesotaII: "superLite",
} as const satisfies { [K in keyof typeof BOAT_MODELS.canoe]: keyof (typeof BOAT_MODELS.canoe)[K]["layups"] };
