import type { AutoMovieArchetypeMotorcycle as Motorcycle } from "../../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * The lamps of a motorcycle or a scooter as solids: a head lamp in its shell, a tail lamp, and an
 * indicator at either side of both.
 *
 * @param lamps Their sizes.
 * @param front The middle of the shell's back.
 * @param rear The middle of the tail lamp's front.
 */
export function motorcycleLamps(
  lamps: Motorcycle.ILamps,
  front: PartPoint,
  rear: PartPoint,
): Readonly<Record<"front" | "rear", Readonly<Record<string, IPartSolid>>>> {
  const lamp = (size: readonly [number, number, number], at: PartPoint): IPartSolid =>
    boxSolid("abs", size, at, BY_VOLUME);
  const [, , shell] = lamps.shell;
  const middle: PartPoint = [front[0], front[1], plus(front[2], 0.5 * shell)];
  const lens: PartMeasure = plus(front[2], shell + 0.5 * lamps.head[2]);
  const tail: PartPoint = [rear[0], rear[1], minus(rear[2], 0.5 * lamps.tail[2])];
  const beside = (end: string, at: PartPoint, width: number): Record<string, IPartSolid> =>
    Object.fromEntries(
      ([["Left", 1], ["Right", -1]] as const).map(([side, sign]) => [
        `${end}Indicator${side}`,
        lamp(lamps.indicator, [
          plus(at[0], times(0.5 * sign, width + lamps.indicator[0])),
          at[1],
          at[2],
        ]),
      ]),
    );
  return {
    front: {
      headlampShell: lamp(lamps.shell, middle),
      headlamp: lamp(lamps.head, [front[0], front[1], lens]),
      ...beside("front", middle, lamps.shell[0]),
    },
    rear: { tailLamp: lamp(lamps.tail, tail), ...beside("rear", tail, lamps.tail[0]) },
  };
}
