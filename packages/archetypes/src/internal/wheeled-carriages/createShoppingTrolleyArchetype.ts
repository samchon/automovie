import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareCastors } from "../vehicle-structures/declareCastors";
import { declareTrayWalls } from "../vehicle-structures/declareTrayWalls";
import { declareWirePanels } from "../vehicle-structures/declareWirePanels";
import { CART_CASTORS } from "./CART_CASTORS";
import { CART_SIDES } from "./CART_SIDES";
import { CART_TROLLEY_CONSTRAINTS } from "./CART_TROLLEY_CONSTRAINTS";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { designCart } from "./designCart";
import { placeCart } from "./placeCart";

/** Shopping trolley. */
export function createShoppingTrolleyArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShoppingTrolley.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart(
      "trolley",
      {
        forms: [declareTrolley(params.rearCastors !== "fixed")],
        constraints: CART_TROLLEY_CONSTRAINTS,
      },
      params,
    ),
    params,
    seed,
  );
}
type Dimension = AutoMovieArchetypeCart.Dimension;

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

/**
 * A wire basket over a tubular chassis on four castors, joined by an upright
 * under each rear corner, with an arm on each side to the one push bar across its
 * back.
 *
 * @param free Whether the rear castors swivel as the front ones do.
 */
function declareTrolley(free: boolean): ICartForm {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const handleHeight = quantity<Dimension>("handleHeight");
  const handleSpacing = quantity<Dimension>("handleSpacing");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const depth = quantity<Dimension>("basketDepth");
  const gap = quantity<Dimension>("rearGap");
  const wire = quantity<Dimension>("wire");
  const pitch = quantity<Dimension>("wirePitch");
  const tube = quantity<Dimension>("frameTube");
  const setback = quantity<Dimension>("castorSetback");
  const grip = scaled(0.5, gripDiameter);
  const rail = scaled(0.5, tube);
  // The basket and the chassis run from the front to the gap before the bar.
  const front = scaled(0.5, length);
  const back = difference(gap, front);
  const run = difference(length, gap);
  // The chassis lies on the castors, and the basket's rim under the bar.
  const under = sum(
    quantity<Dimension>("wheelDiameter"),
    quantity<Dimension>("castorRise"),
  );
  const deck = sum(under, rail);
  const beside = difference(
    scaled(0.5, width),
    quantity<Dimension>("castorInset"),
  );
  const rim = difference(
    difference(handleHeight, grip),
    quantity<Dimension>("rimDrop"),
  );
  const floor = difference(rim, depth);
  const bar = difference(grip, front);

  const steel = { color: "steel", density: MATERIAL_DENSITIES.steel };
  // Invisible basket panels carry contact while the declared steel wires weigh themselves.
  const mesh = {
    color: "wire",
    opacity: 0,
    share: 0,
  };
  const walls = declareTrayWalls<Dimension>({
    floor: "basket",
    width,
    depth: run,
    rise: difference(depth, wire),
    wall: wire,
    finish: mesh,
  });
  const base = declareBoxes<Dimension>([
    {
      id: "basket",
      size: [width, wire, run],
      on: placeCart(0, floor, back),
      by: { y: "min", z: "min" },
      ...mesh,
    },
  ]);
  const wires = declareWirePanels<Dimension>({
    wire,
    pitch,
    color: mesh.color,
    density: MATERIAL_DENSITIES.steel,
    panels: [
      {
        panel: "basket",
        across: width,
        up: run,
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      ...(["leftWall", "rightWall"] as const).map((panel) => ({
        panel,
        across: run,
        up: difference(depth, wire),
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      })),
      ...(["frontWall", "backWall"] as const).map((panel) => ({
        panel,
        across: difference(width, scaled(2, wire)),
        up: difference(depth, wire),
      })),
    ],
  });
  const castors = declareCastors<Dimension, AutoMovieArchetypeCart.Affordance>(
    CART_CASTORS.map(({ id, side, end, swivel, roll }) => ({
      id,
      x: scaled(side, beside),
      z: end > 0 ? difference(front, setback) : sum(back, setback),
      under,
      radius: scaled(0.5, quantity<Dimension>("wheelDiameter")),
      width: quantity<Dimension>("castorWidth"),
      trail: quantity<Dimension>("castorTrail"),
      leg: quantity<Dimension>("castorLeg"),
      toward: -1,
      swivel: end > 0 || free ? swivel : null,
      roll,
      finish: {
        tread: { color: "rubber", density: MATERIAL_DENSITIES.rubber },
        fork: steel,
      },
    })),
  );
  const wheels: string[] = CART_CASTORS.map(({ id }) => `castor-${id}`);
  const rails: string[] = [
    "rail-left",
    "rail-right",
    "rail-front",
    "rail-rear",
  ];
  return {
    parts: [
      ...base.parts,
      ...walls.parts,
      ...wires.parts,
      ...castors.parts,
      ...declareBars<Dimension>([
        ...CART_SIDES.map(({ side, sign }): Bind<IBarRow> => ({
          id: `rail-${side}`,
          radius: rail,
          from: placeCart(scaled(sign, beside), deck, back),
          to: placeCart(scaled(sign, beside), deck, front),
          ...steel,
        })),
        ...(
          [
            ["front", difference(front, rail)],
            ["rear", sum(back, rail)],
          ] as const
        ).map(([end, z]): Bind<IBarRow> => ({
          id: `rail-${end}`,
          radius: rail,
          from: placeCart(scaled(-1, beside), deck, z),
          to: placeCart(beside, deck, z),
          ...steel,
        })),
        ...CART_SIDES.flatMap(({ side, sign }): Bind<IBarRow>[] => [
          {
            // Up from the chassis to the basket's floor.
            id: `upright-${side}`,
            radius: rail,
            from: placeCart(scaled(sign, beside), deck, sum(back, rail)),
            to: placeCart(scaled(sign, beside), floor, sum(back, rail)),
            ...steel,
          },
          {
            // From the basket's rear corner, a bar's radius in from its side.
            id: `arm-${side}`,
            radius: grip,
            from: placeCart(scaled(sign, difference(scaled(0.5, width), grip)), rim, back),
            to: placeCart(
              scaled(sign, difference(scaled(0.5, handleSpacing), grip)),
              handleHeight,
              bar,
            ),
            ...steel,
          },
        ]),
        {
          id: "handle",
          radius: grip,
          from: placeCart(scaled(-0.5, handleSpacing), handleHeight, bar),
          to: placeCart(scaled(0.5, handleSpacing), handleHeight, bar),
          color: "handle",
          density: MATERIAL_DENSITIES.steel,
        },
      ]),
    ],
    // The chassis' tubes and the bar's meet in their axes, and the arms hold the basket's wires.
    fits: [
      ...castors.fits,
      { parts: [...rails, "upright-left", "upright-right"], depth: rail },
      {
        parts: ["handle", "arm-left", "arm-right", "leftWall-wires", "rightWall-wires", "backWall-wires"],
        depth: grip,
      },
    ],
    connections: [
      ...base.connections,
      ...walls.connections,
      ...wires.connections,
      ...castors.connections,
    ],
    joints: castors.joints,
    pairs: [
      ["leftGrip", "rightGrip"],
      ["frontLeftSpin", "frontRightSpin"],
      ["rearLeftSpin", "rearRightSpin"],
      ["frontLeftSwivel", "frontRightSwivel"],
      ...(free ? [["rearLeftSwivel", "rearRightSwivel"] as const] : []),
    ],
    opposed: ["frontLeftSwivel", "frontRightSwivel", ...(free ? ["rearLeftSwivel", "rearRightSwivel"] : [])],
    sites: [
      {
        id: "grip",
        symmetry: "round",
        at: placeCart(0, handleHeight, bar),
        aperture: gripDiameter,
        length: handleSpacing,
      },
      ...CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Grip` as const,
        symmetry: "round" as const,
        at: placeCart(scaled(scaled<never>(0.25, sign), handleSpacing), handleHeight, bar),
        aperture: gripDiameter,
        length: scaled(0.5, handleSpacing),
      })),
      {
        id: "load",
        at: { part: "basket", align: { y: "max" } },
        width: difference(width, scaled(2, wire)),
        depth: difference(run, scaled(2, wire)),
      },
    ],
    relations: [
      // Whichever way each fork has turned.
      { type: "apart", things: wheels, from: wheels },
      { type: "apart", things: wheels, from: rails },
    ],
  };
}
