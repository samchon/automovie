import type { IFurnishBox } from "./IFurnishBox";

/**
 * A rectangle turned by whole quarters about `+Y`, where one takes `+Z` to `+X`.
 *
 * @param box The rectangle.
 * @param quarters Any whole number.
 */
export function turnFurnishBox(
  box: IFurnishBox,
  quarters: number,
): IFurnishBox {
  const { minX, maxX, minZ, maxZ } = box;
  switch (((quarters % 4) + 4) % 4) {
    case 1:
      return { minX: minZ, maxX: maxZ, minZ: -maxX, maxZ: -minX };
    case 2:
      return { minX: -maxX, maxX: -minX, minZ: -maxZ, maxZ: -minZ };
    case 3:
      return { minX: -maxZ, maxX: -minZ, minZ: minX, maxZ: maxX };
    default:
      return box;
  }
}
