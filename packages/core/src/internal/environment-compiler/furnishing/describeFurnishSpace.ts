import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import type { IFurnishPlaced } from "./IFurnishPlaced";

/** Name a free space with the piece that keeps it. */
export function describeFurnishSpace(
  { name }: IFurnishPlaced,
  space: IEnvironmentTaken,
): string {
  return `the free space "${space.name}" of "${name}"`;
}
