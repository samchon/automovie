import type { IAutoMovieColor, IAutoMovieModelRig } from "@automovie/interface";

import type { IVehicleBeam } from "../../vehicle-structures/IVehicleBeam";
import type { IVehicleLenses } from "../../vehicle-structures/IVehicleLenses";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartLight } from "../mechanism/IPartLight";
import type { IPartOutput } from "../mechanism/IPartOutput";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";

const WARM: IVehicleLenses.Rgb = { r: 1, g: 0.95, b: 0.85 };

const CHANNELS = [
  "headlamps",
  "tailLamps",
  "brakeLamps",
  "indicatorLeft",
  "indicatorRight",
] as const;

/**
 * Lens finishes, lamp channels, headlamp spot lights and look/light outputs for a road vehicle.
 *
 * Each channel rests at 0 (off) and runs to 1 (on). Tail and brake lamps share their lens, with
 * the brake lifting its emission brighter.
 */
export function vehicleLamps(
  spec: Readonly<{ beam: IVehicleBeam; lenses: IVehicleLenses }>,
  refs: Readonly<{
    readonly heads: readonly Readonly<{
      readonly name: string;
      readonly solid: string;
      readonly at: PartPoint;
      readonly on?: string;
    }>[];
    readonly tails: readonly Readonly<{ readonly solid: string; readonly on?: string }>[];
    readonly leftIndicators: readonly Readonly<{ readonly solid: string; readonly on?: string }>[];
    readonly rightIndicators: readonly Readonly<{ readonly solid: string; readonly on?: string }>[];
  }>,
): {
  readonly finish: Readonly<
    Record<
      "head" | "tail" | "indicator",
      Pick<IPartSolid, "color" | "roughness" | "emissive" | "weight">
    >
  >;
  readonly channels: NonNullable<IAutoMovieModelRig["channels"]>;
  readonly lights: Readonly<Record<string, IPartLight>>;
  readonly outputs: readonly IPartOutput[];
} {
  const { beam, lenses } = spec;
  const glow: IVehicleLenses.Rgb = beam.color ?? WARM;
  const glowColor: IAutoMovieColor = { ...glow, a: null, hex: null };
  const finishOf = (
    unlit: IVehicleLenses.Rgb,
    lit: IVehicleLenses.Rgb,
  ): Pick<IPartSolid, "color" | "roughness" | "emissive" | "weight"> => ({
    ...BY_VOLUME,
    color: rgbHex(unlit),
    roughness: lenses.roughness,
    emissive: { ...lit, a: null, hex: null },
  });

  const lights: Record<string, IPartLight> = {};
  const outputs: IPartOutput[] = [];
  for (const head of refs.heads) {
    lights[head.name] = {
      ...(head.on === undefined ? {} : { on: head.on }),
      at: head.at,
      turn: facing("+z", "+x"),
      light: {
        type: "spot",
        color: glowColor,
        intensity: beam.intensity,
        range: beam.range,
        coneAngle: beam.cone,
        innerConeAngle: beam.full,
      },
    };
    outputs.push(
      {
        type: "look",
        channel: "headlamps",
        ...(head.on === undefined ? {} : { on: head.on }),
        solid: head.solid,
        property: "emission",
        factor: 1,
        rest: 0,
      },
      {
        type: "light",
        channel: "headlamps",
        light: head.name,
        property: "emission",
        factor: 1,
        rest: 0,
      },
    );
  }
  for (const tail of refs.tails) {
    outputs.push(
      {
        type: "look",
        channel: "tailLamps",
        ...(tail.on === undefined ? {} : { on: tail.on }),
        solid: tail.solid,
        property: "emission",
        factor: lenses.share.tail,
        rest: 0,
      },
      {
        type: "look",
        channel: "brakeLamps",
        ...(tail.on === undefined ? {} : { on: tail.on }),
        solid: tail.solid,
        property: "emission",
        factor: lenses.share.brake,
        rest: 0,
      },
    );
  }
  for (const ind of refs.leftIndicators) {
    outputs.push({
      type: "look",
      channel: "indicatorLeft",
      ...(ind.on === undefined ? {} : { on: ind.on }),
      solid: ind.solid,
      property: "emission",
      factor: 1,
      rest: 0,
    });
  }
  for (const ind of refs.rightIndicators) {
    outputs.push({
      type: "look",
      channel: "indicatorRight",
      ...(ind.on === undefined ? {} : { on: ind.on }),
      solid: ind.solid,
      property: "emission",
      factor: 1,
      rest: 0,
    });
  }

  return {
    finish: {
      head: finishOf(lenses.head, glow),
      tail: finishOf(lenses.tail.unlit, lenses.tail.lit),
      indicator: finishOf(lenses.indicator.unlit, lenses.indicator.lit),
    },
    channels: CHANNELS.map((id) => ({
      id,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    })),
    lights,
    outputs,
  };
}

function rgbHex({ r, g, b }: IVehicleLenses.Rgb): string {
  const byte = (v: number): string =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}
