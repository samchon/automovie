import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentMeasure } from "../../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";

/**
 * Draft two halves that each show the profile, heel at the chart's left and sole
 * along `Y = 0`, sewn along the profile. A circumference lies flat in two equal
 * widths, one per half.
 */
export function declareSockBlock(
  input: AutoMovieArchetypeGarmentBlock.ISockInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  const prefix: string = input.id === undefined ? "" : `${input.id}.`;
  const name = (id: string): string => `${prefix}${id}`;
  const halves = [half(input, name, "left"), half(input, name, "right")];
  const left = AutoMovieArchetypeGarmentPiece.panel(halves[0]!);
  const right = AutoMovieArchetypeGarmentPiece.panel(halves[1]!);
  return {
    figures: figures(input, name),
    pieces: halves,
    // The right half's chart is not mirrored, so it walks the profile forward.
    seams: profile(input, name, right, left),
    limits: limits(input, name),
  };
}

type Name = (id: string) => string;
type Side = "left" | "right";

/** A coordinate that reads one figure, offset by a stated amount. */
function read(figure: string, at: number = 0): IAutoMovieGarmentDeclaration.Coordinate {
  return { at, plus: { [figure]: 1 } };
}

function figures(
  input: AutoMovieArchetypeGarmentBlock.ISockInput,
  name: Name,
): IAutoMovieGarmentDeclaration.IFigure[] {
  const footless: boolean = input.style === "footless";
  const eased = (
    measure: IAutoMovieGarmentDeclaration.Formula,
  ): IAutoMovieGarmentDeclaration.Formula =>
    input.ease === undefined ? measure : AutoMovieArchetypeGarmentMeasure.sum([measure, input.ease]);
  const halved = (figure: string): IAutoMovieGarmentDeclaration.Formula =>
    AutoMovieArchetypeGarmentMeasure.product([figure, 0.5]);
  return [
    ...(footless ? [] : [AutoMovieArchetypeGarmentMeasure.figure(name("foot"), eased(input.foot))]),
    AutoMovieArchetypeGarmentMeasure.figure(name("ankle"), eased(input.ankle)),
    AutoMovieArchetypeGarmentMeasure.figure(name("cuff"), eased(input.cuff)),
    AutoMovieArchetypeGarmentMeasure.figure(name("height"), input.height),
    AutoMovieArchetypeGarmentMeasure.figure(name("ankleHeight"), input.ankleHeight),
    ...(footless ? [] : [AutoMovieArchetypeGarmentMeasure.figure(name("length"), input.length)]),
    AutoMovieArchetypeGarmentMeasure.figure(name("legHeight"), minus(name("height"), name("ankleHeight"))),
    AutoMovieArchetypeGarmentMeasure.figure(name("bandLevel"), minus(name("height"), input.band ?? 0)),
    AutoMovieArchetypeGarmentMeasure.figure(name("cuffWidth"), halved(name("cuff"))),
    AutoMovieArchetypeGarmentMeasure.figure(name("ankleWidth"), halved(name("ankle"))),
    ...(input.profile ?? []).flatMap((level, i): IAutoMovieGarmentDeclaration.IFigure[] => [
      AutoMovieArchetypeGarmentMeasure.figure(name(`profile.${i}`), AutoMovieArchetypeGarmentMeasure.product([eased(level.girth), 0.5])),
      AutoMovieArchetypeGarmentMeasure.figure(name(`profile.${i}.height`), level.height),
    ]),
    ...(footless ? [] : footFigures(input, name)),
    // A section is never wider than half its circumference, so each half
    // stands clear of the leg and the foot.
    AutoMovieArchetypeGarmentMeasure.figure(
      name("clear"),
      AutoMovieArchetypeGarmentMeasure.product([
        0.25,
        AutoMovieArchetypeGarmentMeasure.most([
          ...(footless ? [] : [name("foot")]),
          name("ankle"),
          name("cuff"),
          ...(input.profile ?? []).map((level) => eased(level.girth)),
        ]),
      ]),
    ),
  ];
}

