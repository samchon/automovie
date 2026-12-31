import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";
import { declareRisingStations } from "./declareRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = AutoMovieArchetypeContact.Site["frame"];

/** An oval loft along `+Y` with selectable mount, shifted sections and optional handles. */
export function declareTaperOval(input: AutoMovieArchetypeTaper.IOvalInput): IAutoMoviePartLeaf {
  const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
  const middleOf = (station: AutoMovieArchetypeTaper.IOvalStation): readonly [M, M] =>
    station.middle === undefined ? [0, 0] : station.middle;
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "loft",
    outer: input.stations.map((station) => {
      const { y, width, depth } = station;
      return {
        y,
        radius: { x: half(width), z: half(depth) },
        ...(station.middle === undefined ? {} : { middle: station.middle }),
      };
    }),
  };
  const first: AutoMovieArchetypeTaper.IOvalStation = input.stations[0]!;
  const last: AutoMovieArchetypeTaper.IOvalStation = input.stations[input.stations.length - 1]!;
  const firstMiddle = middleOf(first);
  const lastMiddle = middleOf(last);
  const bottom: Frame = {
    type: "turns",
    xyz: [firstMiddle[0], first.y, firstMiddle[1]],
    turns: [{ axis: "x", degrees: 180 }],
  };
  const top: Frame = {
    type: "turns",
    xyz: [lastMiddle[0], last.y, lastMiddle[1]],
    turns: [],
  };
  const topMount: Frame = {
    type: "turns",
    xyz: [lastMiddle[0], last.y, lastMiddle[1]],
    turns: [{ axis: "x", degrees: 180 }],
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "top"
        ? topMount
        : {
            type: "turns",
            xyz: [firstMiddle[0], first.y, firstMiddle[1]],
            turns: [],
          },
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
      const middle = handle.middle === undefined ? [0, 0] as const : handle.middle;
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
    rising: declareRisingStations(input.stations),
    ...(input.handles !== undefined ? { sites } : {}),
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}
