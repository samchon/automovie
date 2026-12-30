import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFoamRoller } from "../../models/gym/AutoMovieArchetypeFoamRoller";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { FOAM_ROLLER_COLOR } from "./FOAM_ROLLER_COLOR";
import { FOAM_ROLLER_UNITS } from "./FOAM_ROLLER_UNITS";

/** A roller lying along `X` on the floor, solid or with a bore through it. */
export function createFoamRoller(
  params: AutoMovieArchetypeFoamRoller.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const radius = scaled(0.5, diameter);
  const bored = params.bore !== undefined;
  const wall = {
    inner: scaled(0.5, quantity<Dimension>("bore")),
    outer: radius,
  } as const;
  const look = {
    id: "roller",
    color: params.color ?? FOAM_ROLLER_COLOR,
    surface: "foam",
    ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
  } as const;
  const roller: Node<IAutoMovieModelElement> = bored
    ? {
        ...look,
        shape: {
          type: "tube",
          stations: [
            { ...wall, y: scaled(-0.5, length) },
            { ...wall, y: scaled(0.5, length) },
          ],
        },
      }
    : {
        ...look,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-0.5, length), y: radius } },
          to: { part: null, offset: { x: scaled(0.5, length), y: radius } },
        },
      };
  const hands = [
    { id: "leftGrip", side: 1 },
    { id: "rightGrip", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "foamRoller",
    name: "foam roller",
    draw: {
      family: "foamRoller",
      units: FOAM_ROLLER_UNITS,
      seed,
      fixed: { length: params.length, diameter: params.diameter, bore: params.bore, mass: params.mass },
      limits: {
        ...authoredLimits<Dimension>(FOAM_ROLLER_UNITS, {
          length: "A roller has two ends.",
          diameter: "A roller is round.",
          mass: "The roller is weighed.",
        }),
        ...(bored
          ? {
              bore: {
                ...authoredLimit<Dimension>("m", "The bore runs through the roller."),
                maximum: "diameter" as const, open: "both" as const,
              },
            }
          : {}),
      },
    },
    parts: [roller],
    connections: bored
      ? [{ parent: { part: null, offset: { y: radius }, turn: { z: -90 } }, child: { part: "roller" } }]
      : [],
    sites: touching([
      { id: "top", at: { part: null, offset: { y: diameter } }, width: length, depth: radius },
      ...hands.map(({ id, side }): Node<IAutoMovieModelSite<Affordance>> => ({
        id,
        symmetry: "round",
        at: {
          part: null,
          offset: { x: scaled(scaled<never>(side, 0.25), length), y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter,
        length: scaled(0.5, length),
      })),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "foam" },
  };
}
type Affordance = AutoMovieArchetypeFoamRoller.Affordance;
type Dimension = AutoMovieArchetypeFoamRoller.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
