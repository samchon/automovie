import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCase } from "../../../primitives/shapes/AutoMovieArchetypeCase";
import { declareRisingStations } from "./declareRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Station = {
  readonly y: M;
  readonly width: M;
  readonly depth: M;
  readonly cut?: M;
  readonly middle?: readonly [M, M];
};
type Point3 = { readonly x: M; readonly y: M; readonly z: M };

/** A leaning case of square or cut-corner sections as one closed loft with an integrated floor. */
export function declareCaseFlared(input: AutoMovieArchetypeCase.IFlared): IAutoMoviePartLeaf {
  const stations: readonly Station[] = input.stations;
  const wall = input.wall;
  const twiceWall: M = AutoMovieArchetypeMeasure.sum([wall, wall]);
  const innerWidth = (station: Station): M =>
    AutoMovieArchetypeMeasure.difference(station.width, twiceWall);
  const innerDepth = (station: Station): M =>
    AutoMovieArchetypeMeasure.difference(station.depth, twiceWall);
  const center = (station: Station): readonly [M, M, M] => {
    const middle = station.middle;
    return [
      middle === undefined ? 0 : middle[0],
      station.y,
      middle === undefined ? 0 : middle[1],
    ];
  };
  const section = (
    station: Station,
    inner: boolean,
  ): readonly Point3[] => {
    const width: M = inner ? innerWidth(station) : station.width;
    const depth: M = inner ? innerDepth(station) : station.depth;
    const middle = station.middle;
    const midX: M = middle === undefined ? 0 : middle[0];
    const midZ: M = middle === undefined ? 0 : middle[1];
    const halfW: M = AutoMovieArchetypeMeasure.product([0.5, width]);
    const halfD: M = AutoMovieArchetypeMeasure.product([0.5, depth]);
    const left: M = AutoMovieArchetypeMeasure.difference(midX, halfW);
    const right: M = AutoMovieArchetypeMeasure.sum([midX, halfW]);
    const near: M = AutoMovieArchetypeMeasure.difference(midZ, halfD);
    const far: M = AutoMovieArchetypeMeasure.sum([midZ, halfD]);
    const y = station.y;
    const cut = station.cut;
    if (cut === undefined) {
      return [
        { x: left, y, z: near },
        { x: right, y, z: near },
        { x: right, y, z: far },
        { x: left, y, z: far },
      ];
    }
    const leftCut: M = AutoMovieArchetypeMeasure.sum([left, cut]);
    const rightCut: M = AutoMovieArchetypeMeasure.difference(right, cut);
    const nearCut: M = AutoMovieArchetypeMeasure.sum([near, cut]);
    const farCut: M = AutoMovieArchetypeMeasure.difference(far, cut);
    return [
      { x: leftCut, y, z: near },
      { x: rightCut, y, z: near },
      { x: right, y, z: nearCut },
      { x: right, y, z: farCut },
      { x: rightCut, y, z: far },
      { x: leftCut, y, z: far },
      { x: left, y, z: farCut },
      { x: left, y, z: nearCut },
    ];
  };
  const first = stations[0]!;
  const second = stations[1]!;
  const last = stations[stations.length - 1]!;
  const floorThickness: M = AutoMovieArchetypeMeasure.difference(second.y, first.y);
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> = {
    type: "loft",
    outer: stations.map((station) => section(station, false)),
    inner: stations.map((station) => section(station, true)),
    closed: true,
    floorThickness,
  };
  const inside = { width: innerWidth(second), depth: innerDepth(second) };
  const mouth = { width: innerWidth(last), depth: innerDepth(last) };
  const restSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: center(first), out: [0, -1, 0], along: [1, 0, 0] },
    surface: { type: "rectangle", width: first.width, depth: first.depth },
    width: first.width,
    depth: first.depth,
  };
  const insideSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: center(second), out: [0, 1, 0], along: [1, 0, 0] },
    surface: { type: "rectangle", width: inside.width, depth: inside.depth },
    width: inside.width,
    depth: inside.depth,
  };
  const mouthSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: { type: "facing", xyz: center(last), out: [0, 1, 0], along: [1, 0, 0] },
    surface: { type: "rectangle", width: mouth.width, depth: mouth.depth },
    width: mouth.width,
    depth: mouth.depth,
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
    sites: { rest: restSite, inside: insideSite, mouth: mouthSite },
    rising: declareRisingStations(stations),
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}
