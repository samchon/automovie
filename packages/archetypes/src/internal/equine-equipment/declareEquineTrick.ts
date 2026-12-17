import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TRICK } from "./EQUINE_SADDLE_TRICK";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";

/**
 * A trick rider's fittings on the riding saddle: a tall horn over the pommel, a
 * handhold on each side of it, a foot strap hanging on each side for the drags
 * and a hippodrome strap across the seat that a standing rider's feet go under.
 */
export function declareEquineTrick({
  d,
  back,
  side: flank,
  saddle,
}: IEquineTackProps): IEquineTackForm {
  const { deck, gripRise } = EQUINE_SADDLE_TREE_STOCK;
  const { horn, strap, hippodrome } = EQUINE_SADDLE_TRICK;
  const top: number = back + deck;
  const pommel: number = saddle + d.seatSize / 2;
  const half: number = EQUINE_SADDLE_SEAT_WIDTH / 2;
  const leather = { color: "#4a3324", share: 0 } as const;
  const place = (x: number, y: number, z: number) => ({
    part: null,
    offset: { x, y, z },
  });
  return {
    parts: declareBars([
      {
        id: "horn",
        ...leather,
        radius: 0.015,
        from: place(0, top + gripRise, pommel),
        to: place(0, top + gripRise + horn, pommel),
      },
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IBarRow => ({
          id: `strap-${side}`,
          ...leather,
          radius: 0.008,
          from: place(sign * (flank + 0.03), top - deck / 2, pommel),
          to: place(sign * (flank + 0.03), top - strap, pommel),
        }),
      ),
      {
        id: "hippodrome",
        ...leather,
        radius: 0.008,
        from: place(-half, top + hippodrome, saddle),
        to: place(half, top + hippodrome, saddle),
      },
    ]),
    sites: [
      {
        id: "horn",
        kind: "handle",
        symmetry: "round",
        at: { part: "horn", align: { y: "max" } },
        grip: "power",
        aperture: 0.03,
        length: 0.08,
      },
      ...EQUINE_HARNESS_SIDES.flatMap(
        ([side, sign]) =>
          [
            {
              id: `${side}Handhold`,
              kind: "handle",
              symmetry: "none",
              at: place(sign * half, top, pommel),
              grip: "power",
              aperture: 0.03,
              length: 0.1,
            },
            {
              id: `${side}Strap`,
              kind: "stirrup",
              at: { part: `strap-${side}`, align: { y: "max" }, ...UPRIGHT },
              width: 0.1,
              length: strap,
            },
          ] as const,
      ),
      {
        id: "hippodrome",
        kind: "stirrup",
        at: place(0, top, saddle),
        width: EQUINE_SADDLE_SEAT_WIDTH,
        length: hippodrome,
      },
    ],
  };
}
