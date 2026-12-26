import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { grooves } from "../detail-forms/grooves";
import { outlineForm } from "../detail-forms/outlineForm";
import { BOX_CUTTER_BUILD } from "./BOX_CUTTER_BUILD";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];
type Inward = readonly (readonly [x: number, y: number])[];
type Parts = IAutoMovieModelDeclaration<string, Dimension>["parts"];

const quantityOf = quantity<Dimension>;

/** The outer corners of a box cutter's section on its `+X` side; its channel keeps its size. */
const SHELL: Inward = [[-0.5, 1], [-1, 0.5], [-1, -0.5], [-0.5, -1], [0, -1], [0, 0], [0, 0], [0, 0]];

/** The corners of a tape gun's plate, from its back foot round the nose to its shoulder. */
const PLATE: Inward = [[1, 0.4], [-0.4, 0.6], [-0.4, 1], [-1, 0], [-0.7, -1], [-0.3, -1], [1, -0.6]];

/** Lines at which a blade is scored to be snapped off. */
const SCORES: number = 7;

/** The thumb pad's profile: shares of its half length and of its rise. */
const PAD: readonly (readonly [along: number, up: number])[] = [
  [-1, 0], [1, 0], [0.97, 0.55], [0.84, 1], [0.76, 1], [0.72, 0.84], [0.66, 0.96], [0.62, 0.8], [0.56, 0.9], [0.52, 0.76],
  [0.46, 0.84], [0.36, 0.7], [-0.36, 0.7], [-0.46, 0.84], [-0.52, 0.76], [-0.56, 0.9], [-0.62, 0.8], [-0.66, 0.96],
  [-0.72, 0.84], [-0.76, 1], [-0.84, 1], [-0.97, 0.55],
];

/** The ribbed shell, scored blade and thumb pad of a box cutter, or the shaped handle and frame of a tape gun. */
export function detailPackingTool(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypePackingTools.Affordance, Dimension>,
  params: AutoMovieArchetypePackingTools.IParams,
): Drawings {
  if (params.kind === "packingTapeDispenser")
    return [
      { part: "handle", form: pistolHandle() },
      ...eased(parts, "plate", PLATE, "frameThickness", [[0, 0.3], [0.12, 0.08], [0.25, 0], [0.75, 0], [0.88, 0.08], [1, 0.3]]),
    ];
  const { slant } = { ...BOX_CUTTER_BUILD, ...params.build };
  return [
    ...eased(parts, "body", [...SHELL, ...SHELL.map(([x, y]) => [-x, y] as const).reverse()], "bodyThickness", [
      [0, 0.1], [0.008, 0.03], [0.02, 0], ...grooves(0.12, 0.42, 7, 0.045, 0).map(([inset, at]) => [at, inset] as const),
      [0.98, 0], [0.992, 0.03], [1, 0.1],
    ]),
    { part: "blade", form: scoredBlade(slant) },
    {
      part: "slider",
      form: outlineForm<Dimension>(
        PAD.map(([along, up]) => ({ x: scaled(0.5 * along, quantityOf("sliderLength")), y: scaled(up, quantityOf("sliderRise")) })),
        quantityOf("sliderWidth"),
        [[0, 0.94], [0.08, 1], [0.92, 1], [1, 0.94]],
      ),
    },
  ];
}

function eased(
  parts: Parts, id: string, inward: Inward, unit: Dimension, edge: Parameters<typeof extrudedForm>[3],
): Drawings {
  return parts.flatMap((part) => {
    const form = part.id === id ? extrudedForm<Dimension>(part, inward, quantityOf(unit), edge) : undefined;
    return form ? [{ part: id, form }] : [];
  });
}

/** A thin core that shows in the scores between equal slanted sections. */
function scoredBlade(slant: number): Drawings[number]["form"] {
  const [length, width, thickness] = [quantityOf("bladeLength"), quantityOf("bladeWidth"), quantityOf("bladeThickness")];
  /** Between two shares of the length on the long side, each running back over the width. */
  const section = (from: number, to: number, depth: IDetailForm.Length<Dimension>) => {
    const corner = (side: 1 | -1, share: number) => ({
      x: scaled(0.5 * side, width),
      y: side === 1 || share === 0 ? scaled(share, length) : sum(scaled(share, length), scaled(-slant, width)),
    });
    return outlineForm<Dimension>([corner(-1, from), corner(1, from), corner(1, to), corner(-1, to)], depth, [[0, 1], [1, 1]]);
  };
  return Sketch.group<Dimension>([
    { form: section(0, 1, scaled(0.6, thickness)) },
    ...Array.from({ length: SCORES }, (_, index) => ({
      form: section(index === 0 ? 0 : (index + 0.03) / SCORES, index === SCORES - 1 ? 1 : (index + 0.97) / SCORES, thickness),
    })),
  ]);
}

/** A pistol handle whose front has a place for each of four fingers. */
function pistolHandle(): Drawings[number]["form"] {
  const height = quantityOf("handleLength");
  return carvedForm("y", [
    [0, 0.84, 0.8], [0.02, 0.96, 0.95], [0.05, 1, 1], [0.12, 1, 1], [0.21, 0.92, 1, 2, -0.08], [0.31, 1, 1], [0.41, 0.92, 1, 2, -0.08],
    [0.51, 1, 1], [0.61, 0.92, 1, 2, -0.08], [0.71, 1, 1], [0.81, 0.92, 1, 2, -0.08], [0.92, 1, 1], [1, 1, 1],
  ])<Dimension>({
    size: { x: quantityOf("handleWidth"), y: height, z: quantityOf("handleDepth") },
    middle: scaled(0.5, height),
  });
}
