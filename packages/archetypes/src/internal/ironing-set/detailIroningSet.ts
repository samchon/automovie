import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { CLOTHES_IRON_BUILD } from "./CLOTHES_IRON_BUILD";

type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Length = IDetailForm.Length<Dimension>;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

const dim = quantity<Dimension>;

/** The steam vents of one side: shares of the sole's half width, and of its length from the heel. */
const VENTS: readonly (readonly [across: number, along: number])[] =
  [
    [0.62, 0.12],
    [0.62, 0.27],
    [0.6, 0.42],
    [0.5, 0.57],
    [0.36, 0.7],
    [0.18, 0.82],
  ];

/** A sole with a worked edge and steam vents, and a tank that goes over in a curve to its top. */
export function detailIroningSet(
  params: AutoMovieArchetypeIroningSet.IParams,
): Drawings {
  if (params.kind !== "clothesIron") return [];
  const { plan, back, foot, waist, top } = {
    ...CLOTHES_IRON_BUILD,
    ...params.build,
  };
  const [length, sole, body] = [
    dim("soleLength"),
    dim("soleThickness"),
    dim("bodyHeight"),
  ];
  const half = scaled(0.5, dim("soleWidth"));
  const outline = [
    ...plan.map(({ across, along }) => [across, along] as const),
    [0, 1] as const,
    ...[...plan].reverse().map(({ across, along }) => [scaled<never>(-1, across), along] as const),
  ];
  type Share = IAutoMovieModelDeclaration.IExpression<never>;
  const level = (
    at: Share,
    share: number,
  ): readonly [at: Share, wide: Share, long: Share] =>
    [
      at,
      sum<never>(waist.wide, scaled<never>(difference<never>(top.wide, waist.wide), share)),
      sum<never>(waist.long, scaled<never>(difference<never>(top.long, waist.long), share)),
    ];
  const rest = difference<never>(1, waist.up);
  return [
    {
      part: "soleplate",
      form: AutoMovieArchetypeSketch.sweep<Dimension>({
        correspondence: "parameter",
        spine: {
          points: [{ x: 0, y: 0, z: scaled(-0.5, sole) }, { x: 0, y: 0, z: scaled(0.5, sole) }],
          normal: { x: 1, y: 0, z: 0 },
        },
        stations: ([[0, 0.95], [0.1, 0.98], [0.3, 1], [1, 1]] as const).map((
          [at, share],
        ) => ({
          at,
          section: {
            type: "polygon",
            points: outline.map(([across, along]) => ({
              x: scaled(scaled<never>(share, across), half), y: scaled(scaled<never>(share, difference<never>(0.5, along)), length),
            })),
          },
          holes: VENTS.flatMap(([across, along]) => [1, -1].map((side) => {
            const radius = scaled(0.01, length);
            return {
              type: "superellipse" as const,
              right: radius, left: radius, up: radius, down: radius,
              exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
              centre: { x: scaled(scaled<never>(side, across), half), y: scaled(difference<never>(0.5, along), length) },
            };
          })),
        })),
      }),
    },
    {
      part: "body",
      form: AutoMovieArchetypeSketch.sweep<Dimension>({
        correspondence: "parameter",
        // The section's axes are Z and X.
        spine: {
          points: [{ x: 0, y: sole, z: 0 }, { x: 0, y: sum(sole, body), z: 0 }],
          normal: { x: 0, y: 0, z: 1 },
        },
        stations: [
          [0, scaled<never>(0.98, foot.wide), scaled<never>(0.99, foot.long)] as const,
          [0.05, foot.wide, foot.long] as const,
          level(waist.up, 0),
          level(sum<never>(waist.up, scaled<never>(0.4, rest)), 0.24),
          level(sum<never>(waist.up, scaled<never>(0.7, rest)), 0.52),
          level(sum<never>(waist.up, scaled<never>(0.9, rest)), 0.8),
          level(1, 1),
        ].map(([at, wide, long]) => ({
          at,
          section: {
            type: "polygon",
            points: [...outline].reverse().map((
              [across, along],
            ): Readonly<Record<"x" | "y", Length>> => ({
              x: difference(scaled(scaled<never>(along, long), length), scaled(back, length)), y: scaled(scaled<never>(across, wide), half),
            })),
          },
        })),
      }),
    },
  ];
}
