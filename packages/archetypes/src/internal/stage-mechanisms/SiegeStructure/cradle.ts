import type { IBox } from "./IBox";

/**
 * One homothetic moving section keeps the existing authored cradle
 * proportions.
 */
export function cradle(
  height: number,
  long: number,
  radius: number,
): readonly IBox[] {
  const section: number = 2 * radius;
  const stock: number = section / 6;
  const socket: number = height + radius;
  return [
    {
      id: "pouch",
      size: { x: section, y: stock, z: section },
      at: { x: 0, y: socket - stock / 2, z: long },
    },
    ...([1, -1] as const).map(
      (sign: number): IBox => ({
        id: `pouch-${sign === 1 ? "left" : "right"}`,
        size: { x: stock, y: radius, z: section },
        at: {
          x: (sign * (section - stock)) / 2,
          y: socket + radius / 2,
          z: long,
        },
      }),
    ),
    {
      id: "pouch-back",
      size: { x: section - 2 * stock, y: radius, z: stock },
      at: { x: 0, y: socket + radius / 2, z: long - (section - stock) / 2 },
    },
  ];
}
