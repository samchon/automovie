import type { IAutoMoviePartAxis, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import {
  type IStorageSite,
  type IStorageSolid,
  type StorageMaterial,
  type StorageMeasure,
  storageBarPull,
  storageBlock,
  storageFacing,
  storageMinus,
  storagePlus,
  storageTimes,
} from "./storageSolids";

export interface IStorageMember {
  readonly joint?: {
    readonly type: "hinge" | "slide";
    readonly frame: IAutoMoviePartPort["frame"];
    readonly range: Exclude<IAutoMoviePartAxis["range"], "endless">;
    readonly drive?: IAutoMoviePartAxis["drive"];
  };
  readonly solids: Readonly<Record<string, IStorageSolid>>;
  readonly sites?: Readonly<Record<string, IStorageSite>>;
}

export interface IStorageDoorInput {
  readonly memberName: string;
  readonly sign: 1 | -1;
  readonly edge: StorageMeasure;
  readonly width: StorageMeasure;
  readonly low: StorageMeasure;
  readonly high: StorageMeasure;
  readonly face: StorageMeasure;
  readonly leaf: StorageMeasure;
  readonly material: StorageMaterial;
  readonly swing: StorageMeasure;
  readonly pull: Readonly<{
    readonly name: string;
    readonly height: StorageMeasure;
    readonly inset: StorageMeasure;
    readonly length: StorageMeasure;
    readonly diameter: StorageMeasure;
    readonly clearance: StorageMeasure;
  }>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

/** A hinged leaf swinging out toward `+Z` with an upright bar pull near its free edge. */
export function storageDoor(door: IStorageDoorInput): IStorageMember {
  const { memberName, sign, edge, width, low, high, face, leaf, pull, drawings } = door;
  const free = storageMinus(edge, storageTimes(sign, width));
  const [west, east] = sign === 1 ? [free, edge] : [edge, free];
  const bar = storageBarPull(
    [storagePlus(free, storageTimes(sign, pull.inset)), pull.height, face],
    "y",
    pull,
    (key) => drawings?.[`${memberName}-${key}`],
  );
  return {
    joint: {
      type: "hinge",
      frame: storageFacing(
        [edge, pull.height, face],
        sign === 1 ? "+y" : "-y",
        sign === 1 ? "-x" : "+x",
      ),
      range: [0, door.swing],
    },
    solids: {
      leaf: storageBlock(
        door.material,
        [west, low, storageMinus(face, leaf)],
        [east, high, face],
        drawings?.[`${memberName}-leaf`],
      ),
      ...bar.solids,
    },
    sites: { [pull.name]: bar.site },
  };
}
