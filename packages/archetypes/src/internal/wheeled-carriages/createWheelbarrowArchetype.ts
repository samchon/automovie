import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_GRIP } from "./CART_GRIP";
import type { AutoMovieArchetypeWheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareTrayWalls } from "../vehicle-structures/declareTrayWalls";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/** Authored thickness of the tray's sheet, its rolled edge included, metres. */
const SHEET: number = 0.005;

/** Wheelbarrow. */
export function createWheelbarrowArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWheelbarrow.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart("wheelbarrow", params, drawCart("wheelbarrow", params, seed), [declareWheelbarrow()]);
}

/** A tray over one front wheel, two legs behind and two handles reaching back. */
function declareWheelbarrow(): ICartForm {
  const d = {
    gripDiameter: { dimension: "gripDiameter" },
    handleHeight: { dimension: "handleHeight" },
    handleSpacing: { dimension: "handleSpacing" },
    length: { dimension: "length" },
    wheelDiameter: { dimension: "wheelDiameter" },
    width: { dimension: "width" },
  } as const;
  const grip = { operator: "*", left: 0.5, right: d.gripDiameter } as const;
  const wheel = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  const back = { operator: "*", left: -0.5, right: d.length } as const;
  const rear = { operator: "+", left: back, right: CART_GRIP } as const;
  const axle = { operator: "-", left: { operator: "*", left: 0.5, right: d.length }, right: wheel } as const;
  // The tray's 0.88 m length and 0.3 m depth are authored.
  const tray: number = 0.88;
  const prop = { operator: "-", left: d.handleHeight, right: 0.2 } as const;
  const steel = { color: "#8a8d91" };
  const sheet = { color: "#4f7f5a" };
  const walls = declareTrayWalls<AutoMovieArchetypeCart.Dimension>({
    floor: "tray",
    width: d.width,
    depth: tray,
    rise: 0.3 - SHEET,
    wall: SHEET,
    finish: sheet,
  });
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
    {
      // The floor lies on the legs.
      id: "tray",
      size: [d.width, SHEET, tray],
      on: placeCart(
        0,
        prop,
        { operator: "+", left: { operator: "-", left: { operator: "-", left: { operator: "*", left: 0.5, right: d.length }, right: d.wheelDiameter }, right: { operator: "/", left: tray, right: 2 } }, right: 0.2 },
      ),
      by: { y: "min" },
      ...sheet,
    },
  ]);
  return {
    parts: [
      ...parts,
      ...walls.parts,
      ...declareBars<AutoMovieArchetypeCart.Dimension>([
        {
          id: "wheel",
          radius: wheel,
          from: placeCart(-0.04, wheel, axle),
          to: placeCart(0.04, wheel, axle),
          color: "#22262b",
          surface: "rubber",
        },
        ...CART_SIDES.flatMap(({ side, sign }): Bind<IBarRow>[] => {
          const x = { operator: "*", left: { operator: "/", left: sign, right: 2 }, right: d.handleSpacing } as const;
          const foot = { operator: "*", left: 0.8, right: x } as const;
          return [
            {
              id: `shaft-${side}`,
              radius: grip,
              from: { part: `grip-${side}`, align: { y: "max" } },
              // To the wheel's axle, 80 mm out from its middle.
              to: { part: "wheel", axes: "model", offset: { x: sign * 0.08 } },
              ...steel,
            },
            {
              id: `grip-${side}`,
              radius: grip,
              from: placeCart(x, d.handleHeight, back),
              to: placeCart(x, d.handleHeight, rear),
              color: "#22262b",
            },
            {
              id: `leg-${side}`,
              radius: 0.015,
              from: placeCart(foot, 0, -0.1),
              to: placeCart(foot, prop, -0.1),
              ...steel,
            },
          ];
        }),
      ]),
    ],
    connections: [...connections, ...walls.connections],
    sites: [
      ...CART_SIDES.map(({ side }) => ({
        id: `${side}Handle` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `grip-${side}`,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: d.gripDiameter,
        length: CART_GRIP,
      })),
      {
        id: "load",
        kind: "surface",
        at: { part: "tray", align: { y: "max" } },
        width: { operator: "-", left: d.width, right: 2 * SHEET },
        depth: tray - 2 * SHEET,
      },
    ],
  };
}
