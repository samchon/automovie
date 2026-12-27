import type {
  IAutoMovieMaterial,
  IAutoMovieModelLight,
  IAutoMovieModelOutput,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import type { IVehicleBeam } from "./IVehicleBeam";
import type { IVehicleLenses } from "./IVehicleLenses";
import { VEHICLE_LENSES } from "./VEHICLE_LENSES";

/**
 * What lights a road vehicle's lamps: the materials of its lenses, the beams of its head
 * lamps, and the channels `headlamps`, `tailLamps`, `brakeLamps`, `indicatorLeft` and
 * `indicatorRight`, each 0 while its lamps are off and 1 while they are on.
 *
 * A tail lamp and its brake lamp share a lens, which the brake lights up brighter.
 *
 * @param heads The part of each head lamp's lens, from whose front face its beam goes ahead.
 * @param lamps The beam of each head lamp, and the looks and the light of the lenses.
 */
export function declareVehicleLamps(
  heads: readonly string[],
  { beam, lenses }: Readonly<{ beam: IVehicleBeam; lenses: IVehicleLenses }>,
): {
  readonly materials: readonly IAutoMovieMaterial[];
  readonly channels: readonly IAutoMovieRigChannel[];
  readonly lights: readonly IAutoMovieModelLight[];
  readonly outputs: readonly IAutoMovieModelOutput[];
} {
  const lit = (
    channel: string,
    material: string,
    factor: number = 1,
  ): IAutoMovieModelOutput => ({
    channel,
    factor,
    rest: 0,
    to: { type: "material", material, property: "emission" },
  });
  const glow: IVehicleLenses.Rgb = beam.color ?? WARM;
  /** A smooth coloured lens, by its look in daylight and the light that it gives. */
  const lens = (
    id: string,
    unlit: IVehicleLenses.Rgb,
    lighted: IVehicleLenses.Rgb,
  ): IAutoMovieMaterial => ({
    id,
    name: id,
    baseColor: { ...unlit, a: 1, hex: null },
    metallic: 0,
    roughness: lenses.roughness,
    emissive: { ...lighted, a: null, hex: null },
    opacity: 1,
    baseColorTexture: null,
  });
  return {
    materials: [
      lens(VEHICLE_LENSES.head, lenses.head, glow),
      lens(VEHICLE_LENSES.tail, lenses.tail.unlit, lenses.tail.lit),
      lens(VEHICLE_LENSES.left, lenses.indicator.unlit, lenses.indicator.lit),
      lens(VEHICLE_LENSES.right, lenses.indicator.unlit, lenses.indicator.lit),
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
      color: { ...glow, a: null, hex: null },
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
      lit("tailLamps", VEHICLE_LENSES.tail, lenses.share.tail),
      lit("brakeLamps", VEHICLE_LENSES.tail, lenses.share.brake),
      lit("indicatorLeft", VEHICLE_LENSES.left),
      lit("indicatorRight", VEHICLE_LENSES.right),
    ],
  };
}

/** Light of a head lamp whose author states none: estimated. */
const WARM = { r: 1, g: 0.95, b: 0.85 } as const;

const CHANNELS = [
  "headlamps",
  "tailLamps",
  "brakeLamps",
  "indicatorLeft",
  "indicatorRight",
] as const;
