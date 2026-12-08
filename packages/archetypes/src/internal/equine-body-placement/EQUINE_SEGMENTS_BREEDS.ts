import type { IEquineSegmentsBreed } from "./IEquineSegmentsBreed";

/**
 * The breeds, each the mean of its rows: the Thoroughbred, against which the
 * horse's bone fractions were measured, the ponies, and the American Mammoth
 * Jackstock, the one donkey breed the rows measure in number (five; the two
 * Mediterranean Miniature Donkeys are recorded and not used), which stands
 * for the donkey. A digit is the pastern's mean plus the hoof's.
 */
export const EQUINE_SEGMENTS_BREEDS: Readonly<
  Record<
    | "thoroughbred"
    | "shetland"
    | "welshMountain"
    | "welshPony"
    | "dartmoor"
    | "connemara"
    | "mammothJackstock",
    IEquineSegmentsBreed
  >
> = {
  thoroughbred: {
    n: 256,
    withers: 161.4,
    girth: 192.5,
    back: 87.2,
    forearm: 45.4,
    foreCannon: 32.9,
    foreDigit: 11.9 + 8.5,
    gaskin: 58.2,
    hindCannon: 46.5,
    hindDigit: 12.2 + 8.7,
  },
  shetland: {
    n: 24,
    withers: 105.3,
    girth: 135.8,
    back: 58.8,
    forearm: 30.3,
    foreCannon: 19.7,
    foreDigit: 6.4 + 6.4,
    gaskin: 35.8,
    hindCannon: 29.1,
    hindDigit: 7.3 + 6.8,
  },
  welshMountain: {
    n: 7,
    withers: 121.6,
    girth: 151.6,
    back: 66.7,
    forearm: 33.7,
    foreCannon: 24.5,
    foreDigit: 8.6 + 7.6,
    gaskin: 41.0,
    hindCannon: 34.7,
    hindDigit: 8.4 + 7.5,
  },
  welshPony: {
    n: 20,
    withers: 130.7,
    girth: 168.1,
    back: 75.1,
    forearm: 37.5,
    foreCannon: 27.1,
    foreDigit: 8.2 + 7.3,
    gaskin: 48.9,
    hindCannon: 37.8,
    hindDigit: 8.2 + 7.4,
  },
  dartmoor: {
    n: 6,
    withers: 125.7,
    girth: 150.7,
    back: 74.7,
    forearm: 33.2,
    foreCannon: 24.6,
    foreDigit: 11.9 + 7.6,
    gaskin: 48.5,
    hindCannon: 34.6,
    hindDigit: 12.3 + 7.5,
  },
  connemara: {
    n: 33,
    withers: 146.0,
    girth: 180.9,
    back: 76.0,
    forearm: 39.2,
    foreCannon: 28.2,
    foreDigit: 9.5 + 8.9,
    gaskin: 51.8,
    hindCannon: 37.6,
    hindDigit: 9.6 + 9.7,
  },
  mammothJackstock: {
    n: 5,
    withers: 151.1,
    girth: 164.6,
    back: 94.0,
    forearm: 42.2,
    foreCannon: 31.2,
    foreDigit: 13.2 + 7.7,
    gaskin: 50.8,
    hindCannon: 43.9,
    hindDigit: 12.2 + 8.1,
  },
};
