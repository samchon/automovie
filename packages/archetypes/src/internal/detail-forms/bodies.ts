import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawingFinish } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";

/** Show a cell by several bodies that are laid out in its sides. */
export function bodies(
  ...dress: readonly ICellDress.IBody[]
): IDetailForm.Dress {
  return {
    type: "finish",
    unit: "shortest",
    bodies: dress.map((body) =>
      "stud" in body ? studded(body) : { form: lofted(body) },
    ),
  };
}

type Measure = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.Measure, never>;

function single(place: ICellDress.Place): place is IDetailForm.Length<never> {
  return !Array.isArray(place);
}

/** A place is told in whole sides from the middle, and a finish counts half of them. */
function across(place: ICellDress.Place): Measure {
  return single(place) ? scaled<never>(2, place) : [scaled<never>(2, place[0]), scaled<never>(2, place[1])];
}

/** The same place from the lower end on. */
function along(place: ICellDress.Place): Measure {
  return single(place)
    ? sum<never>(place, 0.5)
    : [sum<never>(place[0], 0.5), scaled<never>(2, place[1])];
}

function lofted(
  { axis, sections, openings = [] }: ICellDress.ILofted,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IDrawn, never> {
  return {
    type: "drawn",
    axis,
    stations: sections.map(({ station, outline }) => ({ at: along(station), section: section(axis, outline) })),
    ...(sections.length > 2 && { smooth: true as const }),
    ...(openings.length && {
      hollows: openings.map((opening) => {
        const cut = "sections" in opening ? opening.sections : opening;
        return {
          section: section(axis, cut[0]!.outline),
          from: along(cut[0]!.station),
          to: along(cut.at(-1)!.station),
          ...("sections" in opening && {
            repeat: {
              type: "row" as const,
              count: opening.count,
              step: pair(axis, across(opening.step[0]), across(opening.step[1])),
            },
          }),
        };
      }),
    }),
  };
}

/** Only across Z do the cell and the finish name the section axes in the same order. */
function pair<T>(axis: ICellDress.Axis, first: T, second: T): readonly [T, T] {
  return axis === "z" ? [first, second] : [second, first];
}

function section(
  axis: ICellDress.Axis,
  outline: ICellDress.Outline,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.ISection, never> {
  if (!("first" in outline))
    return { type: "polygon", points: outline.map(([first, second]) => pair(axis, across(first), across(second))) };
  const { first, second, radius } = outline;
  return {
    type: "rectangle",
    half: pair(axis, joined(first, -1), joined(second, -1)),
    centre: pair(axis, joined(first, 1), joined(second, 1)),
    ...(radius !== undefined && { round: scaled<never>(2, radius) }),
  };
}

/** The middle of a span, or with the lower end taken off half of what it covers. */
function joined([from, to]: ICellDress.Span, sign: 1 | -1): Measure {
  const parts = (place: ICellDress.Place) => single(place)
    ? [place, 0] as const
    : place;
  const [[a, low], [b, high]] = [parts(from), parts(to)];
  const share = sum<never>(b, scaled<never>(sign, a));
  return single(from) && single(to)
    ? share
    : [share, sum<never>(high, scaled<never>(sign, low))];
}

/** A turned fitting in a cell of its own, whose half size is one unit along every axis. */
function studded(
  { stud, toward, at: [x, y, z] }: ICellDress.IStud,
): IDetailForm.Dress["bodies"][number] {
  const unit = [0, 1] as const;
  return {
    form: {
      type: "turned",
      meridian: stud.map(
        ([radius, height]) => [scaled<never>(2, radius), sum<never>(0.5, height)] as const,
      ),
    },
    size: { x: unit, y: unit, z: unit },
    at: { x: across(x), y: across(y), z: across(z) },
    turn: TURNS[toward],
  };
}

/** The turn that brings Y to each direction, degrees. */
const TURNS: Readonly<Record<ICellDress.IStud["toward"], Readonly<Partial<Record<"x" | "z", number>>>>> = {
  x: { z: -90 },
  "-x": { z: 90 },
  y: {},
  "-y": { x: 180 },
  z: { x: 90 },
  "-z": { x: -90 },
};
