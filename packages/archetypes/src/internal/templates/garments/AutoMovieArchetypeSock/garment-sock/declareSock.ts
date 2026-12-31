import { panel, IBlock, IPort } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { join } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock } from "../../../../../templates/garments/AutoMovieArchetypeSock";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { sockTrims } from "./sockTrims";

/**
 * A sock: two halves that each show the profile, heel at the chart's left, sole
 * along `Y = 0`. A circumference lies flat in two equal widths, one per half.
 */
export function declareSock(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeSock.IParams,
): IAutoMovieGarmentDeclaration {
  const halves = [half(params, "left"), half(params, "right")];
  const trims = sockTrims(params, halves);
  const left: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeGarmentPiece.panel(halves[0]!);
  const right: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeGarmentPiece.panel(halves[1]!);
  const footless: boolean = params.style === "footless";
  const rim = (side: string): string => params.band ? `${side}.band` : side;
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "sock",
    name: "sock",
    density: params.density,
    fabric: params.fabric,
    spacing: params.spacing,
    figures: [
      { id: "legHeight", value: garmentDifference(params.height, params.ankleHeight) },
      { id: "bandLevel", value: garmentDifference(params.height, params.band?.height ?? 0) },
      { id: "cuffWidth", value: { type: "product", values: [params.cuff, 0.5] } },
      { id: "ankleWidth", value: { type: "product", values: [params.ankle, 0.5] } },
      ...(params.profile ?? []).map((level, i): IAutoMovieGarmentDeclaration.IFigure => ({
        id: `profile.${i}`, value: { type: "product", values: [level.girth, 0.5] },
      })),
      ...(footless ? [] : footFigures(params)),
      ...trims.figures,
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
    parts: [left, right, ...trims.pieces.map(AutoMovieArchetypeGarmentPiece.panel)],
    // The right half's chart is not mirrored, so it walks the profile forward.
    seams: [...profile(params, right, left), ...trims.seams],
    overlays: trims.overlays,
    holds: [{ opening: "cuff" }],
    passages: params.passages,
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
        depth: footless ? { at: 0, plus: { legHeight: 1 } } : params.height,
        at: { type: "opening", opening: "cuff" },
      },
    ],
    limits: [...limits(params), ...trims.limits],
  });
}

type Side = "left" | "right";

/** All of the outline but the cuff, from its back round the foot to its front. */
function profile(
  { pouch, style }: AutoMovieArchetypeSock.IParams,
  right: AutoMovieArchetypeGarmentPiece.IBlock,
  left: AutoMovieArchetypeGarmentPiece.IBlock,
): IAutoMovieGarmentDeclaration["seams"] {
  const back: string[] = [
    "back",
    ...(pouch === undefined ? [] : ["pouch"]),
    "heel",
    "sole",
  ];
  const front: string[] = ["instep", "ankle", "shin"];
  const groups: string[][] = style === "footless"
    ? [["back"], ["shin"]]
    : style === "openToe"
      ? [back, front]
      : [[...back, "toe", ...front]];
  const walk = (block: AutoMovieArchetypeGarmentPiece.IBlock, keys: readonly string[]): AutoMovieArchetypeGarmentPiece.IPort => ({
    spans: keys.flatMap((key) => block.ports[key]!.spans),
    runs: keys.flatMap((key) => block.ports[key]!.runs),
  });
  return groups.flatMap((keys, i) => AutoMovieArchetypeGarmentSeam.join({
    id: i === 0 ? "profile" : "front",
    a: walk(right, keys),
    b: walk(left, [...keys].reverse()),
  }).seams!);
}

/** An unspecified round reaches halfway up the flat foot. */
function footFigures(params: AutoMovieArchetypeSock.IParams): IAutoMovieGarmentDeclaration.IFigure[] {
  const { foot, heel, toe, length, ankleHeight, pouch = 0 } = params;
  return [
    { id: "footHeight", value: { type: "product", values: [foot, 0.5] } },
    { id: "footCentre", value: { type: "product", values: ["footHeight", 0.5] } },
    { id: "heel", value: heel ?? "footCentre" },
    { id: "toe", value: toe ?? "footCentre" },
    { id: "rounds", value: { type: "sum", values: ["heel", "toe"] } },
    { id: "toeStart", value: { type: "sum", values: [length, { type: "product", values: [-1, "toe"] }] } },
    { id: "instep", value: { type: "sum", values: [
      pouch, "ankleWidth", ankleHeight, { type: "product", values: [-1, "footHeight"] },
    ] } },
    { id: "turn", value: { type: "sum", values: ["instep", "toe"] } },
    ...(params.pouch === undefined
      ? []
      : [
          { id: "pouch", value: pouch },
          {
            id: "heelMiddle",
            value: {
              type: "product" as const,
              values: [{ type: "sum" as const, values: [ankleHeight, "heel"] }, 0.5],
            },
          },
        ]),
  ];
}

