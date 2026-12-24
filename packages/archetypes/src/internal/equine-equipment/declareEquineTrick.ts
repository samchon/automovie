import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";

/**
 * A trick rider's fittings on the riding saddle: a tall horn over the pommel, a
 * handhold on each side of it, a foot strap hanging on each side for the drags
 * and a hippodrome strap across the seat that a standing rider's feet go under.
 *
 * @param seatSize The length of the saddle that they are fitted to, metres.
 * @param width The width of its pommel, which the holds and the hippodrome strap
 *   span, metres.
 */
export function declareEquineTrick(
  d: IEquineTackWearer,
  { horn, strap, hippodrome }: AutoMovieArchetypeEquine.ITrick,
  seatSize: number,
  width: number,
): IEquineTackForm {
  const { deck, gripRise, gripRadius } = d.fit.tree;
  const own = d.fit.trick;
  // Heights from the top of the back, lengths ahead of the saddle's middle.
  const top: number = deck;
  const pommel: number = seatSize / 2;
  const half: number = width / 2;
  const crest: number = top + gripRise;
  const hornTop: number = crest + horn;
  const strapTop: number = deck / 2;
  const strapEnd: number = top - strap;
  const hippodromeTop: number = top + hippodrome;
  const leather = { color: d.colors.saddle, share: 0 } as const;
  const place = (x: number, y: number, z: number) =>
    placeEquineBack(d.saddleBehind, { x, y, z });
  const hang = (sign: number, y: number) =>
    placeEquineBeside(
      placeEquineBack(d.saddleBehind, { y, z: pommel }),
      sign,
      own.clear,
    );
  return {
    parts: declareBars([
      {
        id: "horn",
        ...leather,
        radius: own.horn,
        from: place(0, crest, pommel),
        to: place(0, hornTop, pommel),
      },
      ...EQUINE_HARNESS_SIDES.map(
        ([side, sign]): IBarRow => ({
          id: `strap-${side}`,
          ...leather,
          radius: own.strap,
          from: hang(sign, strapTop),
          to: hang(sign, strapEnd),
        }),
      ),
      {
        id: "hippodrome",
        ...leather,
        radius: own.strap,
        from: place(-half, hippodromeTop, 0),
        to: place(half, hippodromeTop, 0),
      },
    ]),
    sites: [
      {
        id: "horn",
        symmetry: "round",
        at: { part: "horn", align: { y: "max" } },
        aperture: 2 * own.horn,
        length: own.hold,
      },
      ...EQUINE_HARNESS_SIDES.flatMap(
        ([side, sign]) =>
          [
            {
              id: `${side}Handhold`,
              symmetry: "none",
              at: place(
                sign * half,
                top,
                pommel,
              ),
              aperture: 2 * gripRadius,
              length: own.handhold,
            },
            {
              id: `${side}Strap`,
              at: { part: `strap-${side}`, align: { y: "max" }, ...UPRIGHT },
              width: own.loop,
              length: strap,
            },
          ] as const,
      ),
      {
        id: "hippodrome",
        at: place(0, top, 0),
        width,
        length: hippodrome,
      },
    ],
  };
}
