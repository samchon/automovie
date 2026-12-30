import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A stick flat at the front and rounded behind, whose head is bent into a J: a
 * quarter turn from the heel to the floor and another up to the toe. The shaft
 * narrows from the head to a round grip that lies flush with the face.
 */
export function declareFieldHockeyStick(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeFieldHockeyStick.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.fieldHockeyStick, ...params.colors };
  const length = quantity<Dimension>("length");
  const head = quantity<Dimension>("head");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const edge = quantity<Dimension>("edge");
  const ridge = quantity<Dimension>("ridge");
  const grip = quantity<Dimension>("handleDiameter");
  const toeLength = quantity<Dimension>("toeLength");
  const bend = scaled(0.5, toeLength);
  const foot = difference(length, quantity<Dimension>("gripLength"));
  /** How much narrower the back is than the face, on either side. */
  const fall = scaled(0.5, difference(width, ridge));
  /** The middle of the bend, whose outer side runs up into the shaft's. */
  const middle = difference(scaled(0.5, width), bend);
  const inner = difference(bend, width);
  const quarter = (
    id: string,
    from: number,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.stick,
    shape: {
      type: "tube",
      stations: [
        {
          y: scaled(-1, depth),
          outer: difference(bend, fall),
          inner: sum(inner, fall),
        },
        { y: scaled(-1, edge), outer: bend, inner },
        { y: 0, outer: bend, inner },
      ],
      arc: { from, to: sum<Dimension>(from, 90) },
    },
  });
  const broad = (y: Bind): Node<IAutoMovieVector3>[] =>
    section(y, width, depth, edge, ridge);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "fieldHockeyStick",
    name: "field hockey stick",
    draw,
    parts: [
      quarter("head", 0),
      quarter("toe", 90),
      {
        id: "heel",
        color: colors.stick,
        shape: { type: "loft", outer: [broad(bend), broad(head)] },
      },
      {
        id: "shaft",
        color: colors.stick,
        shape: {
          type: "loft",
          outer: [
            broad(head),
            section(foot, grip, grip, scaled(0.5, grip), scaled(0.5, grip)),
          ],
        },
      },
      {
        id: "handle",
        color: colors.grip,
        shape: {
          type: "strut",
          radius: scaled(0.5, grip),
          from: { part: null, offset: { y: foot, z: scaled(-0.5, grip) } },
          to: { part: null, offset: { y: length, z: scaled(-0.5, grip) } },
        },
      },
    ],
    connections: [
      ...["head", "toe"].map(
        (part): Node<IAutoMovieModelConnection> => ({
          // The bend's axis runs out of the face, its first quarter at the heel.
          parent: {
            part: null,
            offset: { x: middle, y: bend },
            turn: { x: 90 },
          },
          child: { part },
        }),
      ),
      ...["heel", "shaft"].map(
        (part): Node<IAutoMovieModelConnection> => ({
          parent: { part: null },
          child: { part },
        }),
      ),
    ],
    relations: [{ type: "apart", things: ["handle"], from: ["heel"] }],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: {
            y: scaled(0.5, sum(length, head)),
            z: scaled(-0.5, grip),
          },
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: grip,
        length: difference(length, head),
      },
      {
        id: "blade",
        at: {
          part: null,
          offset: { x: middle, y: scaled(0.5, width) },
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: -1, y: 0, z: 0 },
          },
        },
        width: toeLength,
        depth: width,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeFieldHockeyStick.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * A level section whose flat face lies at the front, with straight edges and a
 * back that narrows behind them.
 */
const section = (
  y: Bind,
  width: Bind,
  depth: Bind,
  edge: Bind,
  ridge: Bind,
): Node<IAutoMovieVector3>[] => [
  { x: scaled(-0.5, ridge), y, z: scaled(-1, depth) },
  { x: scaled(0.5, ridge), y, z: scaled(-1, depth) },
  { x: scaled(0.5, width), y, z: scaled(-1, edge) },
  { x: scaled(0.5, width), y, z: 0 },
  { x: scaled(-0.5, width), y, z: 0 },
  { x: scaled(-0.5, width), y, z: scaled(-1, edge) },
];
