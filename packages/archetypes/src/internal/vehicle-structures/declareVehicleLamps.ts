import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModelLight,
  IAutoMovieModelOutput,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import type { IVehicleBeam } from "./IVehicleBeam";
import { VEHICLE_LENSES } from "./VEHICLE_LENSES";

/**
 * What lights a road vehicle's lamps: the materials of its lenses, the beams of its head
 * lamps, and the channels `headlamps`, `tailLamps`, `brakeLamps`, `indicatorLeft` and
 * `indicatorRight`, each 0 while its lamps are off and 1 while they are on.
 *
 * A tail lamp and its brake lamp share a lens, which the brake lights up brighter.
 *
 * @param heads The part of each head lamp's lens, from whose front face its beam goes ahead.
 * @param beam The beam of each head lamp.
 */
export function declareVehicleLamps(heads: readonly string[], beam: IVehicleBeam): {
  readonly materials: readonly IAutoMovieMaterial[];
  readonly channels: readonly IAutoMovieRigChannel[];
  readonly lights: readonly IAutoMovieModelLight[];
  readonly outputs: readonly IAutoMovieModelOutput[];
} {
  const lit = (channel: string, material: string, factor: number = 1): IAutoMovieModelOutput => ({
    channel,
    factor,
    rest: 0,
    to: { type: "material", material, property: "emission" },
  });
  const { r, g, b } = beam.color ?? WARM;
  const glow: Rgb = [r, g, b];
  return {
    materials: [
      lens(VEHICLE_LENSES.head, [0.8, 0.8, 0.8], glow),
      lens(VEHICLE_LENSES.tail, [0.35, 0.01, 0.01], [1, 0.02, 0.01]),
      lens(VEHICLE_LENSES.left, [0.6, 0.2, 0.02], [1, 0.35, 0.02]),
      lens(VEHICLE_LENSES.right, [0.6, 0.2, 0.02], [1, 0.35, 0.02]),
    ],
    channels: CHANNELS.map((id) => ({
      id,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    })),
    lights: heads.map((part) => ({
      id: part,
      type: "spot",
      color: linear(glow, null),
      intensity: beam.intensity,
      range: beam.range,
      coneAngle: beam.cone,
      innerConeAngle: beam.full,
      at: {
        part,
        align: { z: "max" },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
    })),
    outputs: [
      lit("headlamps", VEHICLE_LENSES.head),
      ...heads.map((light): IAutoMovieModelOutput => ({
        channel: "headlamps",
        factor: 1,
        rest: 0,
        to: { type: "light", light, property: "emission" },
      })),
      lit("tailLamps", VEHICLE_LENSES.tail, 0.2),
      lit("brakeLamps", VEHICLE_LENSES.tail, 0.8),
      lit("indicatorLeft", VEHICLE_LENSES.left),
      lit("indicatorRight", VEHICLE_LENSES.right),
    ],
  };
}

/** Light of a head lamp whose author states none: estimated. */
const WARM = { r: 1, g: 0.95, b: 0.85 } as const;

const CHANNELS = ["headlamps", "tailLamps", "brakeLamps", "indicatorLeft", "indicatorRight"] as const;

type Rgb = readonly [r: number, g: number, b: number];

/** A smooth coloured lens, by its look in daylight and the light that it gives. */
function lens(id: string, look: Rgb, glow: Rgb): IAutoMovieMaterial {
  return {
    id,
    name: id,
    baseColor: linear(look, 1),
    metallic: 0,
    roughness: 0.15,
    emissive: linear(glow, null),
    opacity: 1,
    baseColorTexture: null,
  };
}

function linear([r, g, b]: Rgb, a: number | null): IAutoMovieColor {
  return { r, g, b, a, hex: null };
}