/** One half on its side of the leg, the profile's toe forward. */
function half(
  params: AutoMovieArchetypeSock.IParams,
  side: Side,
): IAutoMovieGarmentDeclaration.IPiece {
  const { length, ankleHeight, height, segments } = params;
  const pouch = params.style === "footless" ? 0 : params.pouch ?? 0;
  const { seam } = params.allowance;
  const out: number = side === "left" ? 1 : -1;
  const at = (name: string, start: number = 0): IAutoMovieGarmentDeclaration.Coordinate =>
    ({ at: start, plus: { [name]: 1 } });
  const curve = { segments, allowance: seam };
  const top = at("bandLevel");
  const footless: boolean = params.style === "footless";
  const footRuns: IAutoMovieGarmentDeclaration.IRun[] = footless
    ? [{ id: "ankleRim", from: { x: pouch, y: ankleHeight }, opening: "ankle", allowance: seam }]
    : [
      { id: "sole", from: { x: at("heel"), y: 0 }, allowance: seam },
      {
        id: "toe", from: { x: at("toeStart"), y: 0 }, allowance: seam,
        ...(params.style === "openToe" ? { opening: "toe" }
          : { bend: { middle: { x: length, y: at("footCentre") } }, segments }),
      },
      { id: "instep", from: { x: at("toeStart"), y: at("footHeight") }, allowance: seam },
      {
        id: "ankle",
        from: { x: at("instep"), y: at("footHeight") },
        bend: { x: at("ankleWidth", pouch), y: at("footHeight") },
        ...curve,
      },
    ];
  return {
    id: side,
    grain: { x: 0, y: 1 },
    mirror: side === "left",
    placement: {
      pivot: { x: { at: pouch, plus: { cuffWidth: 0.5 } }, y: height },
      translation: { x: { at: 0, plus: { clear: out } }, y: 0, z: 0 },
      turn: { y: side === "left" ? 90 : -90 },
    },
    runs: [
      ...footRuns,
      {
        id: "shin", from: { x: at("ankleWidth", pouch), y: ankleHeight }, allowance: seam,
        through: params.profile?.map((level, i) => ({ x: at(`profile.${i}`, pouch), y: level.height })),
      },
      {
        id: "cuff",
        from: { x: at("cuffWidth", pouch), y: top },
        allowance: params.band ? seam : params.allowance.cuff,
        opening: params.band ? undefined : "cuff",
      },
      { id: "back", from: { x: pouch, y: top }, allowance: seam },
      // Upright at both ends, from the leg out to the heel.
      ...(!footless && params.pouch !== undefined
        ? [{
            id: "pouch",
            when: { figure: "pouch", positive: true },
            from: { x: pouch, y: ankleHeight },
            bend: [
              { x: pouch, y: at("heelMiddle") },
              { x: 0, y: at("heelMiddle") },
            ] as const,
            ...curve,
          }]
        : []),
      ...(footless ? [] : [{ id: "heel", from: { x: 0, y: at("heel") }, bend: { x: 0, y: 0 }, ...curve }]),
    ],
  };
}

function limits(params: AutoMovieArchetypeSock.IParams): readonly IAutoMovieGarmentLimit[] {
  const { length, ankleHeight, height, pouch, segments, spacing } = params;
  if (params.style === "footless") return [
    ...garmentLimits("", params, ["ankle", "cuff", "height", "density"], { above: 0, reason: "a measure is positive" }),
    ...garmentLimits("allowance", params.allowance, ["seam", "cuff"], { minimum: 0, reason: "the cut encloses the seam" }),
    { path: "ankleHeight", value: ankleHeight, minimum: 0, below: height, reason: "the leg ends below the cuff" },
  ];
  return [
    ...garmentLimits("", { heel: "heel", toe: "toe" }, ["heel", "toe"], {
      above: 0,
      reason: "a measure is positive",
    }),
    {
      path: "heel",
      value: { at: 0, plus: { heel: 1 } },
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
      above: "rounds",
      reason: "the sole reaches from the round heel to the round toe",
    },
    {
      path: "length",
      value: length,
      above: "turn",
      reason: "the instep runs forward from the turn into the leg",
    },
    {
      path: "ankleHeight",
      value: ankleHeight,
      above: "footHeight",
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
