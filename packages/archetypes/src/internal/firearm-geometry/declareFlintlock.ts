import { combine } from "../model-laws/combine";
import { FIREARM_FLINTLOCK } from "../stage-mechanisms/FIREARM_FLINTLOCK";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A flintlock on the right of a gun's breech, the rear end of its part
 * `barrel`: the pan holding the priming by the touch hole, the frizzen standing
 * over it, and the cock, which rests forward with its jaw on the frizzen and is
 * drawn back by the thumb on its spur.
 */
export function declareFlintlock(): IFirearmMechanism<
  "cock" | "spur" | "frizzen" | "pan"
> {
  const { side, pan, frizzen, cock, rise, height, plate, depth, steel, jaw } =
    FIREARM_FLINTLOCK;
  const color: string = "#2c2f33";
  const hole = {
    part: "barrel",
    align: { y: "min" },
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  const pivot = { ...hole, offset: { x: -side, z: -cock } } as const;
  return {
    parts: [
      {
        id: "lock-plate",
        color,
        shape: {
          type: "box",
          width: plate,
          height,
          depth: combine([1, cock], [1, frizzen]),
        },
      },
      {
        id: "pan",
        color,
        shape: { type: "box", width: pan, height: depth, depth: pan },
      },
      {
        id: "frizzen",
        color,
        shape: { type: "box", width: pan, height, depth: steel },
      },
      {
        id: "cock",
        color,
        shape: {
          type: "strut",
          radius: jaw,
          from: pivot,
          to: { part: "frizzen", align: { y: "max" } },
        },
      },
      { id: "spur", color, shape: { type: "sphere", radius: jaw } },
    ],
    connections: [
      {
        parent: {
          ...hole,
          offset: { x: combine([-1, side], [-1, plate]), z: -cock },
        },
        child: { part: "lock-plate", align: { z: "min" } },
      },
      {
        parent: { ...hole, offset: { x: -side, y: rise, z: pan } },
        child: { part: "pan" },
      },
      {
        parent: { ...hole, offset: { x: -side, y: rise, z: frizzen } },
        child: { part: "frizzen", align: { y: "min" } },
      },
      {
        parent: { part: "frizzen", align: { y: "max" } },
        child: { part: "spur" },
      },
    ],
    joints: [
      {
        id: "frizzen",
        kind: "hinge",
        at: {
          part: "frizzen",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: FIREARM_FLINTLOCK.open,
        carries: ["frizzen"],
        rides: null,
      },
      {
        id: "cock",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: FIREARM_FLINTLOCK.full,
        carries: ["cock", "spur"],
      },
    ],
    sites: [
      {
        id: "pan",
        kind: "socket",
        at: {
          part: "pan",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        // The thumb takes the jaw's end, in line with the cock.
        id: "spur",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "spur",
          facing: {
            out: {
              x: 0,
              y: combine([1, rise], [1, height]),
              z: combine([1, frizzen], [1, cock]),
            },
          },
        },
        grip: "precision",
        aperture: combine([2, jaw]),
        length: combine([2, jaw]),
      },
    ],
  };
}
