import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/**
 * A trumpet lying along `+Z` with its bell at that end, three piston valves
 * that press down and the mouthpiece at `-Z`.
 */
export function declareTrumpet(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const tubeDiameter = { dimension: "tubeDiameter" } as const;
  const bellDiameter = { dimension: "bellDiameter" } as const;
  const bellLength = { dimension: "bellLength" } as const;
  const valveDiameter = { dimension: "valveDiameter" } as const;
  const valveHeight = { dimension: "valveHeight" } as const;
  const valveSpacing = { dimension: "valveSpacing" } as const;
  const valveTravel = { dimension: "valveTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const front = mul(0.5, length);
  const back = mul(-0.5, length);
  const valves = [
    { id: "valve1", z: sub(0, valveSpacing) },
    { id: "valve2", z: mul(0, valveSpacing) },
    { id: "valve3", z: valveSpacing },
  ] as const;
  const casingBottom = mul(-0.5, valveHeight);
  const casingTop = mul(0.5, valveHeight);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trumpet",
    name: "trumpet",
    draw,
    stands: true,
    parts: [
      {
        id: "leadPipe",
        shape: {
          type: "strut",
          radius: mul(0.5, tubeDiameter),
          from: { part: null, offset: { z: back } },
          to: { part: null, offset: { z: sub(front, bellLength) } },
          round: true,
        },
        color: "#c8a24a",
      },
      {
        id: "bell",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: mul(0.5, tubeDiameter) },
            { y: bellLength, outer: mul(0.5, bellDiameter), inner: mul(0.46, bellDiameter) },
          ],
        },
        color: "#d7b566",
      },
      roundPart("mouthpiece", tubeDiameter, mul(2, tubeDiameter), "#d8dbe0"),
      ...valves.flatMap(({ id }) => [
        roundPart<Dimension>(`${id}Casing`, mul(0.5, valveDiameter), valveHeight, "#c8a24a"),
        roundPart<Dimension>(`${id}Piston`, mul(0.4, valveDiameter), mul(2, valveTravel), "#e8e9ec"),
      ]),
    ],
    connections: [
      placeAt("bell", { z: sub(front, bellLength) }, undefined, { x: 90 }),
      placeAt("mouthpiece", { z: back }, undefined, { x: -90 }),
      ...valves.flatMap(({ id, z }) => [
        placeAt<Dimension>(`${id}Casing`, { y: casingBottom, z }, { y: "min" }),
        placeAt<Dimension>(`${id}Piston`, { y: casingTop, z }, { y: "min" }),
      ]),
    ],
    joints: valves.map(({ id }) => ({
      id,
      kind: "slider" as const,
      at: {
        part: `${id}Piston`,
        align: { y: "max" as const },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
      },
      travel: valveTravel,
      carries: [`${id}Piston`],
      rides: null,
    })),
    sites: [
      {
        id: "mouthpiece",
        kind: "socket",
        direction: "along",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "leftGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "valve2Casing",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: add(valveSpacing, valveDiameter),
        length: valveHeight,
      },
      {
        id: "rightGrip",
        kind: "surface",
        direction: "normal",
        at: {
          part: "valve2Piston",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: valveDiameter,
        depth: add(mul(2, valveSpacing), valveDiameter),
      },
    ],
    physics: { mass, material: "steel" },
  };
}
