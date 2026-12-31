import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeBlade } from "../../../primitives/shapes/AutoMovieArchetypeBlade";
import { declareBladeRisingStations } from "./declareBladeRisingStations";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = AutoMovieArchetypeContact.Site["frame"];
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Vertex = { readonly x: M; readonly y: M; readonly z: M };

/** A double-edged blade from shoulder to tip with optional edge thickness, ridge and fuller. */
export function declareBladeDouble(input: AutoMovieArchetypeBlade.IDoubleInput): IAutoMoviePartLeaf {
  const stations: readonly AutoMovieArchetypeBlade.IDoubleStationVariant[] = input.stations;
  const half = (value: M): M => AutoMovieArchetypeMeasure.product<string>([0.5, value]);
  const neg = (value: M): M => AutoMovieArchetypeMeasure.difference<string>(0, value);
  const point = (x: M, z: M, y: M): Vertex => ({ x, y, z });
  const negate = (vertex: Vertex): Vertex => point(neg(vertex.x), vertex.z, vertex.y);
  const blend = (on: M, yes: Vertex, no: Vertex): Vertex => ({
    x: AutoMovieArchetypeMeasure.sum<string>([
      no.x,
      AutoMovieArchetypeMeasure.product<string>([AutoMovieArchetypeMeasure.difference<string>(yes.x, no.x), on]),
    ]),
    y: no.y,
    z: AutoMovieArchetypeMeasure.sum<string>([
      no.z,
      AutoMovieArchetypeMeasure.product<string>([AutoMovieArchetypeMeasure.difference<string>(yes.z, no.z), on]),
    ]),
  });
  const midway = (first: Vertex, second: Vertex): Vertex => point(
    half(AutoMovieArchetypeMeasure.sum<string>([first.x, second.x])),
    half(AutoMovieArchetypeMeasure.sum<string>([first.z, second.z])),
    first.y,
  );
  const fuller = input.fuller;
  const first: AutoMovieArchetypeBlade.IDoubleStationVariant = stations[0]!;
  const last: AutoMovieArchetypeBlade.IDoubleStationVariant = stations[stations.length - 1]!;
  const depthAt = (y: M): M => {
    if (fuller === undefined) return 0;
    if (fuller.ends === undefined) return fuller.depth;
    const full: M = fuller.full ?? 0;
    const share: M = AutoMovieArchetypeMeasure.ratio<string>(
      AutoMovieArchetypeMeasure.difference<string>(y, first.y),
      AutoMovieArchetypeMeasure.difference<string>(last.y, first.y),
    );
    const runout: M = AutoMovieArchetypeMeasure.least<string>([
      1,
      AutoMovieArchetypeMeasure.greatest<string>([
        0,
        AutoMovieArchetypeMeasure.ratio<string>(
          AutoMovieArchetypeMeasure.difference<string>(fuller.ends, share),
          AutoMovieArchetypeMeasure.difference<string>(fuller.ends, full),
        ),
      ]),
    ]);
    return AutoMovieArchetypeMeasure.product<string>([fuller.depth, runout]);
  };
  const section = (station: AutoMovieArchetypeBlade.IDoubleStationVariant): Vertex[] => {
    const y: M = station.y;
    const edgeHalf: M | undefined =
      station.edgeThickness !== undefined ? half(station.edgeThickness) : undefined;
    const edgeX: M = edgeHalf === undefined ? 0 : edgeHalf;
    const ridgeZ: M = station.ridge !== undefined
      ? station.ridge
      : half(AutoMovieArchetypeMeasure.sum<string>([station.edge, station.back]));
    const ridgeHalf: M = half(station.thickness);
    if (fuller !== undefined) {
      const surfaceX = (z: M): M => {
        const backRidge: M = AutoMovieArchetypeMeasure.sum<string>([
          edgeX,
          AutoMovieArchetypeMeasure.product<string>([
            AutoMovieArchetypeMeasure.difference<string>(ridgeHalf, edgeX),
            AutoMovieArchetypeMeasure.ratio<string>(
              AutoMovieArchetypeMeasure.difference<string>(z, station.back),
              AutoMovieArchetypeMeasure.difference<string>(ridgeZ, station.back),
            ),
          ]),
        ]);
        const ridgeEdge: M = AutoMovieArchetypeMeasure.sum<string>([
          ridgeHalf,
          AutoMovieArchetypeMeasure.product<string>([
            AutoMovieArchetypeMeasure.difference<string>(edgeX, ridgeHalf),
            AutoMovieArchetypeMeasure.ratio<string>(
              AutoMovieArchetypeMeasure.difference<string>(z, ridgeZ),
              AutoMovieArchetypeMeasure.difference<string>(station.edge, ridgeZ),
            ),
          ]),
        ]);
        return AutoMovieArchetypeMeasure.least<string>([backRidge, ridgeEdge]);
      };
      const width: M = AutoMovieArchetypeMeasure.difference<string>(station.edge, station.back);
      const middle: M = AutoMovieArchetypeMeasure.sum<string>([
        station.back,
        AutoMovieArchetypeMeasure.product<string>([0.5, width]),
      ]);
      const centre: M = AutoMovieArchetypeMeasure.sum<string>([
        middle,
        AutoMovieArchetypeMeasure.product<string>([fuller.place, width]),
      ]);
      const halfWidth: M = AutoMovieArchetypeMeasure.product<string>([0.5, fuller.width, width]);
      const rear: M = AutoMovieArchetypeMeasure.difference<string>(centre, halfWidth);
      const front: M = AutoMovieArchetypeMeasure.sum<string>([centre, halfWidth]);
      const xRear: M = surfaceX(rear);
      const xFront: M = surfaceX(front);
      const rearPoint: Vertex = point(xRear, rear, y);
      const frontPoint: Vertex = point(xFront, front, y);
      const rootPoint: Vertex = point(edgeX, station.back, y);
      const edgePlus: Vertex = edgeHalf === undefined
        ? point(0, station.edge, y)
        : point(edgeHalf, station.edge, y);
      const ridgePoint: Vertex = point(ridgeHalf, ridgeZ, y);
      const before: M = AutoMovieArchetypeMeasure.gt<string>(rear, ridgeZ);
      const after: M = AutoMovieArchetypeMeasure.gt<string>(ridgeZ, front);
      const inside: M = AutoMovieArchetypeMeasure.product<string>([
        AutoMovieArchetypeMeasure.gt<string>(ridgeZ, rear),
        AutoMovieArchetypeMeasure.gt<string>(front, ridgeZ),
      ]);
      const valleyZ: M = AutoMovieArchetypeMeasure.sum<string>([
        centre,
        AutoMovieArchetypeMeasure.product<string>([AutoMovieArchetypeMeasure.difference<string>(ridgeZ, centre), inside]),
      ]);
      const valleyX: M = AutoMovieArchetypeMeasure.product<string>([
        surfaceX(valleyZ),
        AutoMovieArchetypeMeasure.difference<string>(1, depthAt(y)),
      ]);
      const valleyPoint: Vertex = point(valleyX, valleyZ, y);
      const slotA: Vertex = blend(before, ridgePoint, midway(rootPoint, rearPoint));
      const slotB: Vertex = blend(after, ridgePoint, midway(frontPoint, edgePlus));
      const edgePoints: Vertex[] = edgeHalf === undefined
        ? [edgePlus]
        : [edgePlus, point(neg(edgeHalf), station.edge, y)];
      const rootMinus: Vertex[] = edgeHalf === undefined
        ? []
        : [point(neg(edgeHalf), station.back, y)];
      return [
        rootPoint,
        slotA,
        rearPoint,
        valleyPoint,
        frontPoint,
        slotB,
        ...edgePoints,
        negate(slotB),
        negate(frontPoint),
        negate(valleyPoint),
        negate(rearPoint),
        negate(slotA),
        ...rootMinus,
      ];
    }
    const ridgePlus: Vertex = point(ridgeHalf, ridgeZ, y);
    const ridgeMinus: Vertex = point(neg(ridgeHalf), ridgeZ, y);
    if (edgeHalf !== undefined) {
      return [
        point(edgeHalf, station.back, y),
        ridgePlus,
        point(edgeHalf, station.edge, y),
        point(neg(edgeHalf), station.edge, y),
        ridgeMinus,
        point(neg(edgeHalf), station.back, y),
      ];
    }
    return [
      point(0, station.back, y),
      ridgePlus,
      point(0, station.edge, y),
      ridgeMinus,
    ];
  };
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "loft",
    outer: stations.map(section),
  };
  const span: M = AutoMovieArchetypeMeasure.difference<string>(last.y, first.y);
  const midY: M = AutoMovieArchetypeMeasure.sum<string>([first.y, half(span)]);
  const edgeFrame: Frame = {
    type: "facing",
    xyz: [0, midY, 0],
    out: [0, 0, 1],
    along: [0, 1, 0],
  };
  const falseFrame: Frame = {
    type: "facing",
    xyz: [0, midY, 0],
    out: [0, 0, -1],
    along: [0, 1, 0],
  };
  const tipFrame: Frame = {
    type: "facing",
    xyz: [0, 0, 0],
    out: [0, 1, 0],
  };
  const sites: Record<string, Surface> = {
    edge: {
      ...AutoMovieArchetypeContact.of({ frame: edgeFrame, shape: { type: "edge", length: span } }),
      project: { type: "exit", toward: [0, 0, 1] },
    },
    falseEdge: {
      ...AutoMovieArchetypeContact.of({ frame: falseFrame, shape: { type: "edge", length: span } }),
      project: { type: "exit", toward: [0, 0, -1] },
    },
    tip: {
      ...AutoMovieArchetypeContact.of({ frame: tipFrame, shape: { type: "point" } }),
      project: { type: "farthest", toward: [0, 1, 0] },
    },
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: { type: "turns", xyz: [0, first.y, 0], turns: [] },
      accepts: "both",
    },
  };
  return {
    type: "leaf",
    element: { ...input.matter, shape },
    ports,
    sites,
    rising: declareBladeRisingStations(stations),
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  };
}
