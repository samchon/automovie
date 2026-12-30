import type {
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import type { ICableMachineForm } from "./ICableMachineForm";

/**
 * The seat before a cable column, with the roller that holds the knees down or
 * the plates the feet press on.
 *
 * The sitter faces the column. A rail on the floor joins the seat to it.
 */
export function declareCableSeat(
  seat: AutoMovieArchetypeCableMachine.ISeat,
  colors: Readonly<Record<AutoMovieArchetypeCableMachine.Colored, string>>,
): ICableMachineForm {
  const tube = quantity<Dimension>("tube");
  const height = quantity<Dimension>("seatHeight");
  const width = quantity<Dimension>("seatWidth");
  const depth = quantity<Dimension>("seatDepth");
  const thickness = quantity<Dimension>("seatThickness");
  const front = scaled(-1, quantity<Dimension>("seatAhead"));
  const middle = difference(front, scaled(0.5, depth));
  const padY = sum(height, quantity<Dimension>("padRise"));
  const padZ = sum(front, quantity<Dimension>("padAhead"));
  const plateY = quantity<Dimension>("plateRise");
  const plateZ = scaled(-1, quantity<Dimension>("plateAhead"));
  const plateWidth = quantity<Dimension>("plateWidth");
  const plateLength = quantity<Dimension>("plateLength");
  const tilt = quantity<Dimension>("plateTilt");
  const { knees, plates } = seat;
  const feet = [
    { id: "leftFoot", part: "plate-left", side: 1, edge: "min" },
    { id: "rightFoot", part: "plate-right", side: -1, edge: "max" },
  ] as const;

  return {
    parts: [
      { id: "seat", color: colors.pads, shape: { type: "box", width, height: thickness, depth } },
      {
        id: "seat-post", color: colors.frame,
        shape: {
          type: "box", width: tube, depth: tube,
          height: difference(difference(height, thickness), tube),
        },
      },
      {
        id: "seat-rail", color: colors.frame,
        shape: {
          type: "box", width: tube, height: tube,
          depth: difference(scaled(-1, middle), scaled(0.5, tube)),
        },
      },
      ...(knees === undefined
        ? []
        : [
            {
              id: "knee-roller", color: colors.pads,
              shape: {
                type: "strut", radius: scaled(0.5, quantity<Dimension>("padDiameter")),
                from: { part: null, offset: { x: scaled(-0.5, width), y: padY, z: padZ } },
                to: { part: null, offset: { x: scaled(0.5, width), y: padY, z: padZ } },
              },
            } satisfies ICableMachineForm.Node<IAutoMovieModelElement>,
            {
              id: "knee-post", color: colors.frame,
              shape: {
                type: "strut", radius: scaled(0.5, quantity<Dimension>("padPost")),
                from: { part: null, offset: { y: tube, z: padZ } },
                to: { part: null, offset: { y: padY, z: padZ } },
              },
            } satisfies ICableMachineForm.Node<IAutoMovieModelElement>,
          ]),
      ...(plates === undefined
        ? []
        : feet.map(({ part }): ICableMachineForm.Node<IAutoMovieModelElement> => ({
            id: part, color: colors.footplates, surface: "rubber",
            shape: {
              type: "box", width: plateWidth, height: plateLength,
              depth: quantity<Dimension>("plateThickness"),
            },
          }))),
    ],
    connections: [
      { parent: { part: null, offset: { y: height, z: front } }, child: { part: "seat", align: { y: "max", z: "max" } } },
      { parent: { part: null, offset: { y: tube, z: middle } }, child: { part: "seat-post", align: { y: "min" } } },
      {
        parent: { part: null, offset: { z: scaled(-0.5, tube) } },
        child: { part: "seat-rail", align: { y: "min", z: "max" } },
      },
      ...(plates === undefined
        ? []
        : feet.map(({ part, side, edge }) => ({
            // A plate leans its top toward the column.
            parent: {
              part: null,
              offset: { x: scaled(scaled<never>(side, 0.5), quantity<Dimension>("plateGap")), y: plateY, z: plateZ },
              turn: { x: tilt },
            },
            child: { part, align: { x: edge, z: "min" as const } },
          }))),
    ],
    fits: knees === undefined
      ? []
      : [{ parts: ["knee-post", "knee-roller"], depth: scaled(0.5, quantity<Dimension>("padDiameter")) }],
    joints: [],
    couplings: [],
    lines: [],
    sites: [
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width, depth,
      }),
      ...(knees === undefined
        ? []
        : [{
            // The thighs press up against the roller's underside.
            id: "kneeRest", symmetry: "round", materialPart: "knee-roller",
            at: {
              part: null, offset: { y: padY, z: padZ },
              facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
            },
            radius: scaled(0.5, quantity<Dimension>("padDiameter")),
            length: width,
          } satisfies ICableMachineForm.Node<IAutoMovieModelSite<Affordance>>]),
      ...(plates === undefined
        ? []
        : feet.map((
          { id, part },
        ): ICableMachineForm.Node<IAutoMovieModelSite<Affordance>> => ({
            id,
            at: {
              part, align: { z: "min" },
              facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: plateWidth, depth: plateLength,
          }))),
    ],
  };
}
type Affordance = AutoMovieArchetypeCableMachine.Affordance;

type Dimension = AutoMovieArchetypeCableMachine.Dimension;
