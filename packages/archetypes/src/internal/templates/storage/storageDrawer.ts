import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IStorageMember } from "./storageDoor";
import {
  type IStorageSolid,
  type StorageMaterial,
  type StorageMeasure,
  storageBarPull,
  storageBlock,
  storageBox,
  storageCase,
  storageFacing,
  storageMinus,
  storagePlus,
  storageTimes,
} from "./storageSolids";

export interface IStorageDrawerSize
  extends Readonly<
    Record<
      | "width"
      | "leaf"
      | "wall"
      | "reveal"
      | "boxRoom"
      | "rearGap"
      | "travel"
      | "slideSpace"
      | "slideHeight"
      | "slideMember"
      | "slideLength"
      | "pullLength"
      | "pullDiameter"
      | "pullClearance",
      StorageMeasure
    >
  > {}

export interface IStorageDrawerBay {
  readonly key: string;
  readonly material: StorageMaterial;
  readonly middle: StorageMeasure;
  readonly pitch: StorageMeasure;
  readonly inner: StorageMeasure;
  readonly back: StorageMeasure;
  readonly mouth: StorageMeasure;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

/** An open drawer box with a front and bar pull, on a three-member slide per side. */
export function storageDrawer(
  size: IStorageDrawerSize,
  bay: IStorageDrawerBay,
): Readonly<{
  tracks: Record<string, IStorageSolid>;
  members: Record<string, IStorageMember>;
}> {
  const { key, material, middle, pitch, inner, back, mouth, drawings } = bay;
  const face = storagePlus(mouth, size.leaf);
  const halfBox = storageMinus(storageTimes(0.5, inner), size.slideSpace);
  const halfHeight = storageMinus(storageTimes(0.5, pitch), size.boxRoom);
  const halfFront = storageMinus(storageTimes(0.5, size.width), size.reveal);
  const halfTall = storageMinus(storageTimes(0.5, pitch), size.reveal);

  const rail = (prefix: string, member: string, across: StorageMeasure): Record<string, IStorageSolid> => {
    const out: Record<string, IStorageSolid> = {};
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const name = `${prefix}${side}`;
      out[name] = storageBox(
        "steel",
        [size.slideMember, size.slideHeight, size.slideLength],
        [storageTimes(sign, across), middle, storageMinus(mouth, storageTimes(0.5, size.slideLength))],
        drawings?.[`${member}-${name}`],
      );
    }
    return out;
  };

  const drawerName = `drawer${key}`;
  const slideName = `slide${key}`;
  const bar = storageBarPull(
    [0, middle, face],
    "x",
    { length: size.pullLength, diameter: size.pullDiameter, clearance: size.pullClearance },
    (name) => drawings?.[`${drawerName}-${name}`],
  );

  return {
    tracks: rail(`track${key}`, "body", storageMinus(storageTimes(0.5, inner), storageTimes(0.5, size.slideMember))),
    members: {
      [drawerName]: {
        joint: {
          type: "slide",
          frame: storageFacing(
            [0, middle, storagePlus(face, storagePlus(size.pullClearance, storageTimes(0.5, size.pullDiameter)))],
            "+z",
          ),
          range: [0, size.travel],
        },
        solids: {
          ...storageCase(
            material,
            [storageTimes(-1, halfBox), storageMinus(middle, halfHeight), storagePlus(back, size.rearGap)],
            [halfBox, storagePlus(middle, halfHeight), mouth],
            size.wall,
            ["left", "right", "back", "bottom"],
            (side) => drawings?.[`${drawerName}-${side}`],
          ),
          ...rail("runner", drawerName, storagePlus(halfBox, storageTimes(0.5, size.slideMember))),
          front: storageBlock(
            material,
            [storageTimes(-1, halfFront), storageMinus(middle, halfTall), mouth],
            [halfFront, storagePlus(middle, halfTall), face],
            drawings?.[`${drawerName}-front`],
          ),
          ...bar.solids,
        },
        sites: { [`pull${key}`]: bar.site },
      },
      [slideName]: {
        joint: {
          type: "slide",
          frame: storageFacing([0, middle, mouth], "+z"),
          range: [0, storageTimes(0.5, size.travel)],
          drive: "follower",
        },
        solids: rail("member", slideName, storageMinus(storageTimes(0.5, inner), storageTimes(0.5, size.slideSpace))),
      },
    },
  };
}
