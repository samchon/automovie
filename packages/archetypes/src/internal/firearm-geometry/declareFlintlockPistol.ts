import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { combine } from "../model-laws/combine";
import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareFlintlock } from "./declareFlintlock";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";

/**
 * A flintlock pistol: the stock runs from the backstrap under the rear of the
 * barrel, which carries the musket's lock at its breech. It is aimed along its
 * barrel.
 */
export function declareFlintlockPistol(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHandgun.Dimension>,
  rounds: number,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
> {
  const { length, height, width, barrel, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHandgun.Dimension, number>
  >;
  const e: typeof HANDGUN_ACTIONS_ESTIMATES = HANDGUN_ACTIONS_ESTIMATES;
  const wood: string = "#6b4a2f";
  const bore: number = combine([1, height], [-1, e.bore]);
  const breech: number = combine([1, length], [-1, barrel]);
  const stock: number = combine([1, breech], [e.fore, barrel]);
  const hold = declareHandgunHold(
    dimensions,
    combine([1, bore], [-1, e.bore]),
    wood,
  );
  const lock = declareFlintlock();
  return {
    id,
    name: HANDGUN_NAMES.flintlock,
    dimensions,
    derived: { sightRadius: barrel },
    parts: [
      ...hold.parts,
      {
        id: "stock",
        color: wood,
        density: e.density,
        shape: {
          type: "box",
          width,
          height: e.stock,
          depth: stock,
        },
      },
      {
        id: "barrel",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: e.barrel,
          from: { part: null, offset: { y: bore, z: breech } },
          to: { part: null, offset: { y: bore, z: length } },
        },
      },
      ...lock.parts,
    ],
    connections: [
      ...hold.connections,
      {
        parent: { part: null, offset: { y: bore } },
        child: { part: "stock", align: { y: "max", z: "min" } },
      },
      ...lock.connections,
    ],
    joints: [...hold.joints, ...lock.joints],
    sites: [
      ...hold.sites,
      ...lock.sites,
      ...declareHandgunSights(barrel, 0, "socket"),
    ],
    physics: {
      mass: combine([1, rounds], [1, mass]),
      material: "composite",
      acoustic: "metal",
    },
  };
}
