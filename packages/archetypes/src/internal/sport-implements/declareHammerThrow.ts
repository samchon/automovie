import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A metal head on the floor with its wire upright and a two-hand handle: a grip
 * across the top, held by a brace from either end to the loop at the wire's end.
 * The length runs from the grip's inside to the head's far end.
 */
export function declareHammerThrow(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeHammerThrow.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.hammerThrow, ...params.colors };
  const length = quantity<Dimension>("length");
  const grip = quantity<Dimension>("handleDiameter");
  const width = quantity<Dimension>("handleWidth");
  /** Where the wire's loop takes the handle. */
  const loop: Node<IAutoMovieModelAnchor> = {
    part: null,
    offset: { y: difference(length, quantity<Dimension>("handleDepth")) },
  };
  /** One end of the grip, whose inside is the length's end. */
  const end = (side: number): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x: scaled(scaled<Dimension>(side, 0.5), width), y: sum(length, scaled(0.5, grip)) },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hammerThrow",
    name: params.kind === undefined ? "hammer" : `${params.kind}'s hammer`,
    draw,
    parts: [
      {
        id: "head",
        color: colors.head,
        shape: {
          type: "sphere",
          radius: scaled(0.5, quantity<Dimension>("diameter")),
        },
      },
      {
        id: "wire",
        color: colors.wire,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("wireDiameter")),
          from: { part: "head", align: { y: "max" } },
          to: loop,
        },
      },
      ...([
        ["brace-left", 1],
        ["brace-right", -1],
      ] as const).map(
        ([id, side]): Node<IAutoMovieModelElement> => ({
          id,
          color: colors.handle,
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity<Dimension>("braceDiameter")),
            from: loop,
            to: end(side),
          },
        }),
      ),
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "strut",
          radius: scaled(0.5, grip),
          from: end(-1),
          to: end(1),
        },
      },
    ],
    // The braces are bent out of the wire's loop and round the handle's ends.
    fits: [
      {
        parts: ["wire", "brace-left", "brace-right", "handle"],
        depth: { operator: "max", left: scaled(0.5, grip), right: scaled(0.5, quantity<Dimension>("braceDiameter")) },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
    ],
    relations: [
      { type: "apart", things: ["brace-left", "brace-right", "handle"], from: ["head"] },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: grip,
        length: width,
      },
      {
        id: "head",
        at: { part: "head", facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeHammerThrow.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
