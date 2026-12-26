import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { placeTackBack } from "./placeTackBack";
import { placeTackBeside } from "./placeTackBeside";

/**
 * A trick rider's fittings on the riding saddle: a tall horn over the pommel, a
 * handhold on each side of it, a foot strap hanging on each side for the drags
 * and a hippodrome strap across the seat that a standing rider's feet go under.
 *
 * @param seatSize The length of the saddle that they are fitted to, metres.
 * @param width The width of its pommel, which the holds and the hippodrome strap
 *   span, metres.
 */
export function declareTrick(
  d: ITackWearer,
  { horn, strap, hippodrome }: AutoMovieArchetypeEquid.ITrick,
  seatSize: number,
  width: number,
): ITackForm {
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
    placeTackBack(d.saddleBehind, { x, y, z });
  const hang = (sign: number, y: number) =>
    placeTackBeside(
      placeTackBack(d.saddleBehind, { y, z: pommel }),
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
      ...HARNESS_SIDES.map(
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
    fits: [
      {
        parts: ["horn", "pommel", "saddle-pommel"],
        depth: Math.max(own.horn, gripRadius),
      },
    ],
    sites: [
      {
        id: "horn",
        symmetry: "round",
        at: { part: "horn", align: { y: "max" } },
        aperture: 2 * own.horn,
        length: own.hold,
      },
      ...HARNESS_SIDES.flatMap(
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