function minus(
  first: IAutoMovieGarmentDeclaration.Formula,
  second: IAutoMovieGarmentDeclaration.Formula,
): IAutoMovieGarmentDeclaration.Formula {
  return AutoMovieArchetypeGarmentMeasure.sum([first, AutoMovieArchetypeGarmentMeasure.product([-1, second])]);
}

/** An unspecified round reaches halfway up the flat foot. */
function footFigures(
  input: AutoMovieArchetypeGarmentBlock.ISockInput,
  name: Name,
): IAutoMovieGarmentDeclaration.IFigure[] {
  const { heel, toe, pouch = 0 } = input;
  return [
    AutoMovieArchetypeGarmentMeasure.figure(name("footHeight"), AutoMovieArchetypeGarmentMeasure.product([name("foot"), 0.5])),
    AutoMovieArchetypeGarmentMeasure.figure(name("footCentre"), AutoMovieArchetypeGarmentMeasure.product([name("footHeight"), 0.5])),
    AutoMovieArchetypeGarmentMeasure.figure(name("heel"), heel ?? name("footCentre")),
    AutoMovieArchetypeGarmentMeasure.figure(name("toe"), toe ?? name("footCentre")),
    AutoMovieArchetypeGarmentMeasure.figure(name("rounds"), AutoMovieArchetypeGarmentMeasure.sum([name("heel"), name("toe")])),
    AutoMovieArchetypeGarmentMeasure.figure(name("toeStart"), minus(name("length"), name("toe"))),
    AutoMovieArchetypeGarmentMeasure.figure(name("instep"), AutoMovieArchetypeGarmentMeasure.sum([
      pouch, name("ankleWidth"), name("ankleHeight"), AutoMovieArchetypeGarmentMeasure.product([-1, name("footHeight")]),
    ])),
    AutoMovieArchetypeGarmentMeasure.figure(name("turn"), AutoMovieArchetypeGarmentMeasure.sum([name("instep"), name("toe")])),
    ...(input.pouch === undefined
      ? []
      : [
          AutoMovieArchetypeGarmentMeasure.figure(name("pouch"), pouch),
          AutoMovieArchetypeGarmentMeasure.figure(
            name("heelMiddle"),
            AutoMovieArchetypeGarmentMeasure.product([
              AutoMovieArchetypeGarmentMeasure.sum([name("ankleHeight"), name("heel")]),
              0.5,
            ]),
          ),
        ]),
  ];
}

