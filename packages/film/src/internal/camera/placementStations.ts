import type { IBinding } from "../binding/IBinding";

/** Every placement a camera law reads, in the order of time. */
export function placementStations(
  placement: IPlacement,
): readonly Exclude<IPlacement, { type: "move" | "keys" }>[] {
  if (placement.type === "move") return [placement.from, placement.to];
  if (placement.type === "keys")
    return placement.keys.map((key) => key.placement);
  return [placement];
}

type IPlacement = IBinding["shot"]["placement"];
