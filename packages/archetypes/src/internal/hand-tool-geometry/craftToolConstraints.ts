import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;
type Row = IAutoMovieModelConstraint<Dimension>;

/** The rows that divide a craft tool's length and keep its eye and loop open. */
export function craftToolConstraints(
  form: AutoMovieArchetypeCraftTool.IForm,
): readonly Row[] {
  const end = ENDS[form.end];
  return [
    {
      terms: { length: 1, grip: -1, ...end.run },
      minimum: 0,
      reason: `The hand holds the shaft behind ${end.behind}.`,
    },
    ...(form.butt === "eye"
      ? [
          {
            terms: { length: 1, eye: -1, radius: -2, ...end.run },
            minimum: 0,
            reason: "The shaft runs between the eye and the working end.",
          },
          {
            terms: { radius: 2, eyeWidth: -1 },
            minimum: 0,
            reason: "The butt stands on either side of its eye.",
          },
        ]
      : []),
    ...(typeof form.butt === "string"
      ? []
      : [
          {
            terms: { knobLength: 1, knobChamfer: -2 },
            minimum: 0,
            reason: "The knob is whole between its two ends.",
          },
        ]),
    ...(form.end === "loop"
      ? [
          {
            terms: { loop: 1, wire: -1 },
            minimum: 0,
            reason: "The wire stands round an open loop.",
          },
        ]
      : []),
    ...(form.end === "hairs"
      ? [
          {
            terms: { tipLength: 1, bellyHeight: -1 },
            minimum: 0,
            reason: "The hairs close beyond their belly.",
          },
        ]
      : []),
    ...(form.stitch === true
      ? [
          {
            terms: { stitch: 1, tipLength: -1 },
            minimum: 0,
            reason: "A stitch sits behind the point.",
          },
        ]
      : []),
  ];
}

/** What each working end takes of the length and what it is called. */
const ENDS: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IForm["end"],
    {
      run: Readonly<Partial<Record<Dimension, number>>>;
      behind: string;
    }
  >
> = {
  point: { run: { tipLength: -1 }, behind: "its tip" },
  hairs: { run: { tipLength: -1, ferrule: -1 }, behind: "its ferrule" },
  loop: { run: { loop: -2, wire: -2 }, behind: "the loop" },
};
