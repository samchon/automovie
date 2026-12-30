import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPRINGBOARD_SHARES } from "./SPRINGBOARD_SHARES";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * An arched deck over a base, sprung between them, that a vaulter runs up along
 * `+Z` and takes off from with both feet.
 *
 * The deck rises from its run-up edge to its crest and runs on level. It turns
 * down about that edge as its springs are pressed.
 *
 * A staging presses the deck down at the landing and lets it come up again.
 */
export function declareSpringboard(
  draw: IAutoMovieModelDraw<Dimension>,
  params: Pick<AutoMovieArchetypeSpringboard.IParams, "location" | "id" | "springs" | "rows" | "press" | "colors">,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSpringboard.Affordance, Dimension> {
  const colors = { ...TRAINING_COLORS.springboard, ...params.colors };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const front = quantity<Dimension>("front");
  const crest = quantity<Dimension>("crest");
  const deck = quantity<Dimension>("deck");
  const base = quantity<Dimension>("base");
  // The outline's X runs with the run-up from the board's run-up edge.
  const face = (drop: Length): Corner[] => [
    { x: 0, y: difference(front, drop) },
    { bow: { x: 0, y: quantity<Dimension>("arch") } },
    { x: crest, y: difference(height, drop) },
    { x: length, y: difference(height, drop) },
  ];
  const back = scaled(-0.5, length);
  const count = params.springs ?? SPRINGBOARD_SHARES.springs;
  type Scope = Dimension | IAutoMovieCountedGroup.Index<"spring">;
  const index = { dimension: "{spring}" } as const;
  const fraction = quotient<Scope>(sum<Scope>(index, 0.5), count);
  const x = scaled<Scope>(difference<Scope>(fraction, 0.5), width);
  const springs = (params.rows ?? SPRINGBOARD_SHARES.rows).map(
    (share, row): IAutoMovieModelDeclaration.IGroup<Dimension> => {
      const z = sum(back, scaled(share, crest));
      const from = { part: null, offset: { x, y: base, z } };
      return {
        index: "spring",
        count: { name: "springs", value: count, least: 1, reason: "A spring in each row gives the lift." },
        each: {
          lines: [{
            id: `spring-${row + 1}-{spring.next}`,
            color: colors.springs,
            radius: scaled(0.5, quantity<Dimension>("spring")),
            from,
            to: { part: "board", cast: { from, toward: { x: 0, y: 1, z: 0 } } },
          }],
        },
      };
    },
  );
  return {
    type: "model", location: params.location, id: params.id ?? "springboard",
    name: "springboard",
    draw,
    parts: [
      {
        id: "board",
        color: colors.board,
        shape: { type: "extrusion", outer: [...face(deck).reverse(), ...face(0)], depth: width },
      },
      {
        id: "base",
        color: colors.base,
        shape: { type: "box", width, height: base, depth: quantity<Dimension>("baseLength") },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: back }, turn: { y: -90 } },
        child: { part: "board" },
      },
      {
        parent: { part: null, offset: { z: scaled(0.5, length) } },
        child: { part: "base", align: { y: "min", z: "max" } },
      },
    ],
    groups: springs,
    joints: [
      {
        id: "press",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: front, z: back },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: params.press ?? SPRINGBOARD_SHARES.press,
        reverse: 0,
        carries: ["board"],
      },
    ],
    sites: touching([
      {
        id: "top",
        // The level run about the crest, where the board gives most.
        at: {
          part: "board",
          axes: "model",
          offset: { y: height, z: crest },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: scaled(2, difference(length, crest)),
      },
    ]),
    // Read at rest and with the springs pressed down.
    relations: [
      { type: "above", things: ["board"] },
      { type: "apart", things: ["board"], from: ["base"] },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "wood" },
  };
}
type Dimension = AutoMovieArchetypeSpringboard.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Corner = IAutoMovieModelDeclaration.INode<IAutoMovieModelOutlinePoint, Dimension>;
