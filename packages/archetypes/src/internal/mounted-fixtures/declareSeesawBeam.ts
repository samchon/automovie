import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";

type Dimension = AutoMovieArchetypeSeesaw.Dimension;
type Affordance = AutoMovieArchetypeSeesaw.Affordance;
type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
>;

const dim = quantity<Dimension>;

const ENDS = [
  {
    seat: "frontSeat",
    bar: "frontHandleBar",
    left: "frontLeftHandle",
    right: "frontRightHandle",
    end: 1,
    tip: "max",
  },
  {
    seat: "rearSeat",
    bar: "rearHandleBar",
    left: "rearLeftHandle",
    right: "rearRightHandle",
    end: -1,
    tip: "min",
  },
] as const;

/**
 * A beam that rocks about its pivot until an end meets the ground, with a seat and a
 * handle bar at each end. Each rider faces the pivot.
 */
export function declareSeesawBeam(
  colors: Readonly<Record<"beam" | "seat" | "handle", string>>,
): Required<
  Pick<
    IAutoMovieModelDeclaration<Affordance, Dimension>,
    "relations" | "connections" | "fits" | "parts" | "joints" | "sites"
  >
> {
  const seatTop = sum(scaled(0.5, dim("beamDepth")), dim("seatThickness"));
  const barHeight = sum(seatTop, dim("handleRise"));
  const radius = scaled(0.5, dim("handleDiameter"));
  const halfSpan = sum(dim("gripOffset"), scaled(0.5, dim("gripLength")));
  /** From an end inboard over its seat to its handle. */
  const inboard = sum(dim("seatDepth"), dim("handleInset"));
  const pivot = { part: null, offset: { y: dim("pivot") } } as const;
  /** Where one end lies on the ground. */
  const down = (z: "min" | "max") => ({
    point: { part: "beam", align: { y: "min" as const, z } },
    plane: { part: null },
  });
  return {
    relations: ENDS.flatMap(({ seat, bar }) => [
      { type: "apart" as const, things: [seat], from: [`${bar}Post`, bar] },
      { type: "on" as const, things: [`${bar}Post`], of: "beam" },
    ]),
    connections: [
      { parent: pivot, child: { part: "beam" } },
      ...ENDS.map(({ seat, tip }) => ({
        parent: { part: "beam", align: { y: "max" as const, z: tip } },
        child: { part: seat, align: { y: "min" as const, z: tip } },
      })),
    ],
    // Each handle post ends in its handle bar's axis.
    fits: ENDS.map(({ bar }) => ({
      parts: [`${bar}Post`, bar],
      depth: radius,
    })),
    parts: [
      {
        id: "beam",
        color: colors.beam,
        shape: {
          type: "box",
          width: dim("beamWidth"),
          height: dim("beamDepth"),
          depth: dim("length"),
        },
      },
      ...ENDS.map(({ seat }): Element => ({
        id: seat,
        color: colors.seat,
        shape: {
          type: "box",
          width: dim("seatWidth"),
          height: dim("seatThickness"),
          depth: dim("seatDepth"),
        },
      })),
      ...ENDS.map(({ end, tip, bar }): Element => ({
        id: `${bar}Post`,
        color: colors.handle,
        shape: {
          type: "strut",
          radius,
          from: {
            part: "beam",
            align: { y: "max", z: tip },
            offset: { z: scaled(-end, inboard) },
          },
          to: {
            part: "beam",
            align: { z: tip },
            offset: { y: barHeight, z: scaled(-end, inboard) },
          },
        },
      })),
      ...ENDS.map(({ bar, end, tip }): Element => {
        // Inboard of the seat by the handle's distance, from the beam's end.
        const across = (side: 1 | -1) =>
          ({
            part: "beam",
            align: { z: tip },
            offset: {
              x: scaled(side, halfSpan),
              y: barHeight,
              z: scaled(-end, inboard),
            },
          }) as const;
        return {
          id: bar,
          color: colors.handle,
          shape: { type: "strut", radius, from: across(-1), to: across(1) },
        };
      }),
    ],
    joints: [
      {
        id: "beam",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: down("max"),
        reverse: down("min"),
        strength: FREE_AXLE,
        carries: [
          "beam",
          ...ENDS.flatMap(({ seat, bar }) => [seat, `${bar}Post`, bar]),
        ],
        rides: null,
      },
    ],
    sites: ENDS.flatMap(
      ({ seat, bar, left, right, end, tip }): Site[] => [
        sitting({
          id: seat,
          // At the seat's inboard edge, where the rider's legs come over it.
          at: {
            part: "beam",
            align: { z: tip },
            offset: { y: seatTop, z: scaled(-end, dim("seatDepth")) },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -end, y: 0, z: 0 },
            },
          },
          width: dim("seatWidth"),
          depth: dim("seatDepth"),
        }),
        ...(
          [
            { id: left, side: -end },
            { id: right, side: end },
          ] as const
        ).map(
          ({ id, side }): Site => ({
            id,
            symmetry: "round",
            at: {
              part: bar,
              axes: "model",
              offset: { x: scaled(side, dim("gripOffset")) },
              facing: { out: { x: 0, y: 0, z: end } },
            },
            length: dim("gripLength"),
            aperture: dim("handleDiameter"),
          }),
        ),
      ],
    ),
  };
}
