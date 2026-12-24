import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { AircraftLength } from "./IAircraftPieces";

type Dimension = AutoMovieArchetypeAircraft.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Half the thickness of a surface's trailing edge, metres. Authored. */
const TRAILING: number = 0.003;

/** One stretch of a trailing edge, on both halves, that turns by itself. */
interface INotch {
  /** Its name on the `+X` half and on the `-X` half. */
  ids: readonly [string, string];

  /** Its inner end from the middle. */
  from: AircraftLength;

  /** Its outer end from the middle. */
  to: AircraftLength;

  /** Its chord. */
  chord: AircraftLength;
}

/**
 * A level plank such as a wing or a tailplane, with moving surfaces let into its
 * trailing edge.
 *
 * Each surface has a round nose about its hinge and tapers to a thin trailing
 * edge in line with the plank's, so that it turns in its notch and always leaves
 * the same gap.
 */
export function declareAircraftSurface(props: {
  id: string;
  color: string;
  half: AircraftLength;
  chord: AircraftLength;
  thickness: AircraftLength;
  /** Heights and place of the trailing edge: the middle layer's height. */
  middle: AircraftLength;
  trail: AircraftLength;
  gap: number;
  notches: readonly INotch[];
}): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  /** Where the surface of a notch turns. */
  hinge: (notch: INotch) => { y: AircraftLength; z: AircraftLength };
} {
  const { id, color, half, chord, thickness, middle, trail, gap, notches } =
    props;
  const nose = scaled<Dimension>(0.5, thickness);
  const hinge = (notch: INotch) => ({
    y: middle,
    z: sum<Dimension>(trail, difference<Dimension>(notch.chord, nose)),
  });
  /** The four corners of a notch from `-X` to `+X`. */
  const corners = (notch: INotch, sign: 1 | -1) => {
    const inner = scaled<Dimension>(sign, difference<Dimension>(notch.from, gap));
    const outer = scaled<Dimension>(sign, sum<Dimension>(notch.to, gap));
    const [start, end] = sign > 0 ? [inner, outer] : [outer, inner];
    const deep = sum<Dimension>(notch.chord, gap);
    return [
      { x: start, y: 0 },
      { x: start, y: deep },
      { x: end, y: deep },
      { x: end, y: 0 },
    ];
  };
  return {
    hinge,
    parts: [
      {
        id,
        color,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, half), y: 0 },
            ...[...notches].reverse().flatMap((notch) => corners(notch, -1)),
            ...notches.flatMap((notch) => corners(notch, 1)),
            { x: half, y: 0 },
            { x: half, y: chord },
            { x: scaled(-1, half), y: chord },
          ],
          depth: thickness,
        },
      },
      ...notches.flatMap((notch) =>
        notch.ids.map(
          (part): Node<IAutoMovieModelElement> => ({
            id: part,
            color,
            shape: {
              type: "extrusion",
              outer: [
                {
                  center: { x: 0, y: 0 },
                  radii: { x: nose, y: nose },
                  from: 90,
                  to: 270,
                  segments: 8,
                },
                { x: difference<Dimension>(notch.chord, nose), y: -TRAILING },
                { x: difference<Dimension>(notch.chord, nose), y: TRAILING },
              ],
              depth: difference<Dimension>(notch.to, notch.from),
            },
          }),
        ),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: middle, z: trail }, turn: { x: 90 } },
        child: { part: id, align: { z: "center" } },
      },
      ...notches.flatMap((notch) =>
        notch.ids.map(
          (part, side): Node<IAutoMovieModelConnection> => ({
            parent: {
              part: null,
              offset: {
                x: scaled(
                  side === 0 ? 0.5 : -0.5,
                  sum<Dimension>(notch.from, notch.to),
                ),
                ...hinge(notch),
              },
              turn: { y: 90 },
            },
            child: { part, align: { z: "center" } },
          }),
        ),
      ),
    ],
  };
}
