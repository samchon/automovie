import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { geared } from "../rig-ties/geared";
import { declareBars } from "../vehicle-structures/declareBars";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * The two wipers of the windscreen, which lie along its foot and swing up side
 * by side. The passenger's follows the driver's, as one linkage moves both.
 */
export function declareCarWipers(l: ICarLayout): ICarGroup {
  const { pillar, sheet, wiper } = l.build;
  const { spindle, arm, blade } = wiper;
  const half = difference(l.half, sum<never>(pillar.inset, pillar.radius));
  const height = difference(difference(l.top, sheet.roof), l.belt);
  const length: Bind<number> = {
    operator: "min",
    left: scaled(wiper.wide, half),
    right: scaled(wiper.high, height),
  };
  const foot = (across: number): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(l.at.firewall, {
      x: scaled(scaled<never>(l.side, across), half),
      y: difference(l.belt, l.floor),
    });
  // On the glass over its foot, with +X up the glass and +Z along the resting arm, so
  // that a positive turn about +Y raises the arm on either side of the car.
  const pivot = (across: number): Bind<IAutoMovieModelAnchor> => ({
    ...foot(across),
    facing: {
      out: { x: 0, y: 0, z: scaled<never>(-1, l.side) },
      along: {
        to: shiftCarAnchor(foot(across), { y: height, z: scaled<never>(-1, pillar.lean) }),
      },
    },
    reach: { x: wiper.foot },
  });
  const on = (
    across: number,
    out: IAutoMovieModelDeclaration.IExpression<never>,
    along: Bind<number>,
  ): Bind<IAutoMovieModelAnchor> => ({
    ...pivot(across),
    reach: { x: wiper.foot, y: scaled<never>(scaled<never>(-1, l.side), out), z: along },
  });
  const over = sum<never>(sum<never>(blade.gap, scaled<never>(2, blade.radius)), arm);
  return {
    parts: declareBars<CarDimension>(
      WIPERS.flatMap(([id, seat]) => {
        const across = wiper.pivots[seat];
        return [
          {
            id: `${id}-spindle`,
            radius: spindle,
            from: on(across, 0, 0),
            to: on(across, sum<never>(over, arm), 0),
            ...l.looks.dark,
          },
          {
            id: `${id}-arm`,
            radius: arm,
            from: on(across, over, 0),
            to: on(across, over, scaled(blade.held, length)),
            ...l.looks.dark,
          },
          {
            id: `${id}-blade`,
            radius: blade.radius,
            from: on(
              across,
              sum<never>(blade.gap, blade.radius),
              scaled(blade.from, length),
            ),
            to: on(across, sum<never>(blade.gap, blade.radius), length),
            ...l.looks.dark,
          },
        ];
      }),
    ),
    fits: WIPERS.map(([id]) => ({
      parts: [`${id}-spindle`, `${id}-arm`],
      depth: larger(spindle, arm),
    })),
    joints: WIPERS.map(([id, seat]) => ({
      id,
      kind: "hinge" as const,
      at: pivot(wiper.pivots[seat]),
      carries: [`${id}-spindle`, `${id}-arm`, `${id}-blade`],
      rides: null,
      ...(id === "wiper" ? { travel: wiper.sweep } : {}),
    })),
    couplings: [geared<CarDimension>("passengerWiper", "wiper")],
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const WIPERS = [
  ["wiper", "driver"],
  ["passengerWiper", "passenger"],
] as const;
