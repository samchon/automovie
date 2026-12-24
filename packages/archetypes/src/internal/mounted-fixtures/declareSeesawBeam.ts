import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { SEESAW_BEAM_UNITS } from "./SEESAW_BEAM_UNITS";
import { sitting } from "../contact-surfaces/sitting";

type Dimension = AutoMovieArchetypeSeesaw.BeamDimension;
type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeSeesaw.BeamAffordance>,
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
 * A beam centred on its pivot, with a seat and a handle bar at each end. Each
 * rider faces the pivot.
 */
export function declareSeesawBeam(
  params: AutoMovieArchetypeSeesaw.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeesaw.BeamAffordance,
  Dimension
> {
  const {
    length, beamMass: mass, beamWidth, beamDepth, seatWidth, seatDepth, seatThickness,
    handleRise, handleInset, handleDiameter, gripOffset, gripLength,
  } = params;
  const seatTop = sum(scaled(0.5, dim("beamDepth")), dim("seatThickness"));
  const barHeight = sum(seatTop, dim("handleRise"));
  const radius = scaled(0.5, dim("handleDiameter"));
  const halfSpan = sum(dim("gripOffset"), scaled(0.5, dim("gripLength")));
  /** From an end inboard over its seat to its handle. */
  const inboard = sum(dim("seatDepth"), dim("handleInset"));
  return {
    type: "model",
    location: params.location,
    id: `${params.id ?? "seesaw"}-beam`,
    name: "seesaw beam",
    draw: authoredDraw<Dimension>(
      "seesawBeam",
      SEESAW_BEAM_UNITS,
      {
        length, mass, beamWidth, beamDepth, seatWidth, seatDepth, seatThickness,
        handleRise, handleInset, handleDiameter, gripOffset, gripLength,
      },
      undefined,
      [
        // An order along the beam: two handles past one another are apart too.
        {
          terms: {
            length: 1,
            seatDepth: -2,
            handleInset: -2,
            handleDiameter: -1,
          },
          minimum: 0.001,
          reason: "The two handles stand on their own sides of the pivot.",
        },
        // The holds lie on the bar's axis, level with the post's top, so they
        // touch the post even where they cross it.
        {
          terms: { gripOffset: 1, gripLength: -0.5, handleDiameter: -0.5 },
          minimum: 0,
          reason: "Each hand holds the bar on its own side of the post.",
        },
      ],
    ),
    relations: ENDS.flatMap(({ seat, bar }) => [
      { type: "apart" as const, things: [seat], from: [`${bar}Post`, bar] },
      { type: "on" as const, things: [`${bar}Post`], of: "beam" },
    ]),
    connections: [
      { parent: { part: null }, child: { part: "beam" } },
      ...ENDS.map(({ seat, tip }) => ({
        parent: { part: "beam", align: { y: "max" as const, z: tip } },
        child: { part: seat, align: { y: "min" as const, z: tip } },
      })),
    ],
    parts: [
      {
        id: "beam",
        color: "#ffb703",
        shape: {
          type: "box",
          width: dim("beamWidth"),
          height: dim("beamDepth"),
          depth: dim("length"),
        },
      },
      ...ENDS.map(({ seat }): Element => ({
        id: seat,
        color: "#e04028",
        shape: {
          type: "box",
          width: dim("seatWidth"),
          height: dim("seatThickness"),
          depth: dim("seatDepth"),
        },
      })),
      ...ENDS.map(({ end, tip, bar }): Element => ({
        id: `${bar}Post`,
        color: "#333333",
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
          color: "#333333",
          shape: { type: "strut", radius, from: across(-1), to: across(1) },
        };
      }),
    ],
    sites: touching(ENDS.flatMap(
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
            grip: "power",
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
    )),
    physics: { mass: dim("mass"), material: "steel" },
  };
}
