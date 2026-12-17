/**
 * Each raised limb's joint turns, degrees from the shoulder or hip down,
 * positive swinging the distal end back: authored.
 *
 * `fore` and `hind` hold a hoof up for a handler. `cowKick` swings a hind hoof
 * toward the belly at an insect (Przewalski's horse ethogram, BMC Zoology 2022,
 * Table 3).
 */
export const EQUINE_FOLDS: Readonly<
  Record<
    "fore" | "hind" | "cowKick",
    readonly [number, number, number, number]
  >
> = {
  fore: [25, 10, 95, 40],
  hind: [-20, 15, -50, 30],
  cowKick: [-45, 30, -60, 30],
};
