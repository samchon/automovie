import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";

type Dimension = AutoMovieArchetypeCraftTool.Dimension;
type Row = IAutoMovieModelConstraint<Dimension>;

/** The rows that divide a craft tool's length or order the widths of its profile. */
export function craftToolConstraints(
  form: AutoMovieArchetypeCraftTool.IForm,
): readonly Row[] {
  const end = ENDS[form.end];
  return [
    end.profile,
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

const NARROW: Row = {
  terms: { radius: 1, tipRadius: -1 },
  minimum: 0,
  reason: "The tip is no thicker than its shaft.",
};

/** What each working end takes of the length, what it is called and its own shape. */
const ENDS: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IForm["end"],
    {
      run: Readonly<Partial<Record<Dimension, number>>>;
      behind: string;
      profile: Row;
    }
  >
> = {
  point: { run: { tipLength: -1 }, behind: "its tip", profile: NARROW },
  hairs: {
    run: { tipLength: -1, ferrule: -1 },
    behind: "its ferrule",
    profile: NARROW,
  },
  loop: {
    run: { loop: -2, wire: -2 },
    behind: "the loop",
    profile: {
      terms: { loop: 1, wire: -1 },
      minimum: 0,
      reason: "The wire stands round an open loop.",
    },
  },
};
