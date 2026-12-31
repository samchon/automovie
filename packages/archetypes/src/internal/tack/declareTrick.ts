import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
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
  const pommel = MEASURE.times(0.5, seatSize);
  const half = MEASURE.times(0.5, width);
  const crest = MEASURE.plus(top, gripRise);
  const hornTop = MEASURE.plus(crest, horn);
  const strapTop = MEASURE.times(0.5, deck);
  const strapEnd = MEASURE.less(top, strap);
  const hippodromeTop = MEASURE.plus(top, hippodrome);
  const leather = { color: d.colors.saddle, share: 0 } as const;
  const place = (x: ITackForm.Bound<number>, y: ITackForm.Bound<number>, z: ITackForm.Bound<number>) =>
    placeTackBack({ x, y, z });
  const hang = (sign: number, y: ITackForm.Bound<number>) =>
    placeTackBeside(placeTackBack({ y, z: pommel }), sign, own.clear);
  return {
    parts: declareBars<string>([
      {
        id: "horn",
        ...leather,
        radius: own.horn,
        from: place(0, crest, pommel),
        to: place(0, hornTop, pommel),
      },
      ...HARNESS_SIDES.map(
        ([side, sign]): ITackForm.Bound<IBarRow> => ({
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
        from: place(MEASURE.times(-1, half), hippodromeTop, 0),
        to: place(half, hippodromeTop, 0),
      },
    ]),
    fits: [
      {
        parts: ["horn", "pommel", "saddle-pommel"],
        depth: larger(own.horn, gripRadius),
      },
    ],
    sites: [
      {
        id: "horn",
        symmetry: "round",
        at: { part: "horn", align: { y: "max" } },
        aperture: MEASURE.times(2, own.horn),
        length: own.hold,
      },
      ...HARNESS_SIDES.flatMap(
        ([side, sign]) =>
          [
            {
              id: `${side}Handhold`,
              symmetry: "none",
              at: place(
                MEASURE.times(sign, half),
                top,
                pommel,
              ),
              aperture: MEASURE.times(2, gripRadius),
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
