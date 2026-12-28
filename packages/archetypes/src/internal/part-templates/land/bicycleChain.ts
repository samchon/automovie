import type { AutoMovieArchetypeBicycle as Bicycle } from "../../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { quotient } from "../../authored-measures/quotient";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/** How many straight pieces the chain takes round either of its two wheels. */
const PIECES: number = 8;

/**
 * The chainring on the crank, the sprocket on the rear wheel and the chain over both.
 *
 * The chain lies on the frame as one closed cord and does not run: no declaration carries a surface
 * round a closed course yet.
 *
 * @param gear The gear that the chain lies on.
 * @param build How the drive is made.
 * @param bracket The middle of the chainring.
 * @param axle The middle of the sprocket.
 * @param chainstay The way between both.
 */
export function bicycleChain(
  gear: Bicycle.IGear,
  build: Bicycle.IChain,
  bracket: PartPoint,
  axle: PartPoint,
  chainstay: PartMeasure,
): Readonly<Record<"driving" | "driven" | "chain", Readonly<Record<string, IPartSolid>>>> {
  // A wheel of so many teeth has about that many pitches round it.
  const ring: number = (gear.chainring * build.pitch) / (2 * Math.PI);
  const sprocket: number = (gear.sprocket * build.pitch) / (2 * Math.PI);
  const across = facing("+x");
  const plate = (at: PartPoint, outer: number, inner: number): IPartSolid =>
    tubeSolid("steel", [outer, inner], build.plate, [minus(at[0], 0.5 * build.plate), at[1], at[2]], {
      turn: across,
    });
  // How far the way from the sprocket to the chainring climbs, and how far either straight run of
  // the chain leans from it, degrees.
  const climb: PartMeasure = {
    function: "asin",
    of: quotient(minus(bracket[1], axle[1]), chainstay),
  };
  const lean: PartMeasure = { function: "asin", of: quotient(ring - sprocket, chainstay) };
  /** Round a wheel from upright over that way toward the front. */
  const round = (
    at: PartPoint,
    radius: number,
    from: PartMeasure,
    sweep: PartMeasure,
  ): readonly PartPoint[] =>
    Array.from({ length: PIECES + 1 }, (_, piece): PartPoint => {
      const angle: PartMeasure = minus(plus(from, times(piece / PIECES, sweep)), climb);
      return [
        at[0],
        plus(at[1], product(radius, { function: "cos", of: angle })),
        plus(at[2], product(radius, { function: "sin", of: angle })),
      ];
    });
  const wrap: PartMeasure = plus(180, times(2, lean));
  return {
    driving: {
      chainring: plate(bracket, ring, build.ring * ring),
      ...Object.fromEntries(
        Array.from({ length: build.arms }, (_, arm): [string, IPartSolid] => [
          `chainringArm${arm}`,
          tubeSolid("steel", [build.link, 0], build.reach * ring, bracket, {
            turn: tilted("x", (360 * arm) / build.arms),
          }),
        ]),
      ),
    },
    driven: { sprocket: plate(axle, sprocket, 0) },
    chain: {
      chain: {
        material: "steel",
        at: [0, 0, 0],
        shape: {
          type: "path",
          radius: build.link,
          closed: true,
          points: [
            ...round(bracket, ring, times(-1, lean), wrap),
            ...round(axle, sprocket, plus(180, lean), minus(180, times(2, lean))),
          ].map(([x, y, z]) => ({ x, y, z })),
        },
      },
    },
  };
}
