import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { IFirearmFlintlock } from "../stage-mechanisms/IFirearmFlintlock";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * A flintlock on the right of a gun's breech, the rear end of its part
 * `barrel`: the pan holding the priming by the touch hole, the frizzen standing
 * over it, and the cock, which rests forward with its jaw on the frizzen and is
 * drawn back by the thumb on the spur behind the jaw. The sear catches it at
 * full cock until the gun's joint `trigger` lets it go.
 *
 * @param flintlock Its sizes.
 * @param color The color of its steel.
 * @param freed The last travel of `trigger` at which the sear holds.
 */
export function declareFlintlock<Dimension extends string = string>(
  flintlock: Readonly<IFirearmFlintlock>,
  color: string,
  freed: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IFirearmMechanism<"cock" | "spur" | "frizzen" | "pan", Dimension> {
  const { side, pan, frizzen, cock, rise, height } = flintlock;
  const { plate, depth, steel, jaw, spur, full, open } = flintlock;
  const hole = {
    part: "barrel",
    align: { y: "min" },
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  const head = { part: "cock", align: { y: "max" } } as const;
  const pivot = { ...hole, offset: { x: scaled<Dimension>(-1, side), z: scaled<Dimension>(-1, cock) } } as const;
  return {
    parts: [
      {
        id: "lock-plate",
        color,
        shape: {
          type: "box",
          width: plate,
          height,
          depth: sum<Dimension>(cock, frizzen),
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
      {
        id: "spur",
        color,
        shape: {
          type: "strut",
          radius: jaw,
          round: true,
          from: head,
          to: {
            ...head,
            axes: "model",
            offset: { y: spur.up, z: scaled<Dimension>(-1, spur.back) },
          },
        },
      },
    ],
    fits: [{ parts: ["cock", "spur", "frizzen", "lock-plate"], depth: jaw }],
    connections: [
      {
        parent: {
          ...hole,
          offset: { x: difference<Dimension>(scaled<Dimension>(-1, side), plate), z: scaled<Dimension>(-1, cock) },
        },
        child: { part: "lock-plate", align: { z: "min" } },
      },
      {
        parent: { ...hole, offset: { x: scaled<Dimension>(-1, side), y: rise, z: pan } },
        child: { part: "pan" },
      },
      {
        parent: { ...hole, offset: { x: scaled<Dimension>(-1, side), y: rise, z: frizzen } },
        child: { part: "frizzen", align: { y: "min" } },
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
        travel: open,
        carries: ["frizzen"],
        rides: null,
      },
      {
        id: "cock",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: full,
        carries: ["cock", "spur"],
      },
    ],
    sites: [
      {
        id: "pan",
        at: {
          part: "pan",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        // The thumb lies over the spur's end.
        id: "spur",
        symmetry: "none",
        at: {
          part: "spur",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: scaled<Dimension>(2, jaw),
        length: scaled<Dimension>(2, jaw),
      },
    ],
    rig: {
      couplings: [caughtUntil<Dimension>("cock", "trigger", freed, [full])],
    },
  };
}
