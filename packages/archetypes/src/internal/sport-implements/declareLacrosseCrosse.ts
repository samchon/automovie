import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";

type Dimension = AutoMovieArchetypeStick.Dimension;
type Affordance = AutoMovieArchetypeLacrosseCrosse.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Bars of the rim, and as many strings or lacing points on it. */
const BARS: number = 12;

/** Where the rim's bars meet, by the angle on its oval, degrees. */
const CORNERS: readonly number[] = Array.from(
  { length: BARS },
  (_, index) => 90 - (index * 360) / BARS,
);

/**
 * A round shaft on an oval rim. The pocket hangs behind the rim: strings that run
 * from it to the pocket's middle or, with a measured mesh, one limp bag laced to
 * the rim.
 */
export function declareLacrosseCrosse(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const length = quantity<Dimension>("length");
  const head = quantity<Dimension>("head");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const rim = quantity<Dimension>("rim");
  const string = quantity<Dimension>("string");
  const pocket = quantity<Dimension>("pocketDepth");
  const middle = scaled(0.5, head);
  /** From the head's middle to the rim's centre line, across and up. */
  const across = quantity<Dimension>("rimReach");
  const up = difference(middle, scaled(0.5, rim));
  const centre = sum(middle, scaled(0.5, rim));
  const strings: Node<IAutoMovieModelElement>[] = CORNERS.map(
    (angle, index) => ({
      id: `mesh-${index}`,
      color: "#aeb2b0",
      shape: {
        type: "strut",
        radius: string,
        from: { part: "rim", station: { arc: 0, angle } },
        to: { part: null, offset: { y: middle, z: scaled(-1, pocket) } },
      },
    }),
  );
  const bag: Node<IAutoMovieModelElement> = {
    id: "pocket-mesh",
    color: "#aeb2b0",
    shape: {
      type: "loft",
      closed: true,
      outer: [
        { y: 0, radius: { x: across, z: up }, segments: BARS },
        { y: pocket, radius: scaled(4, string), segments: BARS },
      ],
      inner: [
        {
          y: 0,
          radius: {
            x: difference(across, scaled(2, string)),
            z: difference(up, scaled(2, string)),
          },
          segments: BARS,
        },
        { y: pocket, radius: scaled(2, string), segments: BARS },
      ],
    },
    ...sheetOf(
      params.mesh,
      "z",
      CORNERS.map((_, index) => `lace${index}`),
    ),
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lacrosseCrosse",
    name: "lacrosse crosse",
    draw,
    parts: [
      {
        id: "shaft",
        color: "#28323d",
        shape: {
          type: "strut",
          radius: scaled(0.5, depth),
          // From the rim's throat at its top.
          from: { part: "rim", station: { arc: 0, angle: 90 } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        // Rounded bars from the throat, the lowest resting on the floor.
        id: "rim",
        color: "#d2d2cb",
        shape: {
          type: "path",
          radius: rim,
          closed: true,
          round: true,
          points: [
            {
              center: { x: 0, y: centre },
              radii: { x: across, y: up },
              from: 90,
              to: -270,
              segments: BARS,
            },
          ],
        },
      },
      ...(params.mesh === undefined ? strings : [bag]),
    ],
    connections:
      params.mesh === undefined
        ? []
        : [
            {
              // The bag's mouth lies in the rim and its depth behind it.
              parent: {
                part: null,
                offset: { y: centre },
                turn: { x: -90 },
              },
              child: { part: "pocket-mesh" },
            },
          ],
    sites: touching([
      {
        // Where the lowest point of a ball lies whose surface meets the strings.
        id: "pocket",
        kind: "surface",
        at: {
          part: null,
          offset: {
            y: difference(
              middle,
              scaled(0.5, quantity<Dimension>("ballDiameter")),
            ),
            z: difference(quantity<Dimension>("ballSeat"), pocket),
          },
        },
      },
      {
        id: "scoop",
        kind: "surface",
        direction: "normal",
        // On the face of the rim's lowest bar, which rests on the floor.
        at: {
          part: "rim",
          station: { arc: 0, angle: -90 },
          axes: "model",
          offset: { z: rim },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: scaled(2, rim),
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: depth,
        length: difference(length, head),
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: head,
      },
      ...(params.mesh === undefined
        ? []
        : CORNERS.map(
            (angle, index): Node<IAutoMovieModelSite<Affordance>> => ({
              id: `lace${index}` as const,
              kind: "socket",
              at: { part: "rim", station: { arc: 0, angle } },
            }),
          )),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
