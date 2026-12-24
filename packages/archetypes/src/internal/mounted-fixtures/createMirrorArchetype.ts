import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_SIZES } from "./MIRROR_SIZES";
import { MIRROR_UNITS } from "./MIRROR_UNITS";
import { declareStandingMirror } from "./declareStandingMirror";
import { declareWallMirror } from "./declareWallMirror";

type Dimension = AutoMovieArchetypeMirror.Dimension;
type Row = IAutoMovieModelConstraint<Dimension>;

/**
 * The glass of a mirror whose author states none, metres: the 1/4 in that
 * Bobrick's B-290 technical data gives for its wall mirror.
 */
const GLASS: number = 0.25 * AutoMovieArchetypeUnits.INCH;

/** Declare a wall mirror or a standing one. */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMirror.Affordance, Dimension> {
  const { kind, location, id, size, source, ...fixed } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "mirror",
    units: MIRROR_UNITS,
    seed,
    fixed: { ...fixed, glass: params.glass ?? GLASS },
    limits: {
      mass: authoredLimit("kg", "The complete mirror has a weight."),
      glass: authoredLimit("m", "The glass has a thickness."),
    },
    choices: {
      kind: {
        value: kind,
        options: {
          wall: {
            limits: {
              bottom: authoredLimit("m", "The glass hangs above the floor."),
            },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                MIRROR_BANDS.wall,
                MIRROR_UNITS,
                undefined,
                {
                  fixes: ["width", "height"],
                  choices: {
                    size: {
                      value: size,
                      options: Object.fromEntries(
                        Object.entries(MIRROR_SIZES.wall!).map(
                          ([name, figures]) => [name, { figures }],
                        ),
                      ),
                    },
                  },
                },
              ),
            },
          },
          cheval: {
            limits: {
              panel: authoredLimit(
                "m",
                "The panel and its feet have a thickness.",
              ),
              foot: authoredLimit("m", "The feet have a height."),
              post: optional("m", "The posts have a width."),
              pivot: optional("m", "The panel hangs on pins above the floor."),
              tilt: optional(
                "degrees",
                "The panel tilts so far to either side.",
              ),
            },
            choices: {
              source: specimenChoice<Dimension>(
                source,
                MIRROR_BANDS.cheval,
                MIRROR_UNITS,
              ),
            },
          },
        },
      },
    },
    constraints: kind === "wall" ? WALL_ROWS : standingRows(params),
  };
  return kind === "wall"
    ? declareWallMirror(draw, params)
    : declareStandingMirror(draw, params);
}

/** A measure the author may leave out, above zero where stated. */
function optional(
  unit: "m" | "degrees",
  source: string,
): IAutoMovieModelLimit<Dimension> {
  return { unit, minimum: 0, maximum: null, open: "minimum", source };
}

const WALL_ROWS: readonly Row[] = [
  {
    terms: { width: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { height: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { bottom: 1, frame: -1 },
    minimum: 0,
    reason: "The frame hangs above the floor.",
  },
  {
    terms: { offset: 1, glass: -1 },
    minimum: 0,
    reason: "The glass lies within its frame's depth.",
  },
];

/** What keeps a standing mirror's glass and feet at a positive size. */
function standingRows(
  params: AutoMovieArchetypeMirror.IParams,
): readonly Row[] {
  const post: Row["terms"] =
    params.post === undefined
      ? { width: 1, panel: -2 }
      : { width: 1, post: -2 };
  const rows: Row[] = [
    {
      terms: post,
      minimum: 0,
      open: "minimum",
      reason: "The two posts leave room for a glass between them.",
    },
    {
      terms: { depth: 1, panel: -1 },
      minimum: 0,
      reason: "The feet reach before and behind the panel.",
    },
    {
      terms: { height: 1, foot: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The panel stands over its feet.",
    },
    {
      terms: { panel: 1, glass: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The glass has a board behind it.",
    },
  ];
  if (params.pivot !== undefined)
    rows.push(
      {
        terms: { pivot: 1, foot: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The panel hangs on pins over its lower edge.",
      },
      {
        terms: { height: 1, pivot: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The panel hangs on pins under its upper edge.",
      },
    );
  return rows;
}
