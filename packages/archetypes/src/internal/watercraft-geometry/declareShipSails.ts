import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { sheetOf } from "../yielding-parts/sheetOf";
import type { ShipFittings } from "./ShipFittings";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Bound = IAutoMovieModelDeclaration.IBind<number, Scoped>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Scoped>;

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
  detail,
}: Pick<AutoMovieArchetypeScenicShip.IParams, "masts" | "sheet" | "detail">, colors: Readonly<Record<AutoMovieArchetypeScenicShip.Colored, string>>, build: AutoMovieArchetypeScenicShip.IBuild): ShipFittings {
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

  const groups = rig.map(({ at, height, yards }, mast): IAutoMovieModelDeclaration.IGroup<Dimension> => {
    const tier = { dimension: "{tier}" } as const;
    const step: Expr = scaled<Dimension>(
      { operator: "/" as const, left: 1, right: yards },
      difference<Dimension>(scaled<Dimension>(top, height), own("sailFoot")),
    );
    const row = (lowest: boolean): IAutoMovieModelDeclaration.IGroupBody<Dimension> => {
      // Each yard is shorter than the one below it by the taper.
      const share: Bound = { operator: "^", left: difference<never>(1, taper), right: tier };
      const wide: Bound = scaled<Scoped>(share, own("yardLength"));
      const sail = {
        id: `${mast}-{tier}` as const,
        // Against the mast's fore side.
        z: sum<Dimension>(at, sum<Dimension>(own("mastRadius"), radius)),
        yard: sum<Scoped>(
          sum<Dimension>(deck, own("sailFoot")),
          scaled<Scoped>(sum<Scoped>(tier, 1), step),
        ),
        half: scaled<Scoped>(0.5, wide),
        width: scaled<Scoped>(span, wide),
        // From under its yard to `sailFoot`, or to `over` the next yard down.
        drop: difference<Dimension>(
          step,
          lowest ? radius : sum<Dimension>(scaled<Dimension>(2, radius), over),
        ),
      };
      const sails = [sail];
      return {
        symmetries: {
          sides: { parts: sidesAlike([[`clewPort-${sail.id}`, `clewStarboard-${sail.id}`]])[0]!.parts },
        },
        // Filled cloth, deepest in its middle, between the bolt ropes along both of its sides.
        drawings: (sheet !== undefined || detail !== "high" ? [] : sails).map((
          { id, z, yard, width, drop },
        ) => ({
          part: `sail-${id}`,
          form: AutoMovieArchetypeSketch.loft<Scoped>([...CUTS].reverse().map(([down, filled]) => {
            const face = (side: 1 | -1) => FILL.map(([across, share, thick]) => ({
              point: [
                scaled<Scoped>(scaled<never>(0.5, across), width),
                sum<Scoped>(
                  sum<Scoped>(z, scaled<Scoped>(scaled<never>(filled, share), own("sailBelly"))),
                  scaled<Scoped>(scaled<never>(scaled<never>(0.5, side), thick), canvas),
                ),
              ] as const,
              ...(across === 1 || across === -1 ? { corner: true } : {}),
            }));
            return AutoMovieArchetypeSketch.section<Scoped>(
              difference<Scoped>(difference<Scoped>(yard, radius), scaled<Scoped>(down, drop)),
              [...face(-1), ...face(1).reverse()],
            );
          })),
        })),
        parts: [
          ...declareBars<Scoped>([
            ...sails.map(({ id, z, yard, half }) => ({
              id: `yard-${id}`,
              radius,
              from: { part: null, offset: { x: scaled<Scoped>(-1, half), y: yard, z } },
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
                  const y: Bound = difference<Scoped>(
                    difference<Scoped>(yard, radius),
                    scaled<Scoped>(down, drop),
                  );
                  const middle: Bound = sum<Scoped>(z, scaled<Scoped>(filled, own("sailBelly")));
                  const east: Bound = scaled<Scoped>(0.5, width);
                  const west: Bound = scaled<Scoped>(-0.5, width);
                  const back: Bound = difference<Scoped>(middle, scaled<Scoped>(0.5, canvas));
                  const front: Bound = sum<Scoped>(middle, scaled<Scoped>(0.5, canvas));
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
                  offset: { y: difference<Scoped>(yard, radius), z },
                },
                child: { part: `sail-${id}`, align: { y: "max" as const } },
              })),
        sites: touching(sails.flatMap(({ id, yard, z, width, drop }) => {
          const site = (
            name: string,
            x: Bound,
            down: Bound,
            wide: Bound,
          ) => ({
            id: name,
            at: {
              part: null,
              offset: {
                x,
                y: difference<Scoped>(difference<Scoped>(yard, radius), down),
                z: difference<Scoped>(z, scaled<Scoped>(0.5, canvas)),
              },
              facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: wide,
            depth: strap,
          });
          const corner: Bound = scaled<Scoped>(0.5, difference<Scoped>(width, strap));
          const foot: Bound = difference<Scoped>(drop, scaled<never>(0.5, strap));
          return [
            site(`head-${id}`, 0, scaled<never>(0.5, strap), width),
            site(`clewPort-${id}`, corner, foot, strap),
            site(`clewStarboard-${id}`, scaled<Scoped>(-1, corner), foot, strap),
          ];
        })),
      };
    };
    return {
      index: "tier",
      count: { name: `yards${mast}`, value: yards, least: 0, reason: "A mast can stand bare." },
      atFirst: row(true),
      afterFirst: row(false),
    };
  });
  return {
    groups,
    parts: declareBars<Dimension>(
      rig.map(({ at, height }, mast) => ({
        id: `mast-${mast}`,
        radius: own("mastRadius"),
        from: { part: null, offset: { y: deck, z: at } },
        to: { part: null, offset: { y: sum<Dimension>(deck, height), z: at } },
        ...spar,
      })),
    ),
  };
}
