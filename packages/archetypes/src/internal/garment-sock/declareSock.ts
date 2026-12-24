import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock as Sock } from "../../models/garment/AutoMovieArchetypeSock";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

/**
 * A sock: two halves that each show the profile, heel at the chart's left, sole
 * along `Y = 0`. A circumference lies flat in two equal widths, one per half.
 */
export function declareSock(
  location: IAutoMovieCompilerLocation | undefined,
  params: Sock.IParams,
): IAutoMovieGarmentDeclaration {
  return {
    type: "garment",
    location,
    id: "sock",
    name: "sock",
    density: params.density,
    fabric: params.fabric,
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
    seams: [sewRuns("profile", "right", "left", profile(params))],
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

type Side = "left" | "right";

/** All of the outline but the cuff, from its back round the foot to its front. */
const profile = ({ pouch = 0 }: Sock.IParams): readonly string[] =>
  [
    "back",
    ...(pouch > 0 ? ["pouch"] : []),
    "heel",
    "sole",
    "toe",
    "instep",
    "ankle",
    "shin",
  ];

/** How far the heel and the toe are rounded: half as far as the flat foot is high, or as stated. */
const rounds = ({ foot, heel = foot /
  4, toe = foot /
  4 }: Sock.IParams) => ({
    heel,
    toe,
  });

/** One half on its side of the leg, the profile's toe forward. */
function half(
  params: Sock.IParams,
  side: Side,
): IAutoMovieGarmentDeclaration.IPiece {
  const { foot, ankle, cuff, length, ankleHeight, height, pouch = 0, segments } = params;
  const { seam } = params.allowance;
  const out: number = side === "left" ? 1 : -1;
  const { heel, toe } = rounds(params);
  const curve = { segments, allowance: seam };
  return {
    id: side,
    grain: { x: 0, y: 1 },
    mirror: side === "left",
    placement: {
      pivot: { x: pouch + cuff / 4, y: height },
      translation: { x: { at: 0, plus: { clear: out } }, y: 0, z: 0 },
      turn: { y: out * 90 },
    },
    runs: [
      { id: "sole", from: { x: heel, y: 0 }, allowance: seam },
      {
        id: "toe",
        from: { x: length - toe, y: 0 },
        bend: { middle: { x: length, y: foot / 4 } },
        ...curve,
      },
      {
        id: "instep",
        from: { x: length - toe, y: foot / 2 },
        allowance: seam,
      },
      // The turn up into the leg is as long as it is high.
      {
        id: "ankle",
        from: { x: pouch + ankle / 2 + ankleHeight - foot / 2, y: foot / 2 },
        bend: { x: pouch + ankle / 2, y: foot / 2 },
        ...curve,
      },
      { id: "shin", from: { x: pouch + ankle / 2, y: ankleHeight }, allowance: seam },
      {
        id: "cuff",
        from: { x: pouch + cuff / 2, y: height },
        allowance: params.allowance.cuff,
        opening: "cuff",
      },
      { id: "back", from: { x: pouch, y: height }, allowance: seam },
      // Upright at both ends, from the leg out to the heel.
      ...(pouch > 0
        ? [{
            id: "pouch",
            from: { x: pouch, y: ankleHeight },
            bend: [
              { x: pouch, y: (ankleHeight + heel) / 2 },
              { x: 0, y: (ankleHeight + heel) / 2 },
            ] as const,
            ...curve,
          }]
        : []),
      { id: "heel", from: { x: 0, y: heel }, bend: { x: 0, y: 0 }, ...curve },
    ],
  };
}

function limits(params: Sock.IParams): readonly IAutoMovieGarmentLimit[] {
  const { foot, ankle, length, ankleHeight, height, pouch, segments, spacing } = params;
  const { heel, toe } = rounds(params);
  return [
    ...garmentLimits("", { heel, toe }, ["heel", "toe"], {
      above: 0,
      reason: "a measure is positive",
    }),
    {
      path: "heel",
      value: heel,
      below: ankleHeight,
      reason: "the heel's round ends below the leg",
    },
    ...(pouch === undefined
      ? []
      : [{ path: "pouch", value: pouch, minimum: 0, reason: "a heel stands out behind the leg" }]),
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
      above: heel + toe,
      reason: "the sole reaches from the round heel to the round toe",
    },
    {
      path: "length",
      value: length,
      above: (pouch ?? 0) + ankle / 2 + ankleHeight - foot / 2 + toe,
      reason: "the instep runs forward from the turn into the leg",
    },
    {
      path: "ankleHeight",
      value: ankleHeight,
      above: foot / 2,
      below: height,
      reason: "the leg turns up from the instep below the cuff",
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
