import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;

/**
 * The hollow case of a measuring tape: two cheeks and the walls between them, with a mouth
 * in the front and a slot in the top.
 *
 * @param size The case's sizes, metres.
 * @param back The corners of its round back from the flat bottom to the flat top.
 * @param open The width inside and the edges of the mouth, by height, and of the slot, by
 *   distance from the back.
 */
export function caseShell(
  size: Readonly<
    Record<
      "caseLength" | "caseHeight" | "caseWidth" | "caseWall" | "cornerLength" | "cornerHeight",
      Measure
    >
  >,
  back: AutoMovieArchetypeWoodworkingTool.ITapeBuild["back"],
  open: Readonly<Record<"width" | "mouthLow" | "mouthHigh" | "slotBack" | "slotFront", Measure>>,
): Record<string, IObjectPart.IPiece> {
  const { caseLength, caseHeight, caseWall, cornerLength, cornerHeight } = size;
  const { width, mouthLow, mouthHigh, slotBack, slotFront } = open;
  const plastic = { matter: "plastic" } as const;
  const half: Measure = scaled<string>(0.5, caseWall);
  const roof: Measure = difference<string>(caseHeight, half);
  const frontCorner: Measure = difference<string>(caseLength, cornerLength);
  const shoulder: Measure = difference<string>(caseHeight, cornerHeight);
  const flat = (y: Measure, from: Measure, to: Measure): IObjectPart.IPiece =>
    boxPiece([width, caseWall, difference<string>(to, from)], {
      ...plastic,
      at: [0, y, scaled<string>(0.5, sum<string>(from, to))],
    });
  const upright = (from: Measure, to: Measure): IObjectPart.IPiece =>
    boxPiece([width, difference<string>(to, from), caseWall], {
      ...plastic,
      at: [0, scaled<string>(0.5, sum<string>(from, to)), difference<string>(caseLength, half)],
    });
  const lowest = scaled<string>(back[0]!.along, caseLength);
  const highest = scaled<string>(back[back.length - 1]!.along, caseLength);
  const pieces: Record<string, IObjectPart.IPiece> = {
    caseBottom: flat(half, lowest, frontCorner),
    caseTopBack: flat(roof, highest, slotBack),
    caseTopFront: flat(roof, slotFront, frontCorner),
    caseChin: upright(cornerHeight, mouthLow),
    caseFront: upright(mouthHigh, shoulder),
  };
  /** A wall whose outer face runs from a lower to a higher corner, given by distance and height. */
  const leaning = (
    [fromAlong, fromUp]: readonly [Measure, Measure],
    [toAlong, toUp]: readonly [Measure, Measure],
    inward: 1 | -1,
  ): IObjectPart.IPiece => {
    const run: Measure = difference<string>(toAlong, fromAlong);
    const rise: Measure = difference<string>(toUp, fromUp);
    const length: Measure = {
      function: "sqrt",
      of: sum<string>(product<string>(run, run), product<string>(rise, rise)),
    };
    const into = (way: Measure, sign: 1 | -1): Measure =>
      scaled<string>(inward * sign, product<string>(half, quotient<string>(way, length)));
    return boxPiece([width, length, caseWall], {
      ...plastic,
      at: [
        0,
        sum<string>(scaled<string>(0.5, sum<string>(fromUp, toUp)), into(run, -1)),
        sum<string>(scaled<string>(0.5, sum<string>(fromAlong, toAlong)), into(rise, 1)),
      ],
      turn: tilted("x", { function: "atan", of: quotient<string>(run, rise) }),
    });
  };
  pieces["caseLowCorner"] = leaning([frontCorner, 0], [caseLength, cornerHeight], -1);
  pieces["caseHighCorner"] = leaning([caseLength, shoulder], [frontCorner, caseHeight], -1);
  const corners = back.map(
    ({ along, up }) => [scaled<string>(along, caseLength), scaled<string>(up, caseHeight)] as const,
  );
  for (const [index, upper] of corners.slice(1).entries())
    pieces[`caseBack${index}`] = leaning(corners[index]!, upper, 1);
  const outline = (
    [
      [frontCorner, 0],
      [caseLength, cornerHeight],
      [caseLength, shoulder],
      [frontCorner, caseHeight],
      ...[...corners].reverse(),
    ] as const
  ).map(([along, up]): Sketch.ISection["outline"][number] => ({
    // The cheek lies on its side, its own `+X` down.
    point: [
      difference<string>(scaled<string>(0.5, caseHeight), up),
      difference<string>(along, scaled<string>(0.5, caseLength)),
    ],
    corner: true,
  }));
  for (const [name, sign] of [["caseLeft", 1], ["caseRight", -1]] as const)
    pieces[name] = {
      ...boxPiece([caseHeight, caseWall, caseLength], {
        ...plastic,
        at: [
          scaled<string>(0.5 * sign, difference<string>(size.caseWidth, caseWall)),
          scaled<string>(0.5, caseHeight),
          scaled<string>(0.5, caseLength),
        ],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      drawing: Sketch.loft<string>([
        Sketch.section<string>(scaled<string>(-1, half), outline),
        Sketch.section<string>(half, outline),
      ]),
    };
  return pieces;
}
