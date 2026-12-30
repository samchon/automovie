import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { BORE_CONE } from "./BORE_CONE";
import { declareBoredTube } from "./declareBoredTube";
import { declareFlintlock } from "./declareFlintlock";
import { declareHandgunHold } from "./declareHandgunHold";
import { declareHandgunSights } from "./declareHandgunSights";
import { placeAlongGun } from "./placeAlongGun";

/**
 * A flintlock pistol: the stock runs from the backstrap under the rear of the
 * barrel, which carries the musket's lock at its breech. It is aimed along its
 * barrel.
 */
export function declareFlintlockPistol(
  location: IAutoMovieCompilerLocation | undefined,
  rounds: IAutoMovieModelDeclaration.IExpression<Dimension> | undefined,
  e: AutoMovieArchetypeHandgun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeHandgun.Colored, string>>,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const wood: string = colors.stock;
  const length: Quantity = { dimension: "length" };
  const barrel: Quantity = { dimension: "barrel" };
  const bore: Quantity = {
    operator: "-",
    left: { dimension: "height" },
    right: e.bore,
  };
  const breech: Quantity = { operator: "-", left: length, right: barrel };
  const width: Quantity = { dimension: "width" };
  const half: Quantity = scaled(0.5, width);
  const ball: Quantity = { dimension: "ball" };
  // The ball runs down the bore with its windage.
  const calibre: Quantity = sum(ball, e.windage);
  const outer: Quantity = sum(scaled(0.5, calibre), e.wall);
  const hold = declareHandgunHold(
    { operator: "-", left: bore, right: e.bore },
    wood,
    colors.fittings,
    e,
  );
  const lock = declareFlintlock<Dimension>(
    e.lock,
    colors.steel,
    scaled(e.release, { dimension: "triggerTravel" }),
  );
  // Where the bore has its full width.
  const bottom: Quantity = sum(breech, sum(e.plug, scaled(BORE_CONE, calibre)));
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
        shape: { type: "box", width, height: e.stock, depth: breech },
      },
      {
        // The barrel lies in a channel of the fore-stock.
        id: "fore-stock",
        color: wood,
        density: e.density,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, half), y: 0 },
            { x: scaled(-1, half), y: scaled<Dimension>(-1, e.stock) },
            { x: half, y: scaled<Dimension>(-1, e.stock) },
            { x: half, y: 0 },
            { x: outer, y: 0 },
            { x: outer, y: scaled(-1, outer) },
            { x: scaled(-1, outer), y: scaled(-1, outer) },
            { x: scaled(-1, outer), y: 0 },
          ],
          depth: scaled(e.fore, barrel),
        },
      },
      declareBoredTube<Dimension>(
        "barrel",
        colors.steel,
        outer,
        calibre,
        e.plug,
        barrel,
      ),
      ...(rounds === undefined
        ? []
        : [
            {
              // The ball on its charge at the bore's bottom.
              id: "rounds",
              color: colors.ball,
              mass: rounds,
              shape: {
                type: "strut" as const,
                radius: scaled<Dimension>(0.5, ball),
                from: { part: null, offset: { y: bore, z: bottom } },
                to: { part: null, offset: { y: bore, z: sum(bottom, ball) } },
              },
            },
          ]),
      ...lock.parts,
    ],
    fits: [
      ...(hold.fits ?? []),
      ...(lock.fits ?? []),
      {
        parts: ["grip", "stock"],
        enabled: { operator: ">", left: e.stock, right: e.bore },
        depth: difference<Dimension>(e.stock, e.bore),
      },
    ],
    connections: [
      ...hold.connections,
      {
        parent: { part: null, offset: { y: bore } },
        child: { part: "stock", align: { y: "max", z: "min" } },
      },
      placeAt<Dimension>("fore-stock", { y: bore, z: breech }, { z: "min" }),
      placeAlongGun<Dimension>("barrel", bore, breech),
      ...lock.connections,
    ],
    joints: [...hold.joints, ...lock.joints],
    sites: touching([
      ...hold.sites,
      ...lock.sites,
      ...declareHandgunSights({ dimension: "sightRadius" }, 0, outer, difference(barrel, e.plug)),
    ]),
    rig: lock.rig,
    physics: {
      mass: { operator: "+", left: { dimension: "mass" }, right: rounds ?? 0 },
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeHandgun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
