import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { BoatOars } from "./BoatOars";
import type { IBoatOarStation } from "./IBoatOarStation";
import type { OarColored } from "./OarColored";
import { declareOar } from "./declareOar";

/**
 * The oars at rest in their locks on the gunwales, a pair at each station.
 */
export function declareBoatOars(
  stations: readonly IBoatOarStation[],
  colors: Readonly<Record<OarColored, string>>,
): BoatOars;
export function declareBoatOars(
  stations: readonly IBoatOarStation<"{bench}">[],
  colors: Readonly<Record<OarColored, string>>,
): BoatOars<string, Dimension>;
export function declareBoatOars(
  stations: readonly IBoatOarStation<"{bench}">[],
  colors: Readonly<Record<OarColored, string>>,
): BoatOars<string, Dimension> {
  const oars = stations.flatMap(({ bench, at }) =>
    (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).map(([side, sign]) => {
      const lock = quantity<Dimension>("lock");
      const rise: Expr = sign > 0 ? sum(lock, quantity<Dimension>("lockStep")) : lock;
      return declareOar<string, Dimension>({
        name: `${side}${bench === "" ? "" : `-${bench}`}`,
        sign,
        ids: {
          sweep: `${side}Oarlock${bench}`,
          dip: `${side}Oar${bench}`,
          feather: `${side}Feather${bench}`,
          handle: `${side}Grip${bench}`,
          tip: `${side}Tip${bench}`,
        },
        colors,
        rise,
        // The rail's middle is the left side's; the right side is a beam away.
        about: (up, fore) => ({
          part: "gunwale",
          axes: "model",
          offset: {
            x: sign > 0 ? 0 : scaled(-1, quantity<Dimension>("beam")),
            y: sum(rise, up),
            z: sum(at, fore),
          },
        }),
      });
    }),
  );
  return {
    parts: oars.flatMap(({ parts }) => parts),
    fits: [
      ...oars.flatMap(({ fits }) => fits),
      // Each shank turns in the middle of the rail.
      {
        parts: [
          "gunwale", "gunwale-right",
          ...stations.flatMap(({ bench }) =>
            ["left", "right"].map((side) => `lock-${side}${bench === "" ? "" : `-${bench}`}-shank`),
          ),
        ],
        depth: scaled(0.5, quantity<Dimension>("rail")),
      },
    ],
    connections: oars.flatMap(({ connections }) => connections),
    joints: oars.flatMap(({ joints }) => joints),
    // The shank stands in the rail, and the saddle over it.
    relations: (
      [
        ["left", "gunwale"],
        ["right", "gunwale-right"],
      ] as const
    ).map(([side, rail]) => ({
      type: "apart",
      things: stations.map(
        ({ bench }) => `lock-${side}${bench === "" ? "" : `-${bench}`}-saddle`,
      ),
      from: [rail],
    })),
    sites: oars.flatMap(({ sites }) => sites),
  };
}
type Dimension = AutoMovieArchetypeBoat.Dimension | "{bench}";

type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
