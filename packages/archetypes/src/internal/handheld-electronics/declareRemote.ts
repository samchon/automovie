import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { declareDeviceGrips } from "./declareDeviceGrips";
import { deviceOutline } from "./deviceOutline";

/**
 * A case with a front plate whose round keys press into it: one large button and
 * a block of smaller keys under it, all flush with the front.
 */
export function declareRemote(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypeRemote.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeRemote.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRemote.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const { button, keys } = build;
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const travel = scaled(build.travel, thickness);
  const plate = scaled(build.face, thickness);
  // Room for the stroke is left between a cap and the case behind it.
  const cap = difference(plate, scaled(build.room, travel));
  const round = [
    { id: "button" as const, x: 0, y: button.y, row: 0, diameter: button.diameter, color: colors.button },
    ...Array.from({ length: keys.columns * keys.rows }, (_, index) => ({
      id: `key${index}` as const,
      x: ((index % keys.columns) - (keys.columns - 1) / 2) * keys.across,
      y: keys.y,
      row: Math.floor(index / keys.columns),
      diameter: keys.diameter,
      color: colors.key,
    })),
  ];
  const rise = ({ y, row }: { y: number; row: number }) =>
    difference(scaled(y, height), scaled(row * keys.down, width));
  return {
    ...header,
    name: "remote control",
    parts: [
      extrudedPart(
        "body",
        deviceOutline(build.corner),
        scaled(1 - build.face, thickness),
        colors.case,
      ),
      extrudedPart(
        "facePlate",
        deviceOutline(build.corner),
        plate,
        colors.face,
        round.map((key) =>
          circleOutline(scaled(key.diameter / 2, width), {
            x: scaled(key.x, width),
            y: difference(rise(key), middle),
          }),
        ),
      ),
      ...round.map(({ id, diameter, color }) =>
        roundPart<Dimension>(
          `${id}Cap`,
          scaled((build.cap * diameter) / 2, width),
          cap,
          color,
        ),
      ),
    ],
    connections: [
      placeAt("body", { y: middle, z: scaled(-0.5, plate) }),
      placeAt("facePlate", { y: middle, z: difference(face, scaled(0.5, plate)) }),
      ...round.map((key) =>
        placeAt<Dimension>(
          `${key.id}Cap`,
          { x: scaled(key.x, width), y: rise(key), z: face },
          { y: "max" },
          { x: 90 },
        ),
      ),
    ],
    joints: round.map(({ id }) => ({
      id,
      kind: "button" as const,
      at: {
        part: `${id}Cap`,
        align: { y: "max" as const },
        axes: "model" as const,
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel,
      carries: [`${id}Cap`],
      rides: null,
    })),
    sites: touching(declareDeviceGrips(build.hold)),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeDevice.Dimension;
