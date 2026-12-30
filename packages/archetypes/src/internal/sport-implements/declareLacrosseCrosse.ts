import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieCountedGroup,
} from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A round shaft on an oval rim. The pocket hangs behind the rim: strings that run
 * from it to the pocket's middle or, with a measured mesh, one limp bag laced to
 * the rim.
 */
export function declareLacrosseCrosse(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.lacrosseCrosse, ...params.colors };
  const laces = params.laces ?? 12;
  type Scope = Dimension | IAutoMovieCountedGroup.Index<"lace">;
  const angle = difference<Scope>(
    90,
    quotient<Scope>(scaled<Scope>(quantity("{lace}"), 360), quantity("{lace.count}")),
  );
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
  const strand: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Scope> = {
    id: "mesh-{lace}",
    color: colors.mesh,
    shape: {
      type: "strut",
      radius: string,
      from: { part: "rim", station: { arc: 0, angle } },
      to: { part: null, offset: { y: middle, z: scaled<Scope>(-1, pocket) } },
    },
  };
  const foot = quantity<Dimension>("meshFoot");
  // Two strings lie over each other where the mesh crosses, which is its wall.
  const bag: Node<IAutoMovieModelElement> = {
    id: "pocket-mesh",
    color: colors.mesh,
    shape: {
      type: "loft",
      closed: true,
      outer: [
        { y: 0, radius: { x: across, z: up }, segments: laces },
        { y: pocket, radius: foot, segments: laces },
      ],
      inner: [
        {
          y: 0,
          radius: {
            x: difference(across, scaled(2, string)),
            z: difference(up, scaled(2, string)),
          },
          segments: laces,
        },
        { y: pocket, radius: difference(foot, scaled(2, string)), segments: laces },
      ],
    },
    ...sheetOf(params.mesh, "z", []),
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
        color: colors.shaft,
        shape: {
          type: "strut",
          radius: scaled(0.5, depth),
          // From the rim's throat at its top.
          from: { part: "rim", station: { arc: 0, angle: 90 } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        // From the throat round, its lowest point resting on the floor.
        id: "rim",
        color: colors.rim,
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
            },
          ],
        },
      },
    ],
    fits: params.mesh === undefined ? [{ parts: ["rim"], depth: rim }] : [],
    groups: [{
      index: "lace",
      count: { name: "laces", value: laces, least: 3, reason: "A pocket needs at least three laces." },
      ...(params.mesh === undefined ? {
        each: { parts: [strand], fitParts: { 0: ["mesh-{lace}"] } },
      } : {
        atFirst: {
          parts: [bag],
          fits: [{ parts: ["rim", "pocket-mesh"], depth: rim }],
          connections: [{
            parent: { part: null, offset: { y: centre }, turn: { x: -90 } },
            child: { part: "pocket-mesh" },
          }],
        },
        each: {
          held: { "pocket-mesh": ["lace{lace}"] },
          sites: [{ id: "lace{lace}", at: { part: "rim", station: { arc: 0, angle } } }],
        },
      }),
    }],
    sites: touching([
      {
        // Where the lowest point of a ball lies whose surface meets the strings.
        id: "pocket",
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
        symmetry: "round",
        at: {
          part: "shaft",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: depth,
        length: difference(length, head),
      },
      {
        id: "blade",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: head,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeLacrosseCrosse.Dimension;
type Affordance = AutoMovieArchetypeLacrosseCrosse.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
