import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
} from "@automovie/interface";

import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";
import type { ICastorJoint } from "./ICastorJoint";
import type { ICastorRow } from "./ICastorRow";

type Bind<T, D extends string> = IAutoMovieModelDeclaration.IBind<T, D>;
type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;

/** The two legs of a fork, left at `+X`. */
const SIDES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/**
 * Castors under a carrier. A crown under its frame carries two fork legs down
 * past the wheel to its axle, which trails behind the crown's pin, so that the
 * fork turns to follow the way the carrier is pushed.
 *
 * The room over the wheel, from its tread to `under`, holds the crown and half a
 * leg of air, so `under` exceeds the wheel's diameter by more than half a leg.
 */
export function declareCastors<D extends string, Id extends string>(
  rows: readonly ICastorRow<D, Id>[],
): {
  parts: Node<IAutoMovieModelElement, D>[];
  fits: Node<IAutoMovieModelFit, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
  joints: ICastorJoint<D, Id>[];
} {
  return {
    parts: rows.flatMap((row): Node<IAutoMovieModelElement, D>[] => {
      const { id, x, z, under, radius, width, leg, finish } = row;
      const play = scaled(0.5, leg);
      const half = scaled(0.5, width);
      const beside = sum(half, leg);
      const axle = axleOf(row);
      const crown = crownOf(row);
      return [
        {
          id: `castor-${id}`,
          ...finish.tread,
          shape: {
            type: "tube",
            stations: [
              { y: scaled(-1, half), outer: radius, inner: play },
              { y: half, outer: radius, inner: play },
            ],
          },
        },
        {
          id: `crown-${id}`,
          ...finish.fork,
          shape: { type: "cylinder", radius: sum(beside, play), height: crown },
        },
        {
          id: `pin-${id}`,
          ...finish.fork,
          shape: {
            type: "strut",
            radius: play,
            from: { part: null, offset: { x: difference(x, beside), y: radius, z: axle } },
            to: { part: null, offset: { x: sum(x, beside), y: radius, z: axle } },
          },
        },
        ...SIDES.map(({ side, sign }): Node<IAutoMovieModelElement, D> => {
          const across = sum(x, scaled(sign, beside));
          return {
            id: `fork-${id}-${side}`,
            ...finish.fork,
            shape: {
              type: "strut",
              radius: play,
              from: { part: null, offset: { x: across, y: radius, z: axle } },
              to: {
                part: null,
                offset: { x: across, y: difference(under, scaled(0.5, crown)), z },
              },
            },
          };
        }),
      ];
    }),
    // The axle ends in the fork's legs, which run up into the crown.
    fits: rows.flatMap((row): Node<IAutoMovieModelFit, D>[] => {
      const legs = SIDES.map(({ side }) => `fork-${row.id}-${side}`);
      return [
        { parts: [`pin-${row.id}`, ...legs], depth: scaled(0.5, row.leg) },
        { parts: [`crown-${row.id}`, ...legs], depth: scaled(0.5, crownOf(row)) },
      ];
    }),
    connections: rows.flatMap((row): Node<IAutoMovieModelConnection, D>[] => [
      {
        parent: { part: null, offset: { x: row.x, y: row.radius, z: axleOf(row) }, ...AXLE },
        child: { part: `castor-${row.id}` },
      },
      {
        parent: { part: null, offset: { x: row.x, y: row.under, z: row.z } },
        child: { part: `crown-${row.id}`, align: { y: "max" } },
      },
    ]),
    joints: rows.flatMap((row): ICastorJoint<D, Id>[] => [
      ...(row.swivel === null ? [] : [swivelOf(row, row.swivel)]),
      {
        id: row.roll,
        kind: "hinge",
        endless: true,
        at: { part: null, offset: { x: row.x, y: row.radius, z: axleOf(row) }, ...AXLE },
        rollingRadius: row.radius,
        strength: FREE_AXLE,
        carries: [`castor-${row.id}`],
        rides: row.swivel,
      },
    ]),
  };
}

/** Where the wheel's axle lies along the carrier at rest. */
function axleOf<D extends string, Id extends string>(
  row: ICastorRow<D, Id>,
): Bind<number, D> {
  return sum(row.z, scaled(row.toward, row.trail));
}

/** The crown's height, all the room over the wheel but half a leg. */
function crownOf<D extends string, Id extends string>(
  row: ICastorRow<D, Id>,
): Bind<number, D> {
  return difference(
    row.under,
    sum(scaled(2, row.radius), scaled(0.5, row.leg)),
  );
}

/** The fork's turn about its pin, which has no stop. */
function swivelOf<D extends string, Id extends string>(
  row: ICastorRow<D, Id>,
  id: Id,
): ICastorJoint<D, Id> {
  return {
    id,
    kind: "hinge",
    endless: true,
    at: {
      part: null,
      offset: { x: row.x, y: row.under, z: row.z },
      facing: {
        out: { x: 0, y: 1, z: 0 },
        along: { x: 0, y: 0, z: row.toward },
      },
    },
    carries: [
      `crown-${row.id}`,
      `pin-${row.id}`,
      ...SIDES.map(({ side }) => `fork-${row.id}-${side}`),
    ],
    rides: null,
  };
}
