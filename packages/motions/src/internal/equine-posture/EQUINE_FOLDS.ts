/**
 * Each raised limb's joint turns, degrees from the shoulder or hip down,
 * positive swinging the distal end back: authored.
 *
 * `fore` and `hind` hold a hoof up for a handler. `cowKick` swings a hind hoof
 * toward the belly at an insect (Przewalski's horse ethogram, BMC Zoology 2022,
 * Table 3). `tuckFore`, `tuckHind` and `kick` are the limbs of a school air: the
 * folded forelegs, the hind legs of a leap and their kick.
 */
export const EQUINE_FOLDS: Readonly<
  Record<
    "fore" | "hind" | "cowKick" | "tuckFore" | "tuckHind" | "kick",
    readonly [number, number, number, number]
  >
> = {
  fore: [25, 10, 95, 40],
  hind: [-20, 15, -50, 30],
  cowKick: [-45, 30, -60, 30],
  tuckFore: [-40, -10, 100, 20],
  tuckHind: [-25, 20, -60, 30],
  kick: [45, -10, 20, 10],
};
