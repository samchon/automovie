import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { composedTurn } from "../object-parts/composedTurn";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import type { ISiegeEngineSizes } from "./ISiegeEngineSizes";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/**
 * The cradle of a siege engine with its two cords, folded on the tip of the level arm or hung
 * beyond it, where the arm's tip has the hook too.
 *
 * @param colors Those of the cords with the cradle, and of the hook.
 */
export function siegePouch(
  size: ISiegeEngineSizes,
  colors: Readonly<Record<"cord" | "iron", string>>,
): {
  readonly pieces: Readonly<Record<string, IObjectPart.IPiece>>;
  readonly site: IObjectPart.ISite;
} {
  const { armLength: long, axleHeight, tip, pouchWidth: width, pouchWall: wall } = size;
  const hung: boolean = size.slingLength !== undefined;
  const on: string = hung ? "sling" : "arm";
  const leather = { matter: "leather", color: colors.cord, on } as const;
  const middle: Measure = plus(long, size.slingLength ?? 0);
  const floor: Measure = plus(axleHeight, tip);
  const top: Measure = plus(floor, wall);
  const side: Measure = times(0.5, less(width, wall));
  const lift: Measure = plus(top, times(0.5, size.pouchDepth));
  const half: Measure = times(0.5, width);
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    pieces: {
      pouch: boxPiece([width, wall, width], {
        ...leather,
        at: [0, plus(floor, times(0.5, wall)), middle],
      }),
      ...Object.fromEntries(
        sides.flatMap(([name, sign]): readonly (readonly [string, IObjectPart.IPiece])[] => [
          [
            `pouch-${name}`,
            boxPiece([wall, size.pouchDepth, width], {
              ...leather,
              at: [times(sign, side), lift, middle],
            }),
          ],
          [
            `sling-${name}`,
            rodBetween(
              size.cord,
              [times(sign, tip), axleHeight, long],
              [times(sign, half), top, hung ? less(middle, half) : middle],
              { matter: "fabric", color: colors.cord, drawn: true, on },
            ),
          ],
        ]),
      ),
      "pouch-back": boxPiece([less(width, times(2, wall)), size.pouchDepth, wall], {
        ...leather,
        at: [0, lift, less(middle, side)],
      }),
      ...(hung
        ? {
            // The loop of the sling slips off it as the arm comes up.
            hook: rodPiece(size.cord, size.hookLength, {
              matter: "iron",
              color: colors.iron,
              on: "arm",
              at: [
                0,
                plus(axleHeight, times(times(0.5, size.hookLength), sine(size.hookAngle))),
                plus(long, times(times(0.5, size.hookLength), cosine(size.hookAngle))),
              ],
              turn: composedTurn(tilted("x", -size.hookAngle), OBJECT_TURNS.Y_TO_POS_Z),
            }),
          }
        : {}),
    },
    site: {
      matter: "leather",
      on,
      at: [0, top, middle],
      surface: { type: "rectangle", width: less(width, times(2, wall)), depth: width },
    },
  };
}
