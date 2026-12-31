import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";
import { declareRisingStations } from "./declareRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = AutoMovieArchetypeContact.Site["frame"];
type Station = AutoMovieArchetypeTaper.ISquareStation | AutoMovieArchetypeTaper.ICutSquareStation;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, string>;

/** A square loft along `+Y`, optionally with cut corners and shifted section middles. */
export function declareTaperSquare(input: AutoMovieArchetypeTaper.ISquareInput): IAutoMoviePartLeaf {
  const stations: readonly Station[] = input.stations;
  const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
  const neg = (value: M): M => AutoMovieArchetypeMeasure.difference(0, value);
  const middleOf = (station: Station): readonly [M, M] =>
    station.middle !== undefined ? station.middle : [0, 0];
  const place = (mx: M, mz: M, x: M, z: M, y: M): Point => ({
    x: AutoMovieArchetypeMeasure.sum([mx, x]),
    y,
    z: AutoMovieArchetypeMeasure.sum([mz, z]),
  });
  const section = (station: Station): Point[] => {
    const y: M = station.y;
    const hw: M = half(station.width);
    const hd: M = half(station.depth);
    const [mx, mz] = middleOf(station);
    const cut: M | undefined = station.cut;
    if (cut !== undefined) {
      const ix: M = AutoMovieArchetypeMeasure.difference(hw, cut);
      const iz: M = AutoMovieArchetypeMeasure.difference(hd, cut);
      return [
        place(mx, mz, neg(ix), neg(hd), y),
        place(mx, mz, ix, neg(hd), y),
        place(mx, mz, hw, neg(iz), y),
        place(mx, mz, hw, iz, y),
        place(mx, mz, ix, hd, y),
        place(mx, mz, neg(ix), hd, y),
        place(mx, mz, neg(hw), iz, y),
        place(mx, mz, neg(hw), neg(iz), y),
      ];
    }
    return [
      place(mx, mz, neg(hw), neg(hd), y),
      place(mx, mz, hw, neg(hd), y),
      place(mx, mz, hw, hd, y),
      place(mx, mz, neg(hw), hd, y),
    ];
  };
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "loft",
    outer: stations.map(section),
  };
  const first: Station = stations[0]!;
  const last: Station = stations[stations.length - 1]!;
  const firstMiddle: readonly [M, M] = middleOf(first);
  const lastMiddle: readonly [M, M] = middleOf(last);
  const up = (y: M, middle: readonly [M, M]): Frame => ({
    type: "turns",
    xyz: [middle[0], y, middle[1]],
    turns: [],
  });
  const down = (y: M, middle: readonly [M, M]): Frame => ({
    type: "turns",
    xyz: [middle[0], y, middle[1]],
    turns: [{ axis: "x", degrees: 180 }],
  });
  const bottom: Frame = down(first.y, firstMiddle);
  const top: Frame = up(last.y, lastMiddle);
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "top" ? down(last.y, lastMiddle) : up(first.y, firstMiddle),
      accepts: "both",
    },
    bottom: { frame: bottom, accepts: "support" },
    top: { frame: top, accepts: "support" },
  };
  const sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>
  > = {};
  if (input.handles !== undefined) {
    for (const [name, handle] of Object.entries(input.handles)) {
      const middle: readonly [M, M] =
        handle.middle !== undefined ? handle.middle : [0, 0];
      sites[name] = AutoMovieArchetypeContact.of({
        frame: {
          type: "facing",
          xyz: [middle[0], handle.at, middle[1]],
          out: handle.palm,
          along: [0, 1, 0],
        },
        shape: { type: "handle", length: handle.length, radius: handle.radius },
      });
    }
  }
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    rising: declareRisingStations(stations),
    ...(input.handles !== undefined ? { sites } : {}),
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