/** One half on its side of the leg, the profile's toe forward. */
function half(
  input: AutoMovieArchetypeGarmentBlock.ISockInput,
  name: Name,
  side: Side,
): IAutoMovieGarmentDeclaration.IPiece {
  const { segments } = input;
  const pouch: number = input.style === "footless" ? 0 : input.pouch ?? 0;
  const { seam } = input.allowance;
  const out: number = side === "left" ? 1 : -1;
  const at = (id: string, start: number = 0): IAutoMovieGarmentDeclaration.Coordinate =>
    read(name(id), start);
  const curve = { segments, allowance: seam };
  const top = at("bandLevel");
  const ankleHeight = at("ankleHeight");
  const footless: boolean = input.style === "footless";
  const banded: boolean = input.band !== undefined;
  const footRuns: IAutoMovieGarmentDeclaration.IRun[] = footless
    ? [{ id: "ankleRim", from: { x: pouch, y: ankleHeight }, opening: "ankle", allowance: seam }]
    : [
      { id: "sole", from: { x: at("heel"), y: 0 }, allowance: seam },
      {
        id: "toe", from: { x: at("toeStart"), y: 0 }, allowance: seam,
        ...(input.style === "openToe" ? { opening: "toe" }
          : { bend: { middle: { x: at("length"), y: at("footCentre") } }, segments }),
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
    id: name(side),
    grain: input.grain ?? { x: 0, y: 1 },
    mirror: side === "left",
    ...(input.fabric === undefined ? {} : { fabric: input.fabric }),
    ...(input.plies === undefined ? {} : { plies: input.plies }),
    ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
    placement: {
      pivot: { x: { at: pouch, plus: { [name("cuffWidth")]: 0.5 } }, y: at("height") },
      translation: { x: { at: 0, plus: { [name("clear")]: out } }, y: 0, z: 0 },
      turn: { y: side === "left" ? 90 : -90 },
    },
    runs: [
      ...footRuns,
      {
        id: "shin", from: { x: at("ankleWidth", pouch), y: ankleHeight }, allowance: seam,
        through: input.profile?.map((_, i) => ({
          x: at(`profile.${i}`, pouch),
          y: at(`profile.${i}.height`),
        })),
      },
      {
        id: "cuff",
        from: { x: at("cuffWidth", pouch), y: top },
        allowance: banded ? seam : input.allowance.cuff,
        opening: banded ? undefined : "cuff",
      },
      { id: "back", from: { x: pouch, y: top }, allowance: seam },
      // Upright at both ends, from the leg out to the heel.
      ...(!footless && input.pouch !== undefined
        ? [{
            id: "pouch",
            when: { figure: name("pouch"), positive: true },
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

/** All of the outline but the cuff, from its back round the foot to its front. */
function profile(
  { pouch, style }: AutoMovieArchetypeGarmentBlock.ISockInput,
  name: Name,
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
    id: name(i === 0 ? "profile" : "front"),
    a: walk(right, keys),
    b: walk(left, [...keys].reverse()),
  }).seams!);
}

/** Each path names the input that the range admits, under the block's prefix. */
function limits(
  input: AutoMovieArchetypeGarmentBlock.ISockInput,
  name: Name,
): readonly IAutoMovieGarmentLimit[] {
  const { pouch, segments } = input;
  const positive = (...keys: string[]): IAutoMovieGarmentLimit[] =>
    keys.map((key) => AutoMovieArchetypeGarmentMeasure.limit({
      path: name(key),
      value: read(name(key)),
      above: 0,
      reason: "a measure is positive",
    }));
  const cut = (reason: string): IAutoMovieGarmentLimit[] =>
    (["seam", "cuff"] as const).map((key) => AutoMovieArchetypeGarmentMeasure.limit({
      path: name(`allowance.${key}`),
      value: input.allowance[key],
      minimum: 0,
      reason,
    }));
  if (input.style === "footless") return [
    ...positive("ankle", "cuff", "height"),
    ...cut("the cut encloses the seam"),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("ankleHeight"),
      value: read(name("ankleHeight")),
      minimum: 0,
      below: name("height"),
      reason: "the leg ends below the cuff",
    }),
  ];
  return [
    ...positive("heel", "toe"),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("heel"),
      value: read(name("heel")),
      below: name("ankleHeight"),
      reason: "the heel's round ends below the leg",
    }),
    ...(pouch === undefined
      ? []
      : [AutoMovieArchetypeGarmentMeasure.limit({ path: name("pouch"), value: pouch, minimum: 0, reason: "a heel stands out behind the leg" })]),
    ...positive("foot", "ankle", "cuff", "height"),
    ...cut("a cut line lies outside its stitch line"),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("length"),
      value: read(name("length")),
      above: name("rounds"),
      reason: "the sole reaches from the round heel to the round toe",
    }),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("length"),
      value: read(name("length")),
      above: name("turn"),
      reason: "the instep runs forward from the turn into the leg",
    }),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("ankleHeight"),
      value: read(name("ankleHeight")),
      above: name("footHeight"),
      below: name("height"),
      reason: "the leg turns up from the instep below the cuff",
    }),
    AutoMovieArchetypeGarmentMeasure.limit({
      path: name("segments"),
      value: segments,
      minimum: 2,
      whole: true,
      maximum: 4096,
      reason: "straight pieces are a whole number from 2 to 4096",
    }),
  ];
}
