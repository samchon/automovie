import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { sectionedForm } from "../detail-forms/sectionedForm";
import { WOODWORKING_TOOLS_BUILDS } from "./WOODWORKING_TOOLS_BUILDS";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];
type Parts = IAutoMovieModelDeclaration<string, Dimension>["parts"];

const quantityOf = quantity<Dimension>;

/** The visible forms of a sanding block, a measuring tape or a chisel. */
export function detailWoodworkingTool(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeWoodworkingTool.Affordance, Dimension>,
  params: AutoMovieArchetypeWoodworkingTool.IParams,
): Drawings {
  if (params.kind === "sandingBlock") return [{ part: "block", form: handBlock() }];
  if (params.kind === "measuringTape") return tapeCase(parts);
  return [
    { part: "handle", form: chiselHandle({ ...WOODWORKING_TOOLS_BUILDS.chisel, ...params.build }) },
    { part: "neck", form: bolster() },
    { part: "blade", form: bevelledBlade() },
  ];
}

/** A wood block with round edges and a crown under the palm. */
function handBlock(): Drawings[number]["form"] {
  const [sheet, height, inset] = [quantityOf("sheetThickness"), quantityOf("blockHeight"), quantityOf("topInset")];
  const length = difference(quantityOf("blockLength"), scaled(2, sheet));
  const width = quantityOf("blockWidth");
  const shoulder = quotient(quantityOf("sheetRise"), height);
  /** A section between the shoulder and the top, drawn in by a share of the top's inset. */
  const above = (share: number, drawn: number, power: number) =>
    section(sum(shoulder, scaled(share, difference(1, shoulder))), drawn, power);
  const section = (at: IDetailForm.Length<Dimension>, drawn: number, power: number) => {
    const half = (whole: IDetailForm.Length<Dimension>) => difference(scaled(0.5, whole), scaled(drawn, inset));
    return {
      at,
      section: {
        type: "superellipse" as const,
        right: half(length), left: half(length), up: half(width), down: half(width),
        exponents: { upperRight: power, upperLeft: power, lowerLeft: power, lowerRight: power },
      },
    };
  };
  return Sketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [sheet, sum(sheet, height)].map((y) => ({ x: 0, y, z: 0 })),
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: [
      section(0, 0, 9), section(shoulder, 0, 9), above(0.12, 0.12, 8), above(0.5, 0.42, 7), above(0.78, 0.85, 6),
      above(0.92, 1.5, 5), above(1, 2.6, 4.5),
    ],
  });
}

/** The two cheeks of the case with broken outer edges and a raised round badge. */
function tapeCase(parts: Parts): Drawings {
  const [length, height, wall] = [quantityOf("caseLength"), quantityOf("caseHeight"), quantityOf("caseWall")];
  // Round the back from the flat bottom, over the top and down the front.
  const inward = [[0.3, 1], [1, 0.7], [1, 0], [1, -0.7], [0.3, -1], [-0.4, -1], [-1, -0.4], [-1, 0.4], [-0.4, 1]] as const;
  const badge = Sketch.revolve<Dimension>(([[0, 0.5], [0.34, 0.5], [0.36, 0.42], [0.36, -0.42], [0.34, -0.5], [0, -0.5]] as const)
    .map(([radius, up]) => ({ x: scaled(radius, height), y: scaled(0.5 * up, wall) })).reverse());
  return parts.flatMap((part) => {
    // The case's side view has its own Z toward -X, so the left cheek shows its lower end.
    const side = part.id === "caseLeft" ? -1 : part.id === "caseRight" ? 1 : 0;
    if (side === 0) return [];
    const edge = [[0, 0], [0.45, 0], [0.8, 0.14], [1, 0.5]] as const;
    const cheek = extrudedForm<Dimension>(
      part, inward, wall, side === 1 ? edge : edge.map(([at, inset]) => [1 - at, inset] as const).reverse(),
    );
    return cheek ? [{
      part: part.id,
      form: Sketch.group<Dimension>([
        { form: cheek as IDetailForm.Body<Dimension>["form"] },
        {
          form: badge as IDetailForm.Body<Dimension>["form"],
          offset: { x: scaled(0.46, length), y: scaled(0.52, height), z: scaled(0.4 * side, wall) },
          turn: { x: 90 },
        },
      ]),
    }] : [];
  });
}

