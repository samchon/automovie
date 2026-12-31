import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IStorageSite } from "./IStorageSite";
import type { IStorageSolid } from "./IStorageSolid";
import { STORAGE_ROD_FINISH } from "./STORAGE_ROD_FINISH";
import type { StorageDirection } from "./StorageDirection";
import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";
import type { StoragePoint } from "./StoragePoint";
import { originPort } from "./originPort";
import { storageFacing } from "./storageFacing";
import { storageMinus } from "./storageMinus";
import { storagePlus } from "./storagePlus";
import { storageTimes } from "./storageTimes";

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
