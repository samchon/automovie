import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieParameterizeSweepSection,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { roundSegments } from "../model-form/roundSegments";
import { countSweepColumns } from "../sweep-form/countSweepColumns";
import { parameterizeSweepSection } from "../sweep-form/parameterizeSweepSection";
import type { IFinishRuler } from "./IFinishRuler";
import { SECTION_AXES } from "./SECTION_AXES";
import { roundedRing } from "./roundedRing";

/** Draw the sections of one loop with equally many points, so that each runs to the same point of the next. */
export function sectionRings(
  sections: readonly {
    readonly section: IAutoMovieModelDrawingFinish.ISection;
    readonly scale: readonly [first: number, second: number];
  }[],
  axis: IAutoMovieModelDrawingFinish.Axis,
  ruler: IFinishRuler,
): readonly (readonly IAutoMovieVector2[])[] {
  const { type } = sections[0]!.section;
  if (sections.some(({ section }) => section.type !== type))
    throw new RangeError("Sections that follow each other must be of one type.");
  const [first, second] = SECTION_AXES[axis];
  const pair = ([a, b]: Pair): readonly [number, number] =>
    [ruler.across(a, first), ruler.across(b, second)];
  const own = <Type extends typeof type>(_: Type) => sections as readonly {
    readonly section: Extract<IAutoMovieModelDrawingFinish.ISection, { readonly type: Type }>;
    readonly scale: readonly [first: number, second: number];
  }[];
  switch (type) {
    case "ellipse": {
      const curves = own(type).map((
        { section: { half = [1, 1], centre = [0, 0], power = 2 }, scale: [u, v] },
      ) => {
        const curve = parameterizeSweepSection({
          type: "superellipse", right: 1, left: 1, up: 1, down: 1,
          exponents: { upperRight: power, upperLeft: power, lowerLeft: power, lowerRight: power },
        });
        const [a, b] = pair(half);
        const [x, y] = pair(centre);
        return {
          segments: curve.segments,
          point: (at: number): IAutoMovieVector2 => {
            const place: IAutoMovieVector2 = curve.point(at);
            return { x: u * (x + a * place.x), y: v * (y + b * place.y) };
          },
        } satisfies IAutoMovieParameterizeSweepSection.IResult;
      });
      const count: number = countSweepColumns(curves, DRAWN_DEVIATION);
      return curves.map(({ point }) =>
        Array.from({ length: count }, (_, k) => point(k / count)),
      );
    }
    case "rectangle": {
      let largest = 0;
      const rows = own(type).map((
        { section: { half = [1, 1], centre = [0, 0], round = 0 }, scale: [u, v] },
      ) => {
        const size = pair(half);
        if (typeof round === "number") {
          const radius = round * ruler.unit;
          largest = Math.max(largest, radius * Math.max(u, v));
          return { size, centre, u, v, radius };
        }
        if (round.length !== 2 || !round.every((share) => share >= 0 && share <= 1))
          throw new RangeError("A corner radius must be a share from zero to one of its half side.");
        const radius = [size[0] * round[0], size[1] * round[1]] as const;
        // The larger scaled radius bounds the error of both components
        // of the affine image of the unit circular arc.
        largest = Math.max(largest, Math.abs(u * radius[0]), Math.abs(v * radius[1]));
        return { size, centre, u, v, radius };
      });
      const steps = largest > 0 ? roundSegments(largest, 90) : 0;
      return rows.map(({ size, centre, u, v, radius }) => {
        const [x, y] = pair(centre);
        return roundedRing(size, radius, steps)
          .map((point) => ({ x: u * (x + point.x), y: v * (y + point.y) }));
      });
    }
    case "polygon": {
      const rings = own(type).map(({ section: { points }, scale: [u, v] }) =>
        points.map((point): IAutoMovieVector2 => {
          const [x, y] = pair(point);
          return { x: u * x, y: v * y };
        }),
      );
      if (rings.some((ring) => ring.length !== rings[0]!.length))
        throw new RangeError("Polygons that follow each other need equally many corners.");
      return rings;
    }
    case "ribs": {
      const [{ section: { count, pitch } }] = own(
        type,
      ) as [ReturnType<typeof own<"ribs">>[number]];
      if (
        own(type).some(({ section }) => section.count !== count || section.pitch.length !== pitch.length)
      )
        throw new RangeError("Ribs that follow each other need equal counts and pitches of equally many points.");
      return own(type).map(({ section, scale: [u, v] }) =>
        Array.from({ length: count }, (_, rib) => section.pitch.map((
          [turn, radius],
        ): IAutoMovieVector2 => {
          const angle: number = 2 * Math.PI * ((rib + turn) / count);
          const reach: number = ruler.across(radius, first);
          return { x: u * reach * cosBinary64(angle), y: v * reach * sinBinary64(angle) };
        })).flat());
    }
  }
}

type Pair = readonly [
  first: IAutoMovieModelDrawingFinish.Measure,
  second: IAutoMovieModelDrawingFinish.Measure,
];
