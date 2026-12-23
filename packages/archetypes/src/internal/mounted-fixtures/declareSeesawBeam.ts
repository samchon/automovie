import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/**
 * A beam centred on its pivot, with a seat and a handle bar at each end. Each
 * rider faces the pivot.
 */
export function declareSeesawBeam(
  params: AutoMovieArchetypeSeesaw.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeesaw.BeamAffordance,
  AutoMovieArchetypeSeesaw.BeamDimension
> {
  const {
    length, beamMass: mass, beamWidth, beamDepth, seatWidth, seatDepth, seatThickness,
    handleRise, handleInset, handleDiameter, gripOffset, gripLength,
  } = params;
  const seatTop = beamDepth / 2 + seatThickness;
  const barHeight = seatTop + handleRise;
  const halfSpan = gripOffset + gripLength / 2;
  const ends = [
    {
      seat: "frontSeat",
      bar: "frontHandleBar",
      left: "frontLeftHandle",
      right: "frontRightHandle",
      end: 1,
      tip: "max",
    },
    {
      seat: "rearSeat",
      bar: "rearHandleBar",
      left: "rearLeftHandle",
      right: "rearRightHandle",
      end: -1,
      tip: "min",
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: `${params.id ?? "seesaw"}-beam`,
    name: "seesaw beam",
    draw: {
      family: "seesawBeam",
      units: { length: "m", mass: "kg" },
      fixed: { length, mass },
      limits: {
        // @todo The least length is a clearance of the two handle posts added up
        // by hand. It goes when the compiler can hold declared parts clear of one
        // another; that relation then takes its place.
        length: { unit: "m", required: true, minimum: 2 * (seatDepth + handleInset + handleDiameter / 2), open: "minimum", maximum: null, source: "Opposing handle posts clear the pivot" },
      },
    },
    connections: [
      { parent: { part: null }, child: { part: "beam" } },
      ...ends.map(({ seat, tip }) => ({
        parent: { part: "beam", align: { y: "max" as const, z: tip } },
        child: { part: seat, align: { y: "min" as const, z: tip } },
      })),
    ],
    parts: [
      {
        id: "beam",
        color: "#ffb703",
        shape: { type: "box", width: beamWidth, height: beamDepth, depth: length },
      },
      ...ends.map(({ seat }): IAutoMovieModelElement => ({
        id: seat,
        color: "#e04028",
        shape: { type: "box", width: seatWidth, height: seatThickness, depth: seatDepth },
      })),
      ...ends.map(({ end, tip, bar }): IAutoMovieModelElement => {
        const z = -end * (seatDepth + handleInset);
        return {
          id: `${bar}Post`,
          color: "#333333",
          shape: {
            type: "strut",
            radius: handleDiameter / 2,
            from: { part: "beam", align: { y: "max", z: tip }, offset: { z } },
            to: { part: "beam", align: { z: tip }, offset: { y: barHeight - handleDiameter / 2, z } },
          },
        };
      }),
      ...ends.map(({ bar, end, tip }): IAutoMovieModelElement => {
        // Inboard of the seat by the handle's distance, from the beam's end.
        const across = (x: number) =>
          ({
            part: "beam",
            align: { z: tip },
            offset: {
              x,
              y: barHeight,
              z: -end * (seatDepth + handleInset),
            },
          }) as const;
        return {
          id: bar,
          color: "#333333",
          shape: {
            type: "strut",
            radius: handleDiameter / 2,
            from: across(-halfSpan),
            to: across(halfSpan),
          },
        };
      }),
    ],
    sites: ends.flatMap(
      ({
        seat,
        bar,
        left,
        right,
        end,
        tip,
      }): IAutoMovieModelSite<AutoMovieArchetypeSeesaw.BeamAffordance>[] => [
        {
          id: seat,
          kind: "seat",
          // At the seat's inboard edge, where the rider's legs come over it.
          at: {
            part: "beam",
            align: { z: tip },
            offset: { y: seatTop, z: -end * seatDepth },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -end, y: 0, z: 0 },
            },
          },
          width: seatWidth,
          depth: seatDepth,
        },
        ...[
          { id: left, x: -end * gripOffset },
          { id: right, x: end * gripOffset },
        ].map(
          ({
            id,
            x,
          }): IAutoMovieModelSite<AutoMovieArchetypeSeesaw.BeamAffordance> => ({
            id,
            kind: "handle",
            symmetry: "round",
            grip: "power",
            at: {
              part: bar,
              axes: "model",
              offset: { x },
              facing: { out: { x: 0, y: 0, z: end } },
            },
            length: gripLength,
            aperture: handleDiameter,
          }),
        ),
      ],
    ),
    physics: { mass, material: "steel" },
  };
}
