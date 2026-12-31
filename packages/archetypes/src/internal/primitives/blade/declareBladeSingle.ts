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

/** A single-edged blade from shoulder to tip with optional ridge, edge thickness and fuller. */
export function declareBladeSingle(input: AutoMovieArchetypeBlade.ISingleInput): IAutoMoviePartLeaf {
  const stations: readonly AutoMovieArchetypeBlade.ISingleStationVariant[] = input.stations;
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
  const first: AutoMovieArchetypeBlade.ISingleStationVariant = stations[0]!;
  const last: AutoMovieArchetypeBlade.ISingleStationVariant = stations[stations.length - 1]!;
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
  const section = (station: AutoMovieArchetypeBlade.ISingleStationVariant): Vertex[] => {
    const y: M = station.y;
    const edgeHalf: M | undefined =
      station.edgeThickness !== undefined ? half(station.edgeThickness) : undefined;
    const edgeX: M = edgeHalf === undefined ? 0 : edgeHalf;
    const ridge: M | undefined = station.ridge;
    const spineThickness: M | undefined = station.spineThickness;
    const spineHalf: M = ridge !== undefined && spineThickness !== undefined
      ? half(spineThickness)
      : half(station.thickness);
    const edgePoints: Vertex[] = edgeHalf === undefined
      ? [point(0, station.edge, y)]
      : [point(edgeHalf, station.edge, y), point(neg(edgeHalf), station.edge, y)];
    if (fuller !== undefined) {
      const ridgeHalf: M = half(station.thickness);
      const surfaceX = (z: M): M => {
        if (ridge !== undefined && spineThickness !== undefined) {
          const spineRidge: M = AutoMovieArchetypeMeasure.sum<string>([
            spineHalf,
            AutoMovieArchetypeMeasure.product<string>([
              AutoMovieArchetypeMeasure.difference<string>(ridgeHalf, spineHalf),
              AutoMovieArchetypeMeasure.ratio<string>(
                AutoMovieArchetypeMeasure.difference<string>(z, station.spine),
                AutoMovieArchetypeMeasure.difference<string>(ridge, station.spine),
              ),
            ]),
          ]);
          const ridgeEdge: M = AutoMovieArchetypeMeasure.sum<string>([
            ridgeHalf,
            AutoMovieArchetypeMeasure.product<string>([
              AutoMovieArchetypeMeasure.difference<string>(edgeX, ridgeHalf),
              AutoMovieArchetypeMeasure.ratio<string>(
                AutoMovieArchetypeMeasure.difference<string>(z, ridge),
                AutoMovieArchetypeMeasure.difference<string>(station.edge, ridge),
              ),
            ]),
          ]);
          return AutoMovieArchetypeMeasure.least<string>([spineRidge, ridgeEdge]);
        }
        return AutoMovieArchetypeMeasure.sum<string>([
          spineHalf,
          AutoMovieArchetypeMeasure.product<string>([
            AutoMovieArchetypeMeasure.difference<string>(edgeX, spineHalf),
            AutoMovieArchetypeMeasure.ratio<string>(
              AutoMovieArchetypeMeasure.difference<string>(z, station.spine),
              AutoMovieArchetypeMeasure.difference<string>(station.edge, station.spine),
            ),
          ]),
        ]);
      };
      const width: M = AutoMovieArchetypeMeasure.difference<string>(station.edge, station.spine);
      const middle: M = AutoMovieArchetypeMeasure.sum<string>([
        station.spine,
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
      const rootPoint: Vertex = point(spineHalf, station.spine, y);
      const rearPoint: Vertex = point(xRear, rear, y);
      const frontPoint: Vertex = point(xFront, front, y);
      if (ridge !== undefined && spineThickness !== undefined) {
        const ridgePoint: Vertex = point(ridgeHalf, ridge, y);
        const before: M = AutoMovieArchetypeMeasure.gt<string>(rear, ridge);
        const after: M = AutoMovieArchetypeMeasure.gt<string>(ridge, front);
        const inside: M = AutoMovieArchetypeMeasure.product<string>([
          AutoMovieArchetypeMeasure.gt<string>(ridge, rear),
          AutoMovieArchetypeMeasure.gt<string>(front, ridge),
        ]);
        const valleyZ: M = AutoMovieArchetypeMeasure.sum<string>([
          centre,
          AutoMovieArchetypeMeasure.product<string>([AutoMovieArchetypeMeasure.difference<string>(ridge, centre), inside]),
        ]);
        const valleyX: M = AutoMovieArchetypeMeasure.product<string>([
          surfaceX(valleyZ),
          AutoMovieArchetypeMeasure.difference<string>(1, depthAt(y)),
        ]);
        const valleyPoint: Vertex = point(valleyX, valleyZ, y);
        const edgePlus: Vertex = edgeHalf === undefined
          ? point(0, station.edge, y)
          : point(edgeHalf, station.edge, y);
        const slotA: Vertex = blend(before, ridgePoint, midway(rootPoint, rearPoint));
        const slotB: Vertex = blend(after, ridgePoint, midway(frontPoint, edgePlus));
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
          negate(rootPoint),
        ];
      }
      const valley: M = AutoMovieArchetypeMeasure.product<string>([
        surfaceX(centre),
        AutoMovieArchetypeMeasure.difference<string>(1, depthAt(y)),
      ]);
      const valleyPoint: Vertex = point(valley, centre, y);
      return [
        rootPoint,
        rearPoint,
        valleyPoint,
        frontPoint,
        ...edgePoints,
        negate(frontPoint),
        negate(valleyPoint),
        negate(rearPoint),
        negate(rootPoint),
      ];
    }
    if (ridge !== undefined && spineThickness !== undefined) {
      const ridgeZ: M = ridge;
      const ridgeHalf: M = half(station.thickness);
      const spineHalfExact: M = half(spineThickness);
      const spinePlus: Vertex = point(spineHalfExact, station.spine, y);
      const spineMinus: Vertex = point(neg(spineHalfExact), station.spine, y);
      const ridgePlus: Vertex = point(ridgeHalf, ridgeZ, y);
      const ridgeMinus: Vertex = point(neg(ridgeHalf), ridgeZ, y);
      return edgeHalf !== undefined
        ? [
            spinePlus,
            ridgePlus,
            point(edgeHalf, station.edge, y),
            point(neg(edgeHalf), station.edge, y),
            ridgeMinus,
            spineMinus,
          ]
        : [
            spinePlus,
            ridgePlus,
            point(0, station.edge, y),
            ridgeMinus,
            spineMinus,
          ];
    }
    const spinePlus: Vertex = point(spineHalf, station.spine, y);
    const spineMinus: Vertex = point(neg(spineHalf), station.spine, y);
    return edgeHalf !== undefined
      ? [
          spinePlus,
          point(edgeHalf, station.edge, y),
          point(neg(edgeHalf), station.edge, y),
          spineMinus,
        ]
      : [spinePlus, point(0, station.edge, y), spineMinus];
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
