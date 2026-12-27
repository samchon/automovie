import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock as Sock } from "../../models/garment/AutoMovieArchetypeSock";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { sewRuns } from "../garment-pattern/sewRuns";
import { sockTrims } from "./sockTrims";

/**
 * A sock: two halves that each show the profile, heel at the chart's left, sole
 * along `Y = 0`. A circumference lies flat in two equal widths, one per half.
 */
export function declareSock(
  location: IAutoMovieCompilerLocation | undefined,
  params: Sock.IParams,
): IAutoMovieGarmentDeclaration {
  const halves = [half(params, "left"), half(params, "right")];
  const trims = sockTrims(params, halves);
  const footless: boolean = params.style === "footless";
  const rim = (side: string): string => params.band ? `${side}.band` : side;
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
            { type: "most", values: [
              ...(footless ? [] : [params.foot]), params.ankle, params.cuff,
              ...(params.profile ?? []).map((level) => level.girth),
            ] },
          ],
        },
      },
    ],
    pieces: [...halves, ...trims.pieces],
    // The right half's chart is not mirrored, so it walks the profile forward.
    seams: [...profile(params), ...trims.seams],
    overlays: trims.overlays,
    holds: [{ opening: "cuff" }],
    sites: [
      ...(
        [
          ["leftCuff", rim("left"), "cuff"],
          ["rightCuff", rim("right"), "cuff"],
          ...(footless ? [] : [["heel", "left", "heel"], ["toe", "left", "toe"]] as const),
        ] as const
      ).map(
        ([id, piece, run]) =>
          ({ type: "ledge", id, at: { type: "run", piece, run } }) as const,
      ),
      {
        type: "socket",
        id: "mouth",
        depth: params.height - (footless ? params.ankleHeight : 0),
        at: { type: "opening", opening: "cuff" },
      },
    ],
    limits: [...limits(params), ...trims.limits],
  };
}

type Side = "left" | "right";

/** All of the outline but the cuff, from its back round the foot to its front. */
function profile(
  { pouch = 0, style }: Sock.IParams,
): IAutoMovieGarmentDeclaration["seams"] {
  const back: string[] = [
    "back",
    ...(pouch > 0 ? ["pouch"] : []),
    "heel",
    "sole",
  ];
  const front: string[] = ["instep", "ankle", "shin"];
  const groups: string[][] = style === "footless"
    ? [["back"], ["shin"]]
    : style === "openToe"
      ? [back, front]
      : [[...back, "toe", ...front]];
  return groups.map((runs, i) =>
    sewRuns(i === 0 ? "profile" : "front", "right", "left", runs),
  );
}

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
  const top: number = height - (params.band?.height ?? 0);
  const footless: boolean = params.style === "footless";
  const footRuns: IAutoMovieGarmentDeclaration.IRun[] = footless
    ? [{ id: "ankleRim", from: { x: pouch, y: ankleHeight }, opening: "ankle", allowance: seam }]
    : [
      { id: "sole", from: { x: heel, y: 0 }, allowance: seam },
      {
        id: "toe", from: { x: length - toe, y: 0 }, allowance: seam,
        ...(params.style === "openToe" ? { opening: "toe" }
          : { bend: { middle: { x: length, y: foot / 4 } }, segments }),
      },
      { id: "instep", from: { x: length - toe, y: foot / 2 }, allowance: seam },
      {
        id: "ankle",
        from: { x: pouch + ankle / 2 + ankleHeight - foot / 2, y: foot / 2 },
        bend: { x: pouch + ankle / 2, y: foot / 2 },
        ...curve,
      },
    ];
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
      ...footRuns,
      {
        id: "shin", from: { x: pouch + ankle / 2, y: ankleHeight }, allowance: seam,
        through: params.profile?.map((level) => ({ x: pouch + level.girth / 2, y: level.height })),
      },
      {
        id: "cuff",
        from: { x: pouch + cuff / 2, y: top },
        allowance: params.band ? seam : params.allowance.cuff,
        opening: params.band ? undefined : "cuff",
      },
      { id: "back", from: { x: pouch, y: top }, allowance: seam },
      // Upright at both ends, from the leg out to the heel.
      ...(!footless && pouch > 0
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
      ...(footless ? [] : [{ id: "heel", from: { x: 0, y: heel }, bend: { x: 0, y: 0 }, ...curve }]),
    ],
  };
}

function limits(params: Sock.IParams): readonly IAutoMovieGarmentLimit[] {
  const { foot, ankle, length, ankleHeight, height, pouch, segments, spacing } = params;
  const { heel, toe } = rounds(params);
  if (params.style === "footless") return [
    ...garmentLimits("", params, ["ankle", "cuff", "height", "density"], { above: 0, reason: "a measure is positive" }),
    ...garmentLimits("allowance", params.allowance, ["seam", "cuff"], { minimum: 0, reason: "the cut encloses the seam" }),
    { path: "ankleHeight", value: ankleHeight, minimum: 0, below: height, reason: "the leg ends below the cuff" },
  ];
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
    segmentsLimit(segments),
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
