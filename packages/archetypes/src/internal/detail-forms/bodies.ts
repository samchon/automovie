import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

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

type Measure = IAutoMovieModelDrawingFinish.Measure;

/** A place is told in whole sides from the middle, and a finish counts half of them. */
function across(place: ICellDress.Place): Measure {
  return typeof place === "number" ? 2 * place : [2 * place[0], 2 * place[1]];
}

/** The same place from the lower end on. */
function along(place: ICellDress.Place): Measure {
  return typeof place === "number"
    ? place + 0.5
    : [place[0] + 0.5, 2 * place[1]];
}

function lofted(
  { axis, sections, openings = [] }: ICellDress.ILofted,
): IAutoMovieModelDrawingFinish.IDrawn {
  return {
    type: "drawn",
    axis,
    stations: sections.map(({ station, outline }) => ({ at: along(station), section: section(axis, outline) })),
    ...(sections.length > 2 && { smooth: true as const }),
    ...(openings.length && {
      hollows: openings.map((opening) => ({
        section: section(axis, opening[0]!.outline),
        from: along(opening[0]!.station),
        to: along(opening.at(-1)!.station),
      })),
    }),
  };
}

function section(
  axis: ICellDress.Axis,
  outline: ICellDress.Outline,
): IAutoMovieModelDrawingFinish.ISection {
  // A finish goes on from Z to X, so only across Z do both name the two axes alike.
  const pair = <T>(first: T, second: T): readonly [T, T] => axis === "z"
    ? [first, second]
    : [second, first];
  if (!("first" in outline))
    return { type: "polygon", points: outline.map(([first, second]) => pair(across(first), across(second))) };
  const { first, second, radius } = outline;
  return {
    type: "rectangle",
    half: pair(joined(first, -1), joined(second, -1)),
    centre: pair(joined(first, 1), joined(second, 1)),
    ...(radius !== undefined && { round: 2 * radius }),
  };
}

/** The middle of a span, or with the lower end taken off half of what it covers. */
function joined([from, to]: ICellDress.Span, sign: 1 | -1): Measure {
  const parts = (place: ICellDress.Place) => typeof place === "number"
    ? [place, 0] as const
    : place;
  const [[a, low], [b, high]] = [parts(from), parts(to)];
  const [share, units] = [b + sign * a, high + sign * low];
  return units === 0 ? share : [share, units];
}

/** A turned fitting in a cell of its own, whose half size is one unit along every axis. */
function studded(
  { stud, toward, at: [x, y, z] }: ICellDress.IStud,
): IAutoMovieModelDrawingFinish.IBody {
  const unit = [0, 1] as const;
  return {
    form: {
      type: "turned",
      meridian: stud.map(
        ([radius, height]) => [2 * radius, 0.5 + height] as const,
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
