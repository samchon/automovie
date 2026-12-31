import type { IAutoMovieModelRig } from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartLight } from "../mechanism/IPartLight";
import type { IPartOutput } from "../mechanism/IPartOutput";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { vehicleLamps } from "./vehicleLamps";

/**
 * The lamps of a motorcycle or a scooter as solids with emissive lenses, a headlamp spot light,
 * and channels switching head, tail, brake and indicator lamps.
 *
 * @param lamps Their sizes, beam and lenses.
 * @param front The middle of the shell's back.
 * @param rear The middle of the tail lamp's front.
 * @param frontOn Member carrying the front lamp cluster (`"steering"` or `"body"`).
 */
export function motorcycleLamps(
  lamps: AutoMovieArchetypeMotorcycle.ILamps,
  front: PartPoint,
  rear: PartPoint,
  frontOn: "body" | "steering",
): Readonly<{
  front: Readonly<Record<string, IPartSolid>>;
  rear: Readonly<Record<string, IPartSolid>>;
  channels: NonNullable<IAutoMovieModelRig["channels"]>;
  lights: Readonly<Record<string, IPartLight>>;
  outputs: readonly IPartOutput[];
}> {
  const [, , shell] = lamps.shell;
  const middle: PartPoint = [front[0], front[1], plus(front[2], times(0.5, shell))];
  const lens: PartMeasure = plus(front[2], plus(shell, times(0.5, lamps.head[2])));
  const beamAt: PartPoint = [front[0], front[1], plus(front[2], plus(shell, lamps.head[2]))];
  const tail: PartPoint = [rear[0], rear[1], minus(rear[2], times(0.5, lamps.tail[2]))];

  const lit = vehicleLamps(lamps, {
    heads: [{ name: "headlamp", on: frontOn, solid: "headlamp", at: beamAt }],
    tails: [{ solid: "tailLamp" }],
    leftIndicators: [
      { on: frontOn, solid: "frontIndicatorLeft" },
      { solid: "rearIndicatorLeft" },
    ],
    rightIndicators: [
      { on: frontOn, solid: "frontIndicatorRight" },
      { solid: "rearIndicatorRight" },
    ],
  });

  const beside = (end: string, at: PartPoint, width: number): Record<string, IPartSolid> =>
    Object.fromEntries(
      ([["Left", 1], ["Right", -1]] as const).map(([side, sign]) => [
        `${end}Indicator${side}`,
        boxSolid(
          "abs",
          lamps.indicator,
          [plus(at[0], product(times(0.5, sign), plus(width, lamps.indicator[0]))), at[1], at[2]],
          lit.finish.indicator,
        ),
      ]),
    );
  return {
    front: {
      headlampShell: boxSolid("abs", lamps.shell, middle, BY_VOLUME),
      headlamp: boxSolid("abs", lamps.head, [front[0], front[1], lens], lit.finish.head),
      ...beside("front", middle, lamps.shell[0]),
    },
    rear: {
      tailLamp: boxSolid("abs", lamps.tail, tail, lit.finish.tail),
      ...beside("rear", tail, lamps.tail[0]),
    },
    channels: lit.channels,
    lights: lit.lights,
    outputs: lit.outputs,
  };
}
