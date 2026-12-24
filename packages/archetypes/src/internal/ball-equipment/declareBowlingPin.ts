import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BOWLING_PIN_FIGURES } from "./BOWLING_PIN_FIGURES";
import { BOWLING_PIN_PROFILE } from "./BOWLING_PIN_PROFILE";

type Dimension = AutoMovieArchetypeBowlingPin.Dimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const { INCH } = AutoMovieArchetypeUnits;

/**
 * The turned body from the floor to the round top, each piece up to a row of the
 * profile; a band of colour is a piece of its own.
 */
const PIECES = [
  { id: "foot", from: 0, to: 8, band: false },
  { id: "lower-band", from: 8, to: 9, band: true },
  { id: "neck", from: 9, to: 10, band: false },
  { id: "upper-band", from: 10, to: 11, band: true },
  { id: "head", from: 11, to: 14, band: false },
] as const;

/**
 * A turned wooden pin standing on its base, with two neck bands. The published
 * profile runs through base, belly, neck and head, so a pin of other sizes keeps
 * its curves between those four.
 */
export function declareBowlingPin(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBowlingPin.Affordance, Dimension> {
  const figures = BOWLING_PIN_FIGURES;
  const headDiameter = quantity<Dimension>("headDiameter");
  const radius = scaled(0.5, headDiameter);
  // The turned profile runs up to the middle of the round top.
  const middle = difference(quantity<Dimension>("height"), radius);
  const listedMiddle: number = figures.height - figures.headDiameter / 2;
  const rows: readonly {
    readonly listed: { readonly y: number; readonly across: number };
    readonly y: Measure;
    readonly across: Measure;
  }[] = [
    {
      listed: { y: 0, across: figures.baseDiameter },
      y: 0,
      across: quantity<Dimension>("baseDiameter"),
    },
    {
      listed: { y: figures.bellyHeight, across: figures.bellyDiameter },
      y: quantity<Dimension>("bellyHeight"),
      across: quantity<Dimension>("bellyDiameter"),
    },
    {
      listed: { y: figures.neckHeight, across: figures.neckDiameter },
      y: quantity<Dimension>("neckHeight"),
      across: quantity<Dimension>("neckDiameter"),
    },
    {
      listed: { y: listedMiddle, across: figures.headDiameter },
      y: middle,
      across: headDiameter,
    },
  ];
  const between = (share: number, low: Measure, high: Measure): Measure =>
    sum(scaled(1 - share, low), scaled(share, high));
  const stations = [
    ...BOWLING_PIN_PROFILE.map(([height, diameter]) => {
      const next: number = rows.findIndex(({ listed }) => listed.y > height * INCH);
      const low = rows[next - 1]!;
      const high = rows[next]!;
      return {
        y: between(
          (height * INCH - low.listed.y) / (high.listed.y - low.listed.y),
          low.y,
          high.y,
        ),
        outer: scaled(
          0.5,
          between(
            (diameter * INCH - low.listed.across) / (high.listed.across - low.listed.across),
            low.across,
            high.across,
          ),
        ),
      };
    }),
    { y: middle, outer: radius },
  ];
  const color: string = params.color ?? "#f7f2e9";
  const bandColor: string = params.bandColor ?? "#b12731";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bowlingPin",
    name: "ten-pin bowling pin",
    draw,
    parts: [
      ...PIECES.map(
        (
          { id, from, to, band },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
          id,
          color: band ? bandColor : color,
          shape: { type: "tube", stations: stations.slice(from, to + 1) },
        }),
      ),
      {
        id: "crown",
        color,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius },
            { y: radius, outer: radius, round: { radius } },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: middle } },
        child: { part: "crown" },
      },
    ],
    sites: touching([
      { id: "base", kind: "socket", at: { part: null } },
      {
        id: "belly",
        kind: "socket",
        at: { part: null, offset: { y: quantity<Dimension>("bellyHeight") } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
