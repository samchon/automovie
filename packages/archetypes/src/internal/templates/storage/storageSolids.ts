import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { STORAGE_BOARD_FINISH, STORAGE_ROD_FINISH } from "./storageFinishes";

export type StorageMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
export type StoragePoint = readonly [StorageMeasure, StorageMeasure, StorageMeasure];
export type StorageMaterial = "steel" | "birch";
export type StorageDirection = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";

export interface IStorageSolid {
  readonly leaf: IAutoMoviePartLeaf;
  readonly frame: IAutoMoviePartPort["frame"];
}

export interface IStorageSite {
  readonly site: NonNullable<IAutoMoviePartLeaf["sites"]>[string];
  readonly frame: IAutoMoviePartPort["frame"];
}

export const STORAGE_IDENTITY: IAutoMoviePartPort["frame"] =
  AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

const WAYS: Readonly<Record<StorageDirection, readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

export function storageFacing(
  xyz: StoragePoint,
  out: StorageDirection,
  along: StorageDirection = out === "+x" || out === "-x" ? "+z" : "+x",
): IAutoMoviePartPort["frame"] {
  return AutoMovieArchetypeLocalFrame.facing(xyz, WAYS[out], WAYS[along]);
}

export function storagePlus(...terms: readonly StorageMeasure[]): StorageMeasure {
  if (terms.length === 0) return 0;
  if (terms.length === 1) return terms[0]!;
  return AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
}

export function storageMinus(whole: StorageMeasure, ...parts: readonly StorageMeasure[]): StorageMeasure {
  return parts.reduce<StorageMeasure>(
    (left, right) => AutoMovieArchetypeMeasure.difference(left, right),
    whole,
  );
}

export function storageTimes(
  first: StorageMeasure,
  second: StorageMeasure,
  ...rest: readonly StorageMeasure[]
): StorageMeasure {
  return AutoMovieArchetypeMeasure.product([first, second, ...rest]);
}

export function storageRatio(part: StorageMeasure, whole: StorageMeasure): StorageMeasure {
  return AutoMovieArchetypeMeasure.ratio(part, whole);
}

export function storageLeast(left: StorageMeasure, right: StorageMeasure): StorageMeasure {
  return AutoMovieArchetypeMeasure.least([left, right]);
}

function originPort(): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(STORAGE_IDENTITY, "base");
}

/** A centred box solid in a member's common rest frame. */
export function storageBox(
  material: StorageMaterial,
  size: readonly [StorageMeasure, StorageMeasure, StorageMeasure],
  at: StoragePoint,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IStorageSolid {
  const [width, height, depth] = size;
  return {
    frame: AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]),
    leaf: AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        shape: { type: "box", width, height, depth },
      },
      ports: { origin: originPort() },
      drawing: drawing ?? STORAGE_BOARD_FINISH,
    }),
  };
}

