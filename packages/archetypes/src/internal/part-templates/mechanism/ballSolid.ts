import type { IPartSolid } from "./IPartSolid";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";

/** A ball about its middle, by its radius in metres. */
export function ballSolid(
  material: IPartSolid["material"],
  radius: PartMeasure,
  at: PartPoint,
  options: Pick<IPartSolid, "weight" | "copies"> = {},
): IPartSolid {
  return { ...options, material, at, shape: { type: "sphere", radius } };
}
