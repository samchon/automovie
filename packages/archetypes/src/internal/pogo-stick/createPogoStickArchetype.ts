import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { boxPart } from "../device-parts/boxPart";
import { difference } from "../authored-measures/difference";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { scaled } from "../authored-measures/scaled";
import { POGO_STICK_UNITS } from "./POGO_STICK_UNITS";

type Dimension = AutoMovieArchetypePogoStick.Dimension;

/** Authored bore of the barrel, in radii of the shaft. */
const BORE: number = 1.1;

/** Authored share of a crossbar's half that a hand takes. */
const GRIP: number = 0.55;

/** A barrel with footrests and a crossbar, and a sprung shaft inside it. */
export function createPogoStickArchetype(
  params: AutoMovieArchetypePogoStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePogoStick.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const leg = { dimension: "leg" } as const;
  const compression = { dimension: "compression" } as const;
  const stemLength = { dimension: "stemLength" } as const;
  const barrelDiameter = { dimension: "barrelDiameter" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const handleWidth = { dimension: "handleWidth" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const pedalLength = { dimension: "pedalLength" } as const;
  const pedalDepth = { dimension: "pedalDepth" } as const;
  const pedalThickness = { dimension: "pedalThickness" } as const;
  const radius = scaled<Dimension>(0.5, barrelDiameter);
  const reach = difference<Dimension>(leg, footHeight);
  const barrel = difference<Dimension>(reach, compression);
  const bottom = scaled<Dimension>(-1, barrel);
  const ground = scaled<Dimension>(-1, leg);
  const shaftBottom = scaled<Dimension>(-1, reach);
  const shaftTop = scaled<Dimension>(-1, compression);
  const half = scaled<Dimension>(0.5, handleWidth);
  return {
    type: "model",
    location,
    id: id ?? "pogoStick",
    name: "pogo stick",
    draw: {
      family: "pogoStick",
      units: POGO_STICK_UNITS,
      seed,
      fixed,
      limits: authoredLimits(POGO_STICK_UNITS, {
        leg: "The spring attachment stands above the ground.",
        compression: "The spring gives.",
        stemLength: "The crossbar stands above the spring.",
        barrelDiameter: "The barrel holds the shaft.",
        shaftDiameter: "The shaft carries the rider.",
        footHeight: "The foot is a block of rubber.",
        footDiameter: "The foot meets the ground.",
        handleWidth: "Two hands hold the crossbar.",
        handleDiameter: "A hand closes round the crossbar.",
        pedalLength: "A shoe stands on a footrest.",
        pedalDepth: "A shoe stands on a footrest.",
        pedalThickness: "A footrest is a plate.",
        mass: "The stick weighs something.",
      }),
      constraints: [
        {
          terms: { leg: 1, footHeight: -1, compression: -2 },
          minimum: 0,
          reason: "The shaft stays inside the barrel over its whole slide.",
        },
        {
          terms: { barrelDiameter: 0.5, shaftDiameter: -0.55 },
          minimum: 0,
          reason: "The shaft slides inside the barrel.",
        },
        {
          terms: { footDiameter: 1, shaftDiameter: -1 },
          minimum: 0,
          reason: "The foot covers the shaft.",
        },
      ],
    },
    parts: [
      roundPart<Dimension>(
        "barrel",
        radius,
        barrel,
        "#c2382e",
        scaled(0.5 * BORE, shaftDiameter),
      ),
      rodPart<Dimension>("stem", radius, {}, { y: stemLength }, "#c2382e", false),
      rodPart<Dimension>(
        "handle",
        scaled(0.5, handleDiameter),
        { x: scaled(-1, half), y: stemLength },
        { x: half, y: stemLength },
        "#24262a",
        false,
      ),
      ...(["left", "right"] as const).map((side) =>
        boxPart<Dimension>(
          `${side}Pedal`,
          pedalLength,
          pedalThickness,
          pedalDepth,
          "#24262a",
        ),
      ),
      rodPart<Dimension>(
        "shaft",
        scaled(0.5, shaftDiameter),
        { y: shaftBottom },
        { y: shaftTop },
        "#b9bcc2",
        false,
      ),
      {
        ...roundPart<Dimension>(
          "foot",
          scaled(0.5, { dimension: "footDiameter" }),
          footHeight,
          "#1b1b1d",
        ),
        surface: "rubber",
      },
    ],
    connections: [
      placeAt<Dimension>("barrel", { y: bottom }),
      placeAt<Dimension>("foot", { y: ground }),
      placeAt<Dimension>(
        "leftPedal",
        { x: radius, y: bottom },
        { x: "min", y: "min" },
      ),
      placeAt<Dimension>(
        "rightPedal",
        { x: scaled(-1, radius), y: bottom },
        { x: "max", y: "min" },
      ),
    ],
    joints: [
      {
        id: "tip",
        kind: "slider",
        at: {
          part: "foot",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: compression,
        carries: ["shaft", "foot"],
        rides: null,
      },
    ],
    sites: [
      ...(
        [
          ["leftGrip", 1],
          ["rightGrip", -1],
        ] as const
      ).map(
        ([site, side]) =>
          ({
            id: site,
            kind: "handle",
            symmetry: "round",
            at: {
              part: "handle",
              axes: "model",
              offset: { x: scaled<Dimension>(side * (1 - 0.5 * GRIP), half) },
              facing: {
                out: { x: 0, y: 0, z: -1 },
                along: { x: 1, y: 0, z: 0 },
              },
            },
            grip: "power",
            aperture: handleDiameter,
            length: scaled<Dimension>(GRIP, half),
          }) as const,
      ),
      ...(["left", "right"] as const).map(
        (side) =>
          ({
            id: `${side}Pedal`,
            kind: "surface",
            direction: "normal",
            at: { part: `${side}Pedal`, align: { y: "max" } },
            width: pedalLength,
            depth: pedalDepth,
          }) as const,
      ),
    ],
    entity: {
      effectors: [
        {
          id: "foot",
          kind: "tool",
          at: {
            part: "foot",
            align: { y: "min" },
            axes: "model",
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          chain: [],
        },
      ],
    },
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
