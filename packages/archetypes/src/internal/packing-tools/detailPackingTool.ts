import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { slabForm } from "../detail-forms/slabForm";
import { BOX_CUTTER_BUILD } from "./BOX_CUTTER_BUILD";

/** Lines at which a blade is scored to be snapped off. */
const SCORES: number = 7;

/** The thumb pad's profile along the slider, and up from the shell. */
const PAD: IDetailForm.Cut = ([
  [-1, 0], [1, 0], [0.97, 0.55], [0.84, 1], [0.76, 1], [0.72, 0.84], [0.66, 0.96], [0.62, 0.8], [0.56, 0.9], [0.52, 0.76],
  [0.46, 0.84], [0.36, 0.7], [-0.36, 0.7], [-0.46, 0.84], [-0.52, 0.76], [-0.56, 0.9], [-0.62, 0.8], [-0.66, 0.96],
  [-0.72, 0.84], [-0.76, 1], [-0.84, 1], [-0.97, 0.55],
] as const).map(([along, up]) => [along, difference<never>(scaled<never>(2, up), 1)] as const);

/** The scored blade and thumb pad of a box cutter, or the shaped handle of a tape gun. */
export function detailPackingTool(
  params: AutoMovieArchetypePackingTools.IParams,
): AutoMovieArchetypeDetail.ISelection<AutoMovieArchetypePackingTools.Dimension>["drawings"] {
  if (params.kind === "packingTapeDispenser")
    return [{ part: "handle", form: PISTOL_HANDLE }];
  const { slant } = { ...BOX_CUTTER_BUILD, ...params.build };
  return [
    { part: "blade", form: scoredBlade(slant) },
    {
      part: "slider",
      form: slabForm("z", PAD, [
        [0, 0.94],
        [0.08, 1],
        [0.92, 1],
        [1, 0.94],
      ]),
    },
  ];
}

/** A thin core that shows in the scores between equal slanted sections. */
function scoredBlade(slant: number): IDetailForm.Dress {
  /** Between two shares of the length on the long side, each running back over the width. */
  const section = (
    from: IDetailForm.Length<never>,
    to: IDetailForm.Length<never>,
    thick: number,
  ): IDetailForm.Dress["bodies"][number] => {
    const corner = (side: 1 | -1, share: IDetailForm.Length<never>) =>
      [
        side,
        side === 1 || share === 0
          ? difference<never>(scaled<never>(2, share), 1)
          : [difference<never>(scaled<never>(2, share), 1), scaled<never>(-2, slant)] as const,
      ] as const;
    return {
      form: {
        type: "drawn",
        axis: "z",
        stations: [
          {
            at: 0,
            section: {
              type: "polygon",
              points: [
                corner(-1, from),
                corner(1, from),
                corner(1, to),
                corner(-1, to),
              ],
            },
          },
          { at: 1 },
        ],
      },
      size: { z: thick },
    };
  };
  return {
    type: "finish",
    // The slant is told in half widths of the blade.
    unit: "x",
    bodies: [
      section(0, 1, 0.6),
      ...Array.from({ length: SCORES }, (_, index) => section(
        index === 0 ? 0 : quotient<never>(sum<never>(index, 0.03), SCORES),
        index === SCORES - 1 ? 1 : quotient<never>(sum<never>(index, 0.97), SCORES),
        1,
      )),
    ],
  };
}

/** A pistol handle whose front has a place for each of four fingers. */
const PISTOL_HANDLE: IDetailForm.Dress = carvedForm("y", [
  [0, 0.84, 0.8],
  [0.02, 0.96, 0.95],
  [0.05, 1, 1],
  [0.12, 1, 1],
  [0.21, 0.92, 1, 2, -0.08],
  [0.31, 1, 1],
  [0.41, 0.92, 1, 2, -0.08],
  [0.51, 1, 1],
  [0.61, 0.92, 1, 2, -0.08],
  [0.71, 1, 1],
  [0.81, 0.92, 1, 2, -0.08],
  [0.92, 1, 1],
  [1, 1, 1],
]);
