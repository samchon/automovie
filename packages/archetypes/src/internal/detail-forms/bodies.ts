import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";

/** Show a cell by several bodies that are laid out in its sides. */
export function bodies(...dress: readonly ICellDress.IBody[]): IDetailForm.Dress {
  return <D extends string>({ size, middle }: IDetailForm.ICell<D>): IDetailForm.Form<D> => {
    const shortest: Length<D> = {
      operator: "min", left: size.y, right: { operator: "min", left: size.x, right: size.z },
    };
    const along = (place: ICellDress.Place, side: Length<D>): Length<D> =>
      typeof place === "number" ? scaled(place, side)
        : place[0] === 0 ? scaled(place[1], shortest)
          : sum(scaled(place[0], side), scaled(place[1], shortest));
    const drawn = dress.map((body): IDetailForm.Body<D> => {
      if (!("stud" in body)) {
        const form = lofted<D>(body, size, along);
        return middle === undefined ? { form } : { form, offset: { y: middle } };
      }
      const { stud, toward, at: [x, y, z] } = body;
      const foot: Length<D> = along(y, size.y);
      return {
        form: Sketch.revolve<D>(stud.map(([radius, rise]) =>
          ({ x: scaled(radius, shortest), y: scaled(rise, shortest) }))),
        offset: {
          x: along(x, size.x),
          y: middle === undefined ? foot : sum(middle, foot),
          z: along(z, size.z),
        },
        turn: TURNS[toward],
      };
    });
    const [only] = drawn;
    return drawn.length === 1 && only!.offset === undefined ? only!.form : Sketch.group<D>(drawn);
  };
}

type Length<D extends string> = IDetailForm.Length<D>;
type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

function lofted<D extends string>(
  { axis, sections, openings = [] }: ICellDress.ILofted,
  { x, y, z }: IDetailForm.ICell<D>["size"],
  along: (place: ICellDress.Place, side: Length<D>) => Length<D>,
): Bound<IAutoMovieConstructionLoft, D> {
  const [run, first, second] = { x: [x, z, y], y: [y, x, z], z: [z, x, y] }[axis] as
    [Length<D>, Length<D>, Length<D>];
  const rows = (
    list: readonly ICellDress.ISection[],
  ): Bound<IAutoMovieConstructionLoft.ISection, D>[] =>
    list.map(({ station, outline }) => ({
      station: along(station, run),
      outline: outline.map(({ at: [a, b], ...corner }) => {
        const one: Length<D> = along(a, first);
        const two: Length<D> = along(b, second);
        // The chart across Z has Y for its first axis.
        return { ...corner, point: axis === "z" ? [two, one] as const : [one, two] as const };
      }),
    }));
  return {
    type: "loft",
    name: "body",
    axis: { type: "straight", origin: { x: 0, y: 0, z: 0 }, ...CHARTS[axis] },
    loops: [
      { name: "outer", sections: rows(sections) },
      ...openings.map((opening, order) =>
        ({ name: `opening-${order}`, hole: true, sections: rows(opening) })),
    ],
  };
}

type Chart = Pick<Extract<IAutoMovieConstructionAxis, { type: "straight" }>, "u" | "v">;

const X = { x: 1, y: 0, z: 0 } as const;
const Y = { x: 0, y: 1, z: 0 } as const;
const Z = { x: 0, y: 0, z: 1 } as const;

/** The section plane across each axis, whose normal `v x u` is that axis. */
const CHARTS: Readonly<Record<ICellDress.Axis, Chart>> = {
  x: { u: Z, v: Y }, y: { u: X, v: Z }, z: { u: Y, v: X },
};

/** The turn that brings Y to each direction, degrees. */
const TURNS: Readonly<Record<ICellDress.IStud["toward"], Readonly<Partial<Record<"x" | "z", number>>>>> = {
  "x": { z: -90 }, "-x": { z: 90 }, "y": {}, "-y": { x: 180 }, "z": { x: 90 }, "-z": { x: -90 },
};
