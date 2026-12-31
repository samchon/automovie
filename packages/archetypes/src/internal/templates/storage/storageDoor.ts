import type { IStorageDoorInput } from "./IStorageDoorInput";
import type { IStorageMember } from "./IStorageMember";
import { storageBarPull } from "./storageBarPull";
import { storageBlock } from "./storageBlock";
import { storageFacing } from "./storageFacing";
import { storageMinus } from "./storageMinus";
import { storagePlus } from "./storagePlus";
import { storageTimes } from "./storageTimes";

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
