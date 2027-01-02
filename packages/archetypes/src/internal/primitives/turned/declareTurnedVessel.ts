import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareRisingStations } from "./declareRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = AutoMovieArchetypeContact.Site["frame"];
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

/** One open vessel with a floor, wall, rim sites and optional wall grips. */
export function declareTurnedVessel(input: AutoMovieArchetypeTurned.IVesselInput): IAutoMoviePartLeaf {
  const stations: readonly AutoMovieArchetypeTurned.IVesselStation[] = input.stations;
  const first: AutoMovieArchetypeTurned.IVesselStation = stations[0]!;
  const last: AutoMovieArchetypeTurned.IVesselStation = stations[stations.length - 1]!;
  const wall: AutoMovieArchetypeTurned.IWall = input.wall;
  const isBore = (value: AutoMovieArchetypeTurned.IWall): value is AutoMovieArchetypeTurned.IWallBore =>
    typeof value === "object" && "bore" in value;
  const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
  const free = (radius: M): M =>
    isBore(wall) ? wall.bore : AutoMovieArchetypeMeasure.difference(radius, wall);
  const wallAt = (radius: M): M =>
    isBore(wall) ? AutoMovieArchetypeMeasure.difference(radius, wall.bore) : wall;

  const floorY = AutoMovieArchetypeMeasure.sum([first.y, input.floor]);
  const second = stations[1]!;
  const floorRadius = free(AutoMovieArchetypeMeasure.sum([
    first.radius,
    AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.difference(second.radius, first.radius),
      AutoMovieArchetypeMeasure.ratio(input.floor, AutoMovieArchetypeMeasure.difference(second.y, first.y)),
    ]),
  ]));
  const profile: { readonly x: M; readonly y: M }[] = [
    { x: 0, y: first.y },
    ...stations.map(({ y, radius }) => ({ x: radius, y })),
    ...stations
      .slice(1)
      .reverse()
      .map(({ y, radius }) => ({ x: free(radius), y })),
    { x: floorRadius, y: floorY },
    { x: 0, y: floorY },
  ];
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "ring",
    profile,
  };

  const up = (y: M): Frame => ({
    type: "turns",
    xyz: [0, y, 0],
    turns: [],
  });
  const down = (y: M): Frame => ({
    type: "turns",
    xyz: [0, y, 0],
    turns: [{ axis: "x", degrees: 180 }],
  });

  const wallThickness: M = wallAt(last.radius);
  const edgeRadius: M = AutoMovieArchetypeMeasure.difference(last.radius, half(wallThickness));
  const sites: Record<string, Surface> = {
    rest: AutoMovieArchetypeContact.of({
      frame: down(first.y),
      shape: { type: "round", radius: first.radius },
    }),
    inside: AutoMovieArchetypeContact.of({
      frame: up(floorY),
      shape: { type: "round", radius: floorRadius },
    }),
    mouth: AutoMovieArchetypeContact.of({
      frame: up(last.y),
      shape: { type: "round", radius: free(last.radius) },
    }),
    edge: AutoMovieArchetypeContact.of({
      frame: up(last.y),
      shape: {
        type: "round",
        radius: edgeRadius,
        thickness: wallThickness,
      },
    }),
  };

  const trig = (fn: "sin" | "cos", angle: M): M => ({
    function: fn,
    of: angle,
  });
  if (input.lips !== undefined) {
    for (const [name, angle] of Object.entries(input.lips)) {
      const cos: M = trig("cos", angle);
      const sin: M = trig("sin", angle);
      const frame: Frame = {
        type: "facing",
        xyz: [AutoMovieArchetypeMeasure.product([edgeRadius, cos]), last.y, AutoMovieArchetypeMeasure.product([edgeRadius, sin])],
        out: [0, 1, 0],
        along: [AutoMovieArchetypeMeasure.difference(0, sin), 0, cos],
      };
      sites[name] = AutoMovieArchetypeContact.of({ frame, shape: { type: "point" } });
    }
  }
  if (input.grips !== undefined) {
    for (const [name, grip] of Object.entries(input.grips)) {
      const cos: M = trig("cos", grip.toward);
      const sin: M = trig("sin", grip.toward);
      const direction: readonly [M, M, M] = [cos, 0, sin];
      const frame: Frame = {
        type: "facing",
        xyz: [0, grip.at, 0],
        out: direction,
        along: [0, 1, 0],
      };
      const site: Surface = {
        ...AutoMovieArchetypeContact.of({
          frame,
          shape: { type: "pad", width: grip.height, depth: grip.width },
        }),
        project: { type: "exit", toward: direction, normal: true },
      };
      sites[name] = site;
    }
  }

  const mount: Frame = input.by === "rim" ? down(last.y) : up(first.y);
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: { frame: mount, accepts: "both" },
    bottom: { frame: down(first.y), accepts: "support" },
    rim: { frame: up(last.y), accepts: "support" },
    floor: { frame: up(floorY), accepts: "support" },
  };
  const places = declareRisingStations(input.stations);
  const rising: readonly IAutoMoviePartLeaf.IRisingPlace[] = [
    ...places.slice(0, 1),
    { path: ["floor"], value: floorY },
    ...places.slice(1),
  ];

  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    sites,
    rising,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
