import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A head whose face leans back by its loft, with a hosel at its heel and the
 * shaft and grip rising from it along +Y. The sole turns about the heel by what
 * the lie leaves of a right angle.
 *
 * @param draw The sizes.
 * @param params The club, with the back that its name or its author gives the head, and
 *   its colors.
 */
export function declareGolfClub(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeGolfClub.IParams &
    Required<Pick<AutoMovieArchetypeGolfClub.IParams, "back">> & {
      readonly colors: Readonly<Record<AutoMovieArchetypeGolfClub.Colored, string>>;
    },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  Dimension
> {
  const { colors } = params;
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("headHeight");
  const width = quantity<Dimension>("headWidth");
  const half = scaled(0.5, quantity<Dimension>("headDepth"));
  const fall = scaled(0.5, quantity<Dimension>("setback"));
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const gripLength = quantity<Dimension>("gripLength");
  const neck = sum(height, quantity<Dimension>("hoselLength"));
  const held = difference(length, gripLength);
  // A right-handed player's toe points to -X when the face looks along +Z.
  const right = params.hand !== "left";
  // An upright back stands still while the face leans away from it.
  const back = params.back === "upright" ? 0 : fall;
  const hands = [
    { name: "primaryGrip", share: 1 / 4 },
    { name: "supportGrip", share: 3 / 4 },
  ] as const;
  const facing = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "golfClub",
    name: params.kind ?? "golf club",
    draw,
    // A stated lie lets the toe down, and the club stands on it.
    stands: true,
    parts: [
      {
        // Its side seen from the heel: the face's edge first, up from the sole.
        id: "head",
        color: colors.head,
        density: params.headDensity,
        shape: {
          type: "extrusion",
          outer: [
            { x: sum(half, fall), y: 0 },
            { x: difference(half, fall), y: height },
            { x: scaled(-1, sum(half, back)), y: height },
            { x: difference(back, half), y: 0 },
          ],
          depth: width,
        },
      },
      {
        id: "hosel",
        color: colors.shaft,
        surface: "steel",
        density: params.headDensity,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("hoselDiameter")),
          from: { part: null, offset: { y: scaled(0.5, height) } },
          to: { part: null, offset: { y: neck } },
        },
      },
      {
        id: "shaft",
        color: colors.shaft,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("shaftDiameter")),
          from: { part: null, offset: { y: neck } },
          to: { part: null, offset: { y: held } },
        },
      },
      {
        id: "grip",
        color: colors.grip,
        shape: {
          type: "strut",
          radius: scaled(0.5, gripDiameter),
          from: { part: null, offset: { y: held } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    // The hosel starts in the head's heel.
    fits: [{ parts: ["head", "hosel"], depth: scaled(0.5, quantity<Dimension>("hoselDiameter")) }],
    connections: [
      {
        // The heel's foot is on the shaft's line, and the sole turns about it.
        parent: {
          part: null,
          turn: { z: scaled(right ? 1 : -1, quantity<Dimension>("lean")) },
        },
        child: {
          part: "head",
          align: { z: right ? "min" : "max" },
          turn: { y: 90 },
        },
      },
    ],
    relations: [
      { type: "apart", things: ["grip"], from: ["hosel", "head"] },
      { type: "on", things: ["shaft"], of: "hosel" },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing },
        aperture: gripDiameter,
        length: gripLength,
      },
      ...hands.map(
        ({
          name,
          share,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeGolfClub.Affordance>> => ({
          id: name,
          symmetry: "round",
          at: {
            part: "grip",
            axes: "model",
            align: { y: { share } },
            facing,
          },
          aperture: gripDiameter,
          length: scaled(0.5, gripLength),
        }),
      ),
      {
        id: "face",
        // The edge's own +X runs up the face; the quarter turn takes it to the heel.
        at: {
          part: "head",
          station: { edge: 0, at: 0.5 },
          turn: { y: right ? -90 : 90 },
        },
        width,
      },
      {
        id: "head",
        at: {
          part: "head",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeGolfClub.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
