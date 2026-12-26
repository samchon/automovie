import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { sheetOf } from "../yielding-parts/sheetOf";
import type { ShipFittings } from "./ShipFittings";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** A mast's place along the ship, its height and its yards. */
interface IMast {
  at: Expr;
  height: Expr;
  yards: number;
}

/**
 * Where a filled sail is cut across, as shares of its height from the yard down,
 * and how far of its greatest depth the wind carries it there: a parabola.
 */
const CUTS = [
  [0, 0],
  [0.25, 0.75],
  [0.5, 1],
  [0.75, 0.75],
  [1, 0],
] as const;

/**
 * Places across a filled sail in half widths, each with its share of the belly there and its
 * thickness in canvases. A design choice.
 */
const FILL = [
  [-1, 0.7, 3],
  [-0.5, 0.94, 1],
  [0, 1, 1],
  [0.5, 0.94, 1],
  [1, 0.7, 3],
] as const;

/**
 * Masts from aft to fore, each with its yards across its fore side at equal
 * steps and a sail that hangs under each yard, down to the next one.
 *
 * @param params The author's masts and the sails' measured cloth, if any.
 * @param colors The ship's colours.
 * @param build How the ship is built.
 */
export function declareShipSails({
  masts,
  sheet,
}: Pick<AutoMovieArchetypeScenicShip.IParams, "masts" | "sheet">, colors: Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>, build: AutoMovieArchetypeScenicShip.IBuild): ShipFittings {
  const { top, taper, span, over, strap } = build.sails;
  const own = (dimension: Dimension): Expr => quantity<Dimension>(dimension);
  const deck: Expr = own("freeboard");
  const radius: Expr = own("yardRadius");
  const canvas: Expr = own("canvas");
  const spar = { color: colors.spars, surface: "wood" } as const;
  // Without the author's own, masts at shares of the ship's length, as many beams tall.
  const rig: readonly IMast[] =
    masts ??
    build.masts.map(({ at, height, yards }) => ({
      at: scaled<Dimension>(at, own("length")),
      height: scaled<Dimension>(height, own("beam")),
      yards,
    }));
  const sails = rig.flatMap(({ at, height, yards }, mast) => {
    const step: Expr = scaled<Dimension>(
      1 / yards,
      difference<Dimension>(scaled<Dimension>(top, height), own("sailFoot")),
    );
    return Array.from({ length: yards }, (_, tier) => {
      // Each yard is shorter than the one below it by the taper.
      const wide: Expr = scaled<Dimension>(
        Array.from({ length: tier }, () => 1 - taper).reduce((share, next) => share * next, 1),
        own("yardLength"),
      );
      return {
        id: `${mast}-${tier}` as const,
        // Against the mast's fore side.
        z: sum<Dimension>(at, sum<Dimension>(own("mastRadius"), radius)),
        yard: sum<Dimension>(
          sum<Dimension>(deck, own("sailFoot")),
          scaled<Dimension>(tier + 1, step),
        ),
        half: scaled<Dimension>(0.5, wide),
        width: scaled<Dimension>(span, wide),
        // From under its yard to `sailFoot`, or to `over` the next yard down.
        drop: difference<Dimension>(
          step,
          tier === 0 ? radius : sum<Dimension>(scaled<Dimension>(2, radius), over),
        ),
      };
    });
  });
  return {
    // Filled cloth, deepest in its middle, between the bolt ropes along both of its sides.
    drawings: () => (sheet !== undefined ? [] : sails).map(({ id, z, yard, width, drop }) => ({
      part: `sail-${id}`,
      form: Sketch.loft<Dimension>([...CUTS].reverse().map(([down, filled]) => {
        const face = (side: 1 | -1) => FILL.map(([across, share, thick]) => ({
          point: [
            scaled<Dimension>(0.5 * across, width),
            sum<Dimension>(
              sum<Dimension>(z, scaled<Dimension>(filled * share, own("sailBelly"))),
              scaled<Dimension>(0.5 * side * thick, canvas),
            ),
          ] as const,
          ...(across === 1 || across === -1 ? { corner: true } : {}),
        }));
        return Sketch.section<Dimension>(
          difference<Dimension>(difference<Dimension>(yard, radius), scaled<Dimension>(down, drop)),
          [...face(-1), ...face(1).reverse()],
        );
      })),
    })),
    parts: [
      ...declareBars<Dimension>([
        ...rig.map(({ at, height }, mast) => ({
          id: `mast-${mast}`,
          radius: own("mastRadius"),
          from: { part: null, offset: { y: deck, z: at } },
          to: { part: null, offset: { y: sum<Dimension>(deck, height), z: at } },
          ...spar,
        })),
        ...sails.map(({ id, z, yard, half }) => ({
          id: `yard-${id}`,
          radius,
          from: { part: null, offset: { x: scaled<Dimension>(-1, half), y: yard, z } },
          to: { part: null, offset: { x: half, y: yard, z } },
          ...spar,
        })),
      ]),
      ...sails.map(({ id, z, yard, width, drop }): Part => {
        const cloth = {
          id: `sail-${id}`,
          color: colors.sails,
          surface: "fabric",
          // Woven canvas is taken as the polyester that sailcloth is made of.
          density: MATERIAL_DENSITIES.polyester,
        } as const;
        if (sheet !== undefined)
          return {
            ...cloth,
            shape: { type: "box", width, height: drop, depth: canvas },
            ...sheetOf(sheet, "y", [`head-${id}`, `clewPort-${id}`, `clewStarboard-${id}`]),
          };
        return {
          ...cloth,
          shape: {
            type: "loft",
            outer: CUTS.map(([down, filled]) => {
              const y: Expr = difference<Dimension>(
                difference<Dimension>(yard, radius),
                scaled<Dimension>(down, drop),
              );
              const middle: Expr = sum<Dimension>(z, scaled<Dimension>(filled, own("sailBelly")));
              const east: Expr = scaled<Dimension>(0.5, width);
              const west: Expr = scaled<Dimension>(-0.5, width);
              const back: Expr = difference<Dimension>(middle, scaled<Dimension>(0.5, canvas));
              const front: Expr = sum<Dimension>(middle, scaled<Dimension>(0.5, canvas));
              return [
                { x: west, y, z: back },
                { x: west, y, z: front },
                { x: east, y, z: front },
                { x: east, y, z: back },
              ];
            }),
          },
        };
      }),
    ],
    // A cut sail stands in the model's own frame, a flat one under its yard.
    connections:
      sheet === undefined
        ? []
        : sails.map(({ id, yard, z }) => ({
            parent: {
              part: null,
              offset: { y: difference<Dimension>(yard, radius), z },
            },
            child: { part: `sail-${id}`, align: { y: "max" as const } },
          })),
    sites: sails.flatMap(({ id, yard, z, width, drop }) => {
      const site = (
        name: `${"head" | "clewPort" | "clewStarboard"}-${number}-${number}`,
        x: Expr,
        down: Expr,
        wide: Expr,
      ) => ({
        id: name,
        at: {
          part: null,
          offset: {
            x,
            y: difference<Dimension>(difference<Dimension>(yard, radius), down),
            z: difference<Dimension>(z, scaled<Dimension>(0.5, canvas)),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: wide,
        depth: strap,
      });
      const corner: Expr = scaled<Dimension>(0.5, difference<Dimension>(width, strap));
      const foot: Expr = difference<Dimension>(drop, strap / 2);
      return [
        site(`head-${id}`, 0, strap / 2, width),
        site(`clewPort-${id}`, corner, foot, strap),
        site(`clewStarboard-${id}`, scaled<Dimension>(-1, corner), foot, strap),
      ];
    }),
  };
}
