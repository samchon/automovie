import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCurlBar } from "../../models/gym/AutoMovieArchetypeCurlBar";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { CURL_BAR_UNITS } from "./CURL_BAR_UNITS";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";
import { declareBarSleeves } from "./declareBarSleeves";
import { drawBarSleeves } from "./drawBarSleeves";

/**
 * A bar bent into a shallow W, with a slanted grip on either side of each bend.
 *
 * From the level middle each half falls by the camber along its inner grip and
 * rises back to the sleeves' axis along its outer one.
 */
export function createCurlBar(
  params: AutoMovieArchetypeCurlBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.curlBar, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const sleeves = declareBarSleeves(params.discs !== undefined, colors);
  const drawn = drawBarSleeves(params);
  const first = scaled(0.5, quantity<Dimension>("middle"));
  const second = sum(first, quantity<Dimension>("inner"));
  const third = sum(second, quantity<Dimension>("outer"));
  type Corner = Node<IAutoMovieModelAnchor>;
  const corners = (side: 1 | -1): readonly [Corner, Corner, Corner, Corner] => [
    { part: null, offset: { x: scaled(side, first) } },
    {
      part: null,
      offset: {
        x: scaled(side, second),
        y: scaled(-1, quantity<Dimension>("camber")),
      },
    },
    { part: null, offset: { x: scaled(side, third) } },
    {
      part: null,
      offset: { x: scaled(scaled<never>(side, 0.5), quantity<Dimension>("between")) },
    },
  ];
  const left = corners(1);
  const right = corners(-1);
  const bar = (
    id: string,
    from: Corner,
    to: Corner,
    vanish?: true,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.bar,
    shape: {
      type: "strut",
      radius: scaled(0.5, diameter),
      from,
      to,
      ...(vanish === undefined ? { round: true } : { vanish }),
    },
  });
  const grips = [
    { id: "leftInner", part: "inner-left", from: left[0], to: left[1] },
    { id: "leftOuter", part: "outer-left", from: left[1], to: left[2] },
    { id: "rightInner", part: "inner-right", from: right[1], to: right[0] },
    { id: "rightOuter", part: "outer-right", from: right[2], to: right[1] },
  ] as const;
  const shaft = [
    bar("middle", right[0], left[0]),
    ...grips.map(({ part, from, to }) => bar(part, from, to)),
    bar("end-left", left[2], left[3], true),
    bar("end-right", right[2], right[3], true),
  ];

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "curlBar",
    name: "curl bar",
    draw: {
      family: "curlBar",
      units: CURL_BAR_UNITS,
      seed,
      fixed: {
        ...drawn.fixed,
        diameter: params.diameter, mass: params.mass, middle: params.middle,
        inner: params.inner, outer: params.outer, camber: params.camber,
      },
      limits: {
        ...drawn.limits,
        ...authoredLimits<Dimension>(CURL_BAR_UNITS, {
          diameter: "A hand closes round the bar.",
          mass: "The bar is weighed.",
          middle: "The two inner grips stand apart.",
          inner: "A hand closes on the inner grip.",
          outer: "A hand closes on the outer grip.",
          camber: "The grips slant.",
        }),
      },
      laws: drawn.laws,
      constraints: [
        ...drawn.constraints,
        { terms: { middle: 1, inner: 2, outer: 2, between: -1 }, maximum: 0, reason: "All four grips fit between the collars." },
      ],
    },
    parts: [...shaft, ...sleeves.parts],
    fits: [
      ...sleeves.fits,
      // The grips are one bent bar, each piece round where it meets the next.
      { parts: [...shaft.map(({ id }) => id), "sleeve-left", "sleeve-right"], depth: scaled(0.5, diameter) },
    ],
    connections: sleeves.connections,
    joints: sleeves.joints,
    sites: touching([
      ...grips.map((
        { id, part, from, to },
      ): Node<IAutoMovieModelSite<Affordance>> => ({
        id, symmetry: "round",
        // A bar's own origin is its middle. Every grip runs toward +X.
        at: { part, axes: "model", facing: { out: { x: 0, y: 0, z: -1 }, along: { to } } },
        aperture: diameter, length: { between: [from, to] },
      })),
      ...sleeves.sites,
    ]),
    physics: {
      shares: [
        { parts: [...shaft.map(({ id }) => id), "sleeve-left", "sleeve-right"], mass: quantity<Dimension>("mass") },
      ],
      material: "steel",
    },
  };
}
type Affordance = AutoMovieArchetypeCurlBar.Affordance;
type Dimension = AutoMovieArchetypeCurlBar.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
