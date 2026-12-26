import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BALANCE_COLORS } from "./BALANCE_COLORS";

/**
 * A long rod along X with a grip for each hand, mirrored about its middle.
 *
 * With a measured `drop` it runs level between the hands and falls away from each
 * by the square of the distance to its end.
 *
 * The pole keeps this shape however it is moved.
 */
export function declareBalancePole(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeBalancePole.Dimension>,
  params: Pick<AutoMovieArchetypeBalancePole.IParams, "location" | "id" | "drop" | "colors">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const colors = { ...BALANCE_COLORS.balancePole, ...params.colors };
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const grip = { dimension: "grip" } as const;
  const mass = { dimension: "mass" } as const;
  const hand = { dimension: "hand" } as const;
  const hands = [
    { id: "leftGrip", x: { operator: "*", left: 0.5, right: grip } },
    { id: "rightGrip", x: { operator: "*", left: -0.5, right: grip } },
  ] as const;
  type Dimension = AutoMovieArchetypeBalancePole.Dimension;
  const radius = scaled(0.5, diameter);
  const beyond = scaled(0.5, difference(length, grip));
  const bent = [-1, 1].flatMap((side) => {
    const half = Array.from({ length: PIECES + 1 }, (_, index) => {
      const share = index / PIECES;
      return {
        x: scaled(side, sum(scaled(0.5, grip), scaled(share, beyond))),
        y: scaled(-share * share, quantity<Dimension>("drop")),
        z: 0,
      };
    });
    return side < 0 ? half.reverse() : half;
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "balancePole",
    name: "balancing pole",
    draw,
    parts: [
      {
        id: "pole",
        color: colors.pole,
        shape: params.drop !== undefined
          ? { type: "path", radius, points: bent }
          : {
              type: "strut",
              radius,
              from: {
                part: null,
                offset: { x: { operator: "*", left: -0.5, right: length } },
              },
              to: {
                part: null,
                offset: { x: { operator: "*", left: 0.5, right: length } },
              },
            },
      },
    ],
    connections: params.drop === undefined
      ? []
      : [{ parent: { part: null }, child: { part: "pole" } }],
    sites: touching(
      hands.map((hold) => ({
        id: hold.id,
        symmetry: "round",
        at: {
          part: "pole",
          axes: "model",
          offset: { x: hold.x },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        length: hand,
        aperture: diameter,
      })),
    ),
    relations: [
      {
        type: "inside",
        things: hands.map(({ id }) => ({ site: id })),
        of: "pole",
      },
    ],
    physics: { mass, material: "wood" },
  };
}

/** Straight pieces of a drooping pole from a hand to its end. */
const PIECES: number = 8;
