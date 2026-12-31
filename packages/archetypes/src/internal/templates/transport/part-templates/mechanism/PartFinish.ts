import type { IPartSolid } from "./IPartSolid";

/** What a solid weighs and how it looks, beside its shape and its material. */
export type PartFinish = Pick<IPartSolid, "weight" | "color" | "baseColor" | "opacity" | "roughness" | "emissive">;
