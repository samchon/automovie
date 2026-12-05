import { AutoMovieEngineSolidVector, AutoMovieEngineViewAxis, AutoMovieEngineViewSection } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieViewPart } from "@automovie/interface";
import type { HumanF1EyeConstructionSection } from "./HumanF1EyeConstructionSection";


/** Lofts one side's orbital part from its section rows, reflected by `side`. */
export function humanF1EyeConstructionLoft(
  name: string,
  eye: IAutoMovieHumanSegmentFrame,
  origin: AutoMovieVector3Tuple,
  side: 1 | -1,
  shape: readonly HumanF1EyeConstructionSection[],
): IAutoMovieViewPart {
  const start: number = shape[0]!.station;
  const end: number = shape.at(-1)!.station;
  const rows: number = Math.ceil((end - start) / 0.5);
  const reflect = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], side * p[2]];
  const outline = (
    read: (row: HumanF1EyeConstructionSection) => number,
  ): IAutoMovieViewPart.IOutline => ({
    knots: shape.map((row, i) => ({
      site: `${name}.${i}`,
      station: row.station,
      value: read(row),
    })),
  });
  const ellipse: number = AutoMovieEngineViewSection.ELLIPSE;
  const order: [number, number, number, number] =
    side === 1 ? [1, 0, 2, 3] : [0, 1, 3, 2];
  const departures =
    shape[0]!.shoulders === undefined
      ? undefined
      : (order.map(
          (quarter): IAutoMovieViewPart.IOutline =>
            outline((row): number => row.shoulders![quarter]! - ellipse),
        ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>);
  return {
    name,
    axis: AutoMovieEngineViewAxis.straight(
      reflect(origin),
      AutoMovieEngineSolidVector.scale(reflect(eye.axes[1]), -side),
      reflect(eye.axes[2]),
    ),
    stations: Array.from({ length: rows + 1 }, (_, i): number =>
      i === rows ? end : start + ((end - start) * i) / rows,
    ),
    front: {
      positive: outline((row): number => (side === 1 ? row.lower : row.upper)),
      negative: outline((row): number => side === 1 ? -row.upper : -row.lower),
    },
    side: {
      positive: outline((row): number => row.lateral),
      negative: outline((row): number => -row.medial),
    },
    fullness: {
      kind: "shoulder",
      shoulder: outline((): number => ellipse),
      ...(departures === undefined ? {} : { departures }),
    },
    pole: "both",
    order: 32,
    samples: 128,
  };
}
