import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { PRODUCT } from "../model-laws/PRODUCT";
import { SUM } from "../model-laws/SUM";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TRICK } from "./EQUINE_SADDLE_TRICK";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";

/**
 * A trick rider's fittings on the riding saddle: a tall horn over the pommel, a
 * handhold on each side of it, a foot strap hanging on each side for the drags
 * and a hippodrome strap across the seat that a standing rider's feet go under.
 */
export function declareEquineTrick({ d }: IEquineTackProps): IEquineTackForm {
  const { deck, gripRise } = EQUINE_SADDLE_TREE_STOCK;
  const { horn, strap, hippodrome } = EQUINE_SADDLE_TRICK;
  const sum = (a: number, b: number): number =>
    AutoMovieCoreModelCompiler.derive(SUM, { a, b });
  const halve = (a: number): number =>
    AutoMovieCoreModelCompiler.derive(HALF, { a });
  // Heights from the top of the back, lengths ahead of the saddle's middle.
  const top: number = deck;
  const pommel: number = halve(d.seatSize);
  const half: number = halve(EQUINE_SADDLE_SEAT_WIDTH);
  const crest: number = sum(top, gripRise);
  const hornTop: number = sum(crest, horn);
  const strapTop: number = halve(deck);
  const strapEnd: number = AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
    a: top,
    b: strap,
  });
  const hippodromeTop: number = sum(top, hippodrome);
  const leather = { color: "#4a3324", share: 0 } as const;
  const place = (x: number, y: number, z: number) =>
    placeEquineBack({ x, y, z });
  const hang = (sign: number, y: number) =>
    placeEquineBeside(placeEquineBack({ y, z: pommel }), sign, 0.03);
  return {
    parts: declareBars([
      {
        id: "horn",
        ...leather,
        radius: 0.015,
        from: place(0, crest, pommel),
        to: place(0, hornTop, pommel),
      },
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IBarRow => ({
          id: `strap-${side}`,
          ...leather,
          radius: 0.008,
          from: hang(sign, strapTop),
          to: hang(sign, strapEnd),
        }),
      ),
      {
        id: "hippodrome",
        ...leather,
        radius: 0.008,
        from: place(-half, hippodromeTop, 0),
        to: place(half, hippodromeTop, 0),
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
              at: place(
                AutoMovieCoreModelCompiler.derive(PRODUCT, { a: sign, b: half }),
                top,
                pommel,
              ),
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
        at: place(0, top, 0),
        width: EQUINE_SADDLE_SEAT_WIDTH,
        length: hippodrome,
      },
    ],
  };
}
