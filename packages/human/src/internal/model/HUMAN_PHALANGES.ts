import { HUMAN_FINGERS } from "./HUMAN_FINGERS";
import type { IHumanPhalanx } from "./IHumanPhalanx";

/** The bones of the fingers of both hands by their names. */
export const HUMAN_PHALANGES: ReadonlyMap<string, IHumanPhalanx> = new Map(
  (["left", "right"] as const).flatMap((side) =>
    HUMAN_FINGERS.flatMap(({ name, phalanges, rolled, spread }) =>
      phalanges.map((phalanx, index): [string, IHumanPhalanx] => {
        const bone = `${side}${name}${phalanx}` as IHumanPhalanx["bone"];
        return [
          bone,
          {
            bone,
            side,
            spread,
            rolled: rolled.includes(phalanx),
            last: index === phalanges.length - 1,
          },
        ];
      }),
    ),
  ),
);
