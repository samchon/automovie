import type { RegisteredKinds } from "./RegisteredKinds";

export const MOTION_KINDS = {
  rig: {
    durability: 2,
    rows: {
      links: null,
      joints: null,
      channels: null,
      couplings: null,
      shares: null,
      sites: null,
      ends: null,
      carriers: null,
      symmetries: null,
      loose: null,
      materials: null,
      relations: null,
      landmarks: { type: "landmarks" },
      sounds: null,
      habits: null,
    },
  },
  staging: { durability: 0, rows: { bodies: null, statements: null } },
} satisfies Partial<RegisteredKinds>;
