import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrapBar } from "../../models/gym/AutoMovieArchetypeTrapBar";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TRAP_BAR_UNITS } from "./TRAP_BAR_UNITS";
import { declareBarSleeves } from "./declareBarSleeves";
import { drawBarSleeves } from "./drawBarSleeves";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * A hexagon to stand in, with a sleeve on either point and a handle across it at
 * each hand.
 *
 * The handles run from one slanted side to the other, so their length follows
 * from where they stand in the hexagon. Raised handles stand on them.
 */
export function createTrapBar(
  params: AutoMovieArchetypeTrapBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.trapBar, ...params.colors };
  const sleeves = declareBarSleeves(params.discs !== undefined, colors);
  const drawn = drawBarSleeves(params);
  const raised = params.raise !== undefined;
  const point = scaled(0.5, quantity<Dimension>("between"));
  const corner = scaled(0.5, quantity<Dimension>("flat"));
  const deep = scaled(0.5, quantity<Dimension>("width"));
  const hand = scaled(0.5, quantity<Dimension>("spacing"));
  const reach = quantity<Dimension>("reach");
  const raise = quantity<Dimension>("raise");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const at = (x: Length, y: Length, z: Length): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x, y, z },
  });
  const rod = (
    id: string, radius: Length, from: Node<IAutoMovieModelAnchor>, to: Node<IAutoMovieModelAnchor>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.frame,
    shape: { type: "strut", radius, from, to, round: true },
  });
  const ends = [
    { name: "front", side: 1 },
    { name: "rear", side: -1 },
  ] as const;
  const hands = [
    { name: "left", side: 1, low: "leftGrip", high: "leftHighGrip" },
    { name: "right", side: -1, low: "rightGrip", high: "rightHighGrip" },
  ] as const;
  const tube = scaled(0.5, quantity<Dimension>("tube"));
  const thin = scaled(0.5, handleDiameter);
  const frame: Node<IAutoMovieModelElement>[] = [
    ...ends.flatMap(({ name, side }) => [
      rod(`frame-${name}`, tube, at(scaled(-1, corner), 0, scaled(side, deep)), at(corner, 0, scaled(side, deep))),
      ...hands.map((one) => rod(
        `frame-${name}-${one.name}`, tube,
        at(scaled(one.side, corner), 0, scaled(side, deep)), at(scaled(one.side, point), 0, 0),
      )),
    ]),
    ...hands.flatMap(({ name, side }) => {
      const x = scaled(side, hand);
      return [
        rod(`handle-${name}`, thin, at(x, 0, scaled(-1, reach)), at(x, 0, reach)),
        ...(raised
          ? [
              rod(`high-${name}`, thin, at(x, raise, scaled(-1, reach)), at(x, raise, reach)),
              ...ends.map((end) => rod(
                `riser-${name}-${end.name}`, thin,
                at(x, 0, scaled(end.side, reach)), at(x, raise, scaled(end.side, reach)),
              )),
            ]
          : []),
      ];
    }),
  ];
  const grip = (
    id: Affordance,
    part: string,
    side: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    symmetry: "round",
    at: {
      part,
      axes: "model",
      facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
    aperture: handleDiameter,
    length: scaled(2, reach),
  });

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trapBar",
    name: "trap bar",
    draw: {
      family: "trapBar",
      units: TRAP_BAR_UNITS,
      seed,
      fixed: {
        ...drawn.fixed,
        mass: params.mass, width: params.width, flat: params.flat, tube: params.tube,
        spacing: params.spacing, handleDiameter: params.handleDiameter, raise: params.raise,
      },
      limits: {
        ...drawn.limits,
        ...authoredLimits<Dimension>(TRAP_BAR_UNITS, {
          mass: "The bar is weighed.",
          width: "A body stands inside the frame.",
          flat: "The front and the rear of the frame run across.",
          tube: "The frame is of bars.",
          handleDiameter: "A hand closes round the handle.",
        }),
        spacing: {
          ...authoredLimit<Dimension>("m", "The handles run between the slanted sides."),
          minimum: "flat", maximum: "between", open: "maximum",
        },
        ...(raised
          ? {
              raise: {
                ...authoredLimit<Dimension>("m", "The raised handle clears the low one."),
                minimum: "handleDiameter" as const, open: "both" as const,
              },
            }
          : {}),
      },
      laws: {
        ...drawn.laws,
        reach: {
          operator: "*",
          left: deep,
          right: {
            operator: "/",
            left: difference(quantity<Dimension>("between"), quantity<Dimension>("spacing")),
            right: difference(quantity<Dimension>("between"), quantity<Dimension>("flat")),
          },
        },
      },
      constraints: drawn.constraints,
    },
    parts: [...frame, ...sleeves.parts],
    fits: [
      ...sleeves.fits,
      // The frame's tubes and its handles are welded into each other's axes.
      {
        parts: [...frame.map(({ id }) => id), "sleeve-left", "sleeve-right"],
        depth: { operator: "max", left: tube, right: thin },
      },
    ],
    connections: sleeves.connections,
    joints: sleeves.joints,
    sites: touching([
      ...hands.flatMap(({ name, side, low, high }) => [
        grip(low, `handle-${name}`, side),
        ...(raised ? [grip(high, `high-${name}`, side)] : []),
      ]),
      ...sleeves.sites,
    ]),
    physics: {
      shares: [
        { parts: [...frame.map(({ id }) => id), "sleeve-left", "sleeve-right"], mass: quantity<Dimension>("mass") },
      ],
      material: "steel",
    },
  };
}
type Affordance = AutoMovieArchetypeTrapBar.Affordance;
type Dimension = AutoMovieArchetypeTrapBar.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
