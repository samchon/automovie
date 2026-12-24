import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A cigar-shaped head lying across the foot of a cane, with a wrapped grip and a
 * wrist sling at the top.
 *
 * The cane goes into the head as far as its middle. Where the author measured
 * its whip, the cane bends between the head and the grip, and the head rides its
 * lowest link on a hinge that does not turn.
 */
export function declarePoloMallet(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePoloMallet.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const headLength = quantity<Dimension>("headLength");
  const headDiameter = quantity<Dimension>("headDiameter");
  const length = quantity<Dimension>("length");
  const gripLength = quantity<Dimension>("gripLength");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const slingHeight = quantity<Dimension>("slingHeight");
  const slingDiameter = quantity<Dimension>("slingDiameter");
  const half = scaled(0.5, slingHeight);
  const radius = scaled(0.5, headDiameter);
  const reach = scaled(0.5, difference(headLength, headDiameter));
  // From the middle of the head along its own length, the end at +X raised.
  const end = (side: number): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y: radius },
    turn: { z: quantity<Dimension>("headLean") },
    reach: { x: scaled(side, reach) },
  });
  const upTo = (part: string, y: Measure): Node<IAutoMovieModelAnchor> => ({
    part: null,
    cast: {
      from: part === "head" ? { part } : { part, align: { y: "max" } },
      toward: { x: 0, y: 1, z: 0 },
      stop: { plane: { part: null, offset: { y } } },
    },
  });
  const held = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  const { whip } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "poloMallet",
    name: "poloMallet",
    draw,
    // A leaning head stands on its lower end.
    stands: true,
    parts: [
      {
        id: "head",
        color: "#d9c7a0",
        density: params.headDensity,
        shape: { type: "strut", radius, round: true, from: end(-1), to: end(1) },
      },
      {
        id: "shaft",
        color: "#c8a86b",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("caneDiameter")),
          from: { part: "head" },
          to: upTo("head", difference(length, gripLength)),
        },
      },
      {
        id: "grip",
        color: "#2b2622",
        shape: {
          type: "strut",
          radius: scaled(0.5, gripDiameter),
          from: { part: "shaft", align: { y: "max" } },
          to: upTo("shaft", length),
        },
      },
      {
        // A square loop hanging by one corner down the back of the grip.
        id: "sling",
        color: "#4a3b2a",
        shape: {
          type: "path",
          radius: scaled(0.5, slingDiameter),
          closed: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: half, y: scaled(-1, half), z: 0 },
            { x: 0, y: scaled(-1, slingHeight), z: 0 },
            { x: scaled(-1, half), y: scaled(-1, half), z: 0 },
          ],
        },
      },
    ],
    connections: [
      {
        parent: {
          part: "grip",
          align: { y: "max" },
          axes: "model",
          offset: { z: scaled(-0.5, sum(gripDiameter, slingDiameter)) },
        },
        child: { part: "sling" },
      },
    ],
    relations: [
      { type: "apart", things: ["grip"], from: ["head"] },
      { type: "apart", things: ["sling"], from: ["grip"] },
    ],
    ...(whip === undefined
      ? {}
      : {
          bends: [
            {
              id: "whip",
              part: "shaft",
              about: { x: 1, y: 0, z: 0 },
              ...whip,
            } satisfies IAutoMovieModelBend,
          ],
          joints: [
            {
              id: "headSeat",
              kind: "hinge",
              at: { part: "shaft", align: { y: "min" } },
              carries: ["head"],
            } satisfies Node<IAutoMovieModelJoint<Affordance>>,
          ],
        }),
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing: held },
        grip: "power",
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "sling",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "sling",
          offset: { y: scaled(-1, half) },
          facing: held,
        },
        grip: "power",
        aperture: slingHeight,
        length: slingHeight,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          axes: "model",
          offset: { z: radius },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headLength,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
type Dimension = AutoMovieArchetypePoloMallet.Dimension;
type Affordance = AutoMovieArchetypePoloMallet.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