/** A box solid specified by its lesser and greater opposite corners. */
export function storageBlock(
  material: StorageMaterial,
  low: StoragePoint,
  high: StoragePoint,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IStorageSolid {
  return storageBox(
    material,
    [
      storageMinus(high[0], low[0]),
      storageMinus(high[1], low[1]),
      storageMinus(high[2], low[2]),
    ],
    [
      storageTimes(0.5, storagePlus(low[0], high[0])),
      storageTimes(0.5, storagePlus(low[1], high[1])),
      storageTimes(0.5, storagePlus(low[2], high[2])),
    ],
    drawing,
  );
}

export type StorageCaseWall = "left" | "right" | "bottom" | "roof" | "back" | "front";

/** Boards of a hollow upright case, keyed by side name. */
export function storageCase(
  material: StorageMaterial,
  low: StoragePoint,
  high: StoragePoint,
  wall: StorageMeasure,
  walls: readonly StorageCaseWall[],
  drawingFor?: (side: StorageCaseWall) => IAutoMoviePartLeaf["drawing"] | undefined,
): Record<string, IStorageSolid> {
  const has = (side: StorageCaseWall): boolean => walls.includes(side);
  const [west, floor, rear] = low;
  const [east, top, fore] = high;
  const right: StorageMeasure = has("right") ? storagePlus(west, wall) : west;
  const left: StorageMeasure = has("left") ? storageMinus(east, wall) : east;
  const back: StorageMeasure = has("back") ? storagePlus(rear, wall) : rear;
  const front: StorageMeasure = has("front") ? storageMinus(fore, wall) : fore;
  const corners: Readonly<Record<StorageCaseWall, readonly [StoragePoint, StoragePoint]>> = {
    left: [[left, floor, rear], high],
    right: [low, [right, top, fore]],
    back: [[right, floor, rear], [left, top, back]],
    front: [[right, floor, front], [left, top, fore]],
    bottom: [[right, floor, back], [left, storagePlus(floor, wall), front]],
    roof: [[right, storageMinus(top, wall), back], [left, top, front]],
  };
  const solids: Record<string, IStorageSolid> = {};
  for (const side of walls)
    solids[side] = storageBlock(material, ...corners[side], drawingFor?.(side));
  return solids;
}

/** A straight solid round rod running from `at` along its facing `+Y` direction. */
function storageRod(
  material: StorageMaterial,
  radius: StorageMeasure,
  length: StorageMeasure,
  at: StoragePoint,
  out: StorageDirection,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IStorageSolid {
  return {
    frame: storageFacing(at, out),
    leaf: AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, inner: 0 },
            { y: length, outer: radius, inner: 0 },
          ],
        },
      },
      ports: { origin: originPort() },
      drawing: drawing ?? STORAGE_ROD_FINISH,
    }),
  };
}

/** A flat rectangular contact pad in the XZ plane of its outward frame. */
export function storagePad(
  size: readonly [width: StorageMeasure, depth: StorageMeasure],
  at: StoragePoint,
  out: StorageDirection,
): IStorageSite {
  const [width, depth] = size;
  const frame = storageFacing(at, out);
  return {
    frame,
    site: AutoMovieArchetypeContact.pad({ frame, width, depth }),
  };
}

/** A straight steel bar pull on two feet, with its grip site. */
export function storageBarPull(
  on: StoragePoint,
  along: "x" | "y",
  size: Readonly<{ length: StorageMeasure; diameter: StorageMeasure; clearance: StorageMeasure }>,
  drawingFor?: (key: string) => IAutoMoviePartLeaf["drawing"] | undefined,
): Readonly<{ solids: Record<string, IStorageSolid>; site: IStorageSite }> {
  const [x, y, z] = on;
  const radius = storageTimes(0.5, size.diameter);
  const stand = storagePlus(size.clearance, radius);
  const out = storagePlus(z, stand);
  const shifted = (shift: StorageMeasure, depth: StorageMeasure): StoragePoint =>
    along === "x" ? [storagePlus(x, shift), y, depth] : [x, storagePlus(y, shift), depth];
  const inset = storageTimes(0.5, storageMinus(size.length, size.diameter));
  const gripFrame = storageFacing([x, y, out], "+z", along === "x" ? "+x" : "+y");
  return {
    solids: {
      pull: storageRod(
        "steel",
        radius,
        size.length,
        shifted(storageTimes(-0.5, size.length), out),
        along === "x" ? "+x" : "+y",
        drawingFor?.("pull"),
      ),
      pullFoot1: storageRod(
        "steel",
        radius,
        stand,
        shifted(storageTimes(-1, inset), z),
        "+z",
        drawingFor?.("pullFoot1"),
      ),
      pullFoot2: storageRod(
        "steel",
        radius,
        stand,
        shifted(inset, z),
        "+z",
        drawingFor?.("pullFoot2"),
      ),
    },
    site: {
      frame: gripFrame,
      site: AutoMovieArchetypeContact.grip({
        frame: gripFrame,
        length: size.length,
        radius,
      }),
    },
  };
}

/** Four equal corner positions symmetric about X and Z at height `y`. */
export function storageCornerCopies(
  x: StorageMeasure,
  z: StorageMeasure,
  y: StorageMeasure,
): Readonly<Record<string, StoragePoint>> {
  return {
    frontLeft: [x, y, z],
    frontRight: [storageTimes(-1, x), y, z],
    rearLeft: [x, y, storageTimes(-1, z)],
    rearRight: [storageTimes(-1, x), y, storageTimes(-1, z)],
  };
}