/** A turned handle: a round butt, the swell of the palm, a waist and the seat of the ferrule. */
function chiselHandle({ butt, waist }: Readonly<Record<"butt" | "waist", number>>): Drawings[number]["form"] {
  const [length, end] = [quantityOf("handleLength"), scaled(0.5, quantityOf("buttDiameter"))];
  const [full, slender] = [scaled(0.5, quantityOf("handleDiameter")), scaled(0.5, quantityOf("waistDiameter"))];
  const seat = difference(length, quantityOf("ferruleLength"));
  const between = (from: number, to: number, share: number): number => from + share * (to - from);
  return Sketch.revolve<Dimension>([
    { x: 0, y: 0 },
    { x: scaled(0.7, end), y: 0 },
    { x: scaled(0.94, end), y: scaled(0.04, end) },
    { x: end, y: scaled(0.14, end) },
    { x: scaled(0.5, sum(end, full)), y: scaled(0.42 * butt, length) },
    { x: full, y: scaled(butt, length) },
    { x: full, y: scaled(between(butt, waist, 0.3), length) },
    { x: scaled(0.5, sum(full, slender)), y: scaled(between(butt, waist, 0.6), length) },
    { x: slender, y: scaled(waist, length) },
    { x: scaled(0.5, sum(full, slender)), y: sum(scaled(0.5 * waist, length), scaled(0.5, seat)) },
    { x: full, y: seat },
    { x: full, y: length },
    { x: 0, y: length },
  ]);
}

/** A forged collar against the ferrule that runs in to the shoulder. */
function bolster(): Drawings[number]["form"] {
  const [base, run] = [quantityOf("handleLength"), difference(quantityOf("neckLength"), quantityOf("shoulderLength"))];
  const [wide, slim] = [scaled(0.5, quantityOf("neckDiameter")), scaled(0.5, quantityOf("bladeThickness"))];
  const row = (share: number, mix: number) => ({
    x: sum(scaled(mix, wide), scaled(1 - mix, slim)),
    y: sum(base, scaled(share, run)),
  });
  return Sketch.revolve<Dimension>([
    { x: 0, y: base }, row(0, 0.94), row(0.05, 1), row(0.22, 1), row(0.27, 0.9), row(0.3, 0.6), row(0.45, 0.36),
    row(0.7, 0.14), row(1, 0), { x: 0, y: sum(base, run) },
  ]);
}

/** A blade flat on its back, bevelled along both of its sides and ground at its end. */
function bevelledBlade(): Drawings[number]["form"] {
  const [half, thickness] = [scaled(0.5, quantityOf("bladeWidth")), quantityOf("bladeThickness")];
  const start = sum(quantityOf("handleLength"), quantityOf("neckLength"));
  const end = sum(start, quantityOf("bladeLength"));
  const row = (y: IDetailForm.Length<Dimension>, high: number, face: number) => {
    const x = (share: number) => scaled(share, half);
    const z = (share: number) => scaled(high * share - 0.5, thickness);
    return { y, corners: [[x(-1), z(0)], [x(1), z(0)], [x(1), z(0.45)], [x(face), z(1)], [x(-face), z(1)], [x(-1), z(0.45)]] as const };
  };
  return sectionedForm<Dimension>([
    row(start, 1, 0.98),
    row(sum(start, scaled(0.05, quantityOf("bladeLength"))), 1, 0.66),
    row(difference(end, quantityOf("bevelLength")), 1, 0.66),
    row(end, 0.04, 0.98),
  ]);
}
