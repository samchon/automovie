import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { DRUM_UNITS } from "./DRUM_UNITS";

type Dimension = AutoMovieArchetypeDrumKit.Dimension;

/** How far a pedal's toe end goes down, degrees; authored, not measured. */
const PEDAL_TRAVEL = 12;

/**
 * A seated kit for a right-handed drummer who faces `+Z`: the hi-hat and crash
 * on the drummer's left (`+X`), the ride and floor tom on the right.
 */
export function createDrumKitArchetype(
  params: AutoMovieArchetypeDrumKit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDrumKit.Affordance, Dimension> {
  const throneHeight = { dimension: "throneHeight" } as const;
  const throneDiameter = { dimension: "throneDiameter" } as const;
  const bassDiameter = { dimension: "bassDiameter" } as const;
  const bassDepth = { dimension: "bassDepth" } as const;
  const snareDiameter = { dimension: "snareDiameter" } as const;
  const snareHeight = { dimension: "snareHeight" } as const;
  const tomDiameter = { dimension: "tomDiameter" } as const;
  const floorTomDiameter = { dimension: "floorTomDiameter" } as const;
  const hiHatDiameter = { dimension: "hiHatDiameter" } as const;
  const hiHatHeight = { dimension: "hiHatHeight" } as const;
  const cymbalDiameter = { dimension: "cymbalDiameter" } as const;
  const cymbalHeight = { dimension: "cymbalHeight" } as const;
  const pedalLength = { dimension: "pedalLength" } as const;
  const pedalHeight = { dimension: "pedalHeight" } as const;
  const spacing = { dimension: "spacing" } as const;
  const mass = { dimension: "mass" } as const;
  const bassRadius = mul(0.5, bassDiameter);
  const snareDepth = mul(0.4, snareDiameter);
  const tomDepth = mul(0.75, tomDiameter);
  const floorDepth = mul(0.9, floorTomDiameter);
  const tomBottom = add(bassDiameter, mul(0.1, tomDiameter));
  const cymbalThickness = mul(0.01, cymbalDiameter);
  const crashHeight = add(cymbalHeight, mul(0.25, spacing));
  const standRadius = mul(0.02, spacing);
  const frontRow = mul(-0.45, spacing);
  const drums = [
    { id: "snare", diameter: snareDiameter, depth: snareDepth, x: mul(0.45, spacing), bottom: sub(snareHeight, snareDepth), z: frontRow },
    { id: "tomHigh", diameter: tomDiameter, depth: tomDepth, x: mul(0.25, spacing), bottom: tomBottom, z: mul(0.5, bassDepth) },
    { id: "tomFloor", diameter: floorTomDiameter, depth: floorDepth, x: mul(-0.75, spacing), bottom: sub(snareHeight, floorDepth), z: frontRow },
  ] as const;
  const cymbals = [
    { id: "hiHat", diameter: hiHatDiameter, x: spacing, y: hiHatHeight, z: frontRow },
    { id: "rideCymbal", diameter: cymbalDiameter, x: mul(-1, spacing), y: cymbalHeight, z: mul(0.2, spacing) },
    { id: "crashCymbal", diameter: cymbalDiameter, x: mul(0.8, spacing), y: crashHeight, z: bassDepth },
  ] as const;
  const pedals = [
    { id: "kickPedal", x: mul(0, spacing), z: sub(0, pedalLength) },
    { id: "hiHatPedal", x: spacing, z: sub(frontRow, pedalLength) },
  ] as const;
  const stands = [
    ...cymbals.map(({ id, x, y, z }) => ({ id: `${id}Stand`, x, top: y, z })),
    ...drums.map(({ id, x, bottom, z }) => ({ id: `${id}Stand`, x, top: bottom, z })),
    { id: "throneStand", x: mul(0, spacing), top: throneHeight, z: mul(-1, spacing) },
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "drumKit",
    name: "drum kit",
    draw: authoredDraw<Dimension>("drumKit", DRUM_UNITS, params, seed, [
      { terms: { snareHeight: 1, snareDiameter: -0.4 }, minimum: 0, reason: "The snare drum stands above the floor." },
      { terms: { snareHeight: 1, floorTomDiameter: -0.9 }, minimum: 0, reason: "The floor tom stands above the floor." },
    ]),
    stands: true,
    parts: [
      roundPart("throneSeat", mul(0.5, throneDiameter), mul(0.2, throneDiameter), "#1c1c1f"),
      roundPart("bassDrum", bassRadius, bassDepth, "#8b1a1a"),
      ...drums.map(({ id, diameter, depth }) =>
        roundPart<Dimension>(id, mul(0.5, diameter), depth, "#8b1a1a"),
      ),
      ...cymbals.map(({ id, diameter }) =>
        roundPart<Dimension>(id, mul(0.5, diameter), cymbalThickness, "#c8a24a"),
      ),
      ...pedals.map(({ id }) =>
        boxPart<Dimension>(`${id}Plate`, mul(0.4, pedalLength), mul(0.05, pedalLength), pedalLength, "#55595f"),
      ),
      ...stands.map(({ id, x, top, z }) => ({
        id,
        shape: {
          type: "strut" as const,
          radius: standRadius,
          from: { part: null, offset: { x, y: 0, z } },
          to: { part: null, offset: { x, y: top, z } },
        },
        color: "#b9bcc2",
      })),
    ],
    connections: [
      placeAt("throneSeat", { y: throneHeight, z: mul(-1, spacing) }, { y: "min" }),
      placeAt("bassDrum", { y: bassRadius }, undefined, { x: 90 }),
      ...drums.map(({ id, x, bottom, z }) =>
        placeAt<Dimension>(id, { x, y: bottom, z }, { y: "min" }),
      ),
      ...cymbals.map(({ id, x, y, z }) => placeAt<Dimension>(id, { x, y, z }, { y: "min" })),
      ...pedals.map(({ id, x, z }) =>
        placeAt<Dimension>(`${id}Plate`, { x, y: pedalHeight, z }, { z: "min" }),
      ),
    ],
    joints: pedals.map(({ id }) => ({
      id,
      kind: "hinge" as const,
      at: {
        part: `${id}Plate`,
        align: { z: "min" as const },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: PEDAL_TRAVEL,
      carries: [`${id}Plate`],
      rides: null,
    })),
    sites: [
      {
        id: "seat",
        kind: "surface",
        at: {
          part: "throneSeat",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: throneDiameter,
        depth: throneDiameter,
      },
      {
        id: "bassDrum",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bassDrum",
          axes: "model",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bassDiameter,
        depth: bassDiameter,
      },
      ...[...drums, ...cymbals].map(({ id, diameter }) => ({
        id,
        kind: "surface" as const,
        direction: "normal" as const,
        at: {
          part: id,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: diameter,
      })),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
