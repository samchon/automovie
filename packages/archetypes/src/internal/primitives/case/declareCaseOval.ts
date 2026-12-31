import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRoundSection,
  IAutoMovieModelShapeLoft,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCase } from "../../../primitives/shapes/AutoMovieArchetypeCase";
import { declareRisingStations } from "./declareRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A leaning case of oval sections as one closed loft with an integrated floor. */
export function declareCaseOval(input: AutoMovieArchetypeCase.IOval): IAutoMoviePartLeaf {
  const stations = input.stations;
  const wall = input.wall;
  const section = (
    station: AutoMovieArchetypeCase.IOvalStation,
    inner: boolean,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelRoundSection, string> => {
    const halfW: M = AutoMovieArchetypeMeasure.product([0.5, station.width]);
    const halfD: M = AutoMovieArchetypeMeasure.product([0.5, station.depth]);
    return {
      y: station.y,
      radius: {
        x: inner ? AutoMovieArchetypeMeasure.difference(halfW, wall) : halfW,
        z: inner ? AutoMovieArchetypeMeasure.difference(halfD, wall) : halfD,
      },
      ...(station.middle === undefined ? {} : { middle: station.middle }),
    };
  };
  const first = stations[0]!;
  const second = stations[1]!;
  const last = stations[stations.length - 1]!;
  const center = (station: AutoMovieArchetypeCase.IOvalStation): readonly [M, M, M] => {
    const middle = station.middle;
    return middle === undefined
      ? [0, station.y, 0]
      : [middle[0], station.y, middle[1]];
  };
  const floorThickness: M = AutoMovieArchetypeMeasure.difference(second.y, first.y);
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> = {
    type: "loft",
    outer: stations.map((station) => section(station, false)),
    inner: stations.map((station) => section(station, true)),
    closed: true,
    floorThickness,
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: input.by === "rim"
      ? {
          frame: { type: "facing", xyz: center(last), out: [0, -1, 0], along: [1, 0, 0] },
          accepts: "both",
        }
      : {
          frame: { type: "facing", xyz: center(first), out: [0, 1, 0], along: [1, 0, 0] },
          accepts: "both",
        },
    bottom: {
      frame: { type: "facing", xyz: center(first), out: [0, -1, 0], along: [1, 0, 0] },
      accepts: "support",
    },
    rim: {
      frame: { type: "facing", xyz: center(last), out: [0, 1, 0], along: [1, 0, 0] },
      accepts: "support",
    },
    floor: {
      frame: { type: "facing", xyz: center(second), out: [0, 1, 0], along: [1, 0, 0] },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    rising: declareRisingStations(stations),
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}
