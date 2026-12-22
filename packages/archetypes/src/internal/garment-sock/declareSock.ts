import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock as Sock } from "../../models/garment/AutoMovieArchetypeSock";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

type Side = "left" | "right";

/** All of the outline but the cuff, from its back round the foot to its front. */
const PROFILE = ["back", "heel", "sole", "toe", "instep", "ankle", "shin"] as const;

/**
 * A sock: two halves that each show the profile, heel at the chart's left, sole
 * along `Y = 0`. A circumference lies flat in two equal widths, one per half.
 */
export function declareSock(
  location: IAutoMovieCompilerLocation,
  params: Sock.IParams,
): IAutoMovieGarmentDeclaration {
  return {
    type: "garment",
    location,
    id: "sock",
    name: "sock",
    density: params.density,
    spacing: params.spacing,
    figures: [
      // A section is never wider than half its circumference, so each half
      // stands clear of the leg and the foot.
      {
        id: "clear",
        value: {
          type: "product",
          values: [
            1 / 4,
            { type: "most", values: [params.foot, params.ankle, params.cuff] },
          ],
        },
      },
    ],
    pieces: [half(params, "left"), half(params, "right")],
    // The right half's chart is not mirrored, so it walks the profile forward.
    seams: [sewRuns("profile", "right", "left", PROFILE)],
    holds: [{ opening: "cuff" }],
    sites: [
      ...(
        [
          ["cuffLeft", "left", "cuff"],
          ["cuffRight", "right", "cuff"],
          ["heel", "left", "heel"],
          ["toe", "left", "toe"],
        ] as const
      ).map(
        ([id, piece, run]) =>
          ({ type: "ledge", id, at: { type: "run", piece, run } }) as const,
      ),
      {
        type: "socket",
        id: "opening",
        depth: params.height,
        at: { type: "opening", opening: "cuff" },
      },
    ],
    limits: limits(params),
  };
}

/** One half on its side of the leg, the profile's toe forward. */
function half(
  params: Sock.IParams,
  side: Side,
): IAutoMovieGarmentDeclaration.IPiece {
  const { foot, ankle, cuff, length, ankleHeight, height, segments } = params;
  const { seam } = params.allowance;
  const out: number = side === "left" ? 1 : -1;
  // The heel and the toe are as round as the flat foot is high.
  const radius: number = foot / 4;
  const curve = { segments, allowance: seam };
  return {
    id: side,
    grain: { x: 0, y: 1 },
    mirror: side === "left",
    placement: {
      pivot: { x: cuff / 4, y: height },
      translation: { x: { at: 0, plus: { clear: out } }, y: 0, z: 0 },
      turn: { y: out * 90 },
    },
    runs: [
      { id: "sole", from: { x: radius, y: 0 }, allowance: seam },
      {
        id: "toe",
        from: { x: length - radius, y: 0 },
        // A cubic Bezier reaches three quarters of the way to its two handles.
        bend: [
          { x: length + radius / 3, y: 0 },
          { x: length + radius / 3, y: foot / 2 },
        ],
        ...curve,
      },
      {
        id: "instep",
        from: { x: length - radius, y: foot / 2 },
        allowance: seam,
      },
      // The turn up into the leg is as long as it is high.
      {
        id: "ankle",
        from: { x: ankle / 2 + ankleHeight - foot / 2, y: foot / 2 },
        bend: { x: ankle / 2, y: foot / 2 },
        ...curve,
      },
      { id: "shin", from: { x: ankle / 2, y: ankleHeight }, allowance: seam },
      {
        id: "cuff",
        from: { x: cuff / 2, y: height },
        allowance: params.allowance.cuff,
        opening: "cuff",
      },
      { id: "back", from: { x: 0, y: height }, allowance: seam },
      { id: "heel", from: { x: 0, y: radius }, bend: { x: 0, y: 0 }, ...curve },
    ],
  };
}

function limits(params: Sock.IParams): readonly IAutoMovieGarmentLimit[] {
  const { foot, ankle, length, ankleHeight, height, segments, spacing } = params;
  return [
    ...garmentLimits("", params, ["foot", "ankle", "cuff", "height", "density"], {
      above: 0,
      reason: "a measure is positive",
    }),
    ...garmentLimits("allowance", params.allowance, ["seam", "cuff"], {
      minimum: 0,
      reason: "a cut line lies outside its stitch line",
    }),
    {
      path: "length",
      value: length,
      above: foot / 2,
      reason: "the sole reaches from the round heel to the round toe",
    },
    {
      path: "length",
      value: length,
      above: ankle / 2 + ankleHeight - foot / 4,
      reason: "the instep runs forward from the turn into the leg",
    },
    {
      path: "ankleHeight",
      value: ankleHeight,
      // A quadratic turn with two equal legs is rounded to at least a leg over
      // the square root of two, and its seam lies inside it.
      above: foot / 2 + Math.SQRT2 * params.allowance.seam,
      below: height,
      reason: "the leg turns up from the instep below the cuff, wider than its seam",
    },
    {
      path: "segments",
      value: segments,
      minimum: 2,
      maximum: 4096,
      reason: "straight pieces are a whole number from 2 to 4096",
    },
    ...(spacing === undefined
      ? []
      : [
          {
            path: "spacing",
            value: spacing,
            above: 0,
            reason: "a measure is positive",
          },
        ]),
  ];
}
