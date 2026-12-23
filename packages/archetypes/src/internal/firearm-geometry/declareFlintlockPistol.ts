import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_ACTIONS_SIZES } from "../stage-mechanisms/HANDGUN_ACTIONS_SIZES";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { declareFlintlock } from "./declareFlintlock";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";

type Dimension = AutoMovieArchetypeHandgun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A flintlock pistol: the stock runs from the backstrap under the rear of the
 * barrel, which carries the musket's lock at its breech. It is aimed along its
 * barrel.
 */
export function declareFlintlockPistol(
  location: IAutoMovieCompilerLocation,
  rounds: number,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const e: typeof HANDGUN_ACTIONS_SIZES = HANDGUN_ACTIONS_SIZES;
  const wood: string = "#6b4a2f";
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const bore: Quantity = {
    operator: "-",
    left: { dimension: "height" },
    right: e.bore,
  };
  const breech: Quantity = { operator: "-", left: length, right: barrel };
  const stock: Quantity = {
    operator: "+",
    left: breech,
    right: { operator: "*", left: barrel, right: e.fore },
  };
  const hold = declareHandgunHold(
    { operator: "-", left: bore, right: e.bore },
    wood,
  );
  const lock = declareFlintlock<Dimension>();
  return {
    type: "model",
    location,
    id: id ?? "flintlock",
    name: HANDGUN_NAMES.flintlock,
    draw,
    parts: [
      ...hold.parts,
      {
        id: "stock",
        color: wood,
        density: e.density,
        shape: {
          type: "box",
          width: { dimension: "width" },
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
      {
        // The ball on its charge at the breech.
        id: "rounds",
        mass: rounds,
        opacity: 0,
        shape: {
          type: "strut",
          radius: 0.5 * e.barrel,
          from: { part: null, offset: { y: bore, z: breech } },
          to: {
            part: null,
            offset: {
              y: bore,
              z: { operator: "+", left: breech, right: 2 * e.barrel },
            },
          },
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
      ...declareHandgunSights({ dimension: "sightRadius" }, 0, "socket"),
    ],
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds },
      material: "composite",
      acoustic: "metal",
    },
  };
}
