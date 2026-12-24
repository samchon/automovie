import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;

const SHELL: string = "#2f3742";
const DARK: string = "#15181d";

/**
 * A pistol-grip dryer standing on its handle, its nozzle toward `+Z`: an open
 * housing round the motor, with a grille over the intake at the back.
 */
export function createHairdryer(
  params: AutoMovieArchetypeHairCare.IDryerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const bodyRadius = scaled(0.5, quantity<Dimension>("bodyDiameter"));
  const bodyLength = quantity<Dimension>("bodyLength");
  const nozzleRadius = scaled(0.5, quantity<Dimension>("nozzleDiameter"));
  const nozzleLength = quantity<Dimension>("nozzleLength");
  const handleLength = quantity<Dimension>("handleLength");
  const handleWidth = quantity<Dimension>("handleWidth");
  const handleDepth = quantity<Dimension>("handleDepth");
  const axis = sum<Dimension>(handleLength, bodyRadius);
  const back = quantity<Dimension>("handleSetback");
  const front = sum<Dimension>(back, scaled(0.5, handleDepth));
  const switchHeight = scaled(0.75, handleLength);
  const grille = scaled(0.03, bodyLength);
  const section = (y: IAutoMovieModelDeclaration.IBind<number, Dimension>) =>
    chamferedSection<Dimension>(
      "xz",
      y,
      scaled(0.5, handleWidth),
      scaled(0.5, handleDepth),
      scaled(0.15, handleWidth),
      { x: 0, other: back },
    );
  return {
    type: "model",
    location,
    id: id ?? "hairCare",
    name: "hairdryer",
    draw: {
      family: "hairCare",
      units: HAIR_CARE_UNITS,
      seed,
      fixed,
      laws: openLaws<Dimension>(params, {
        handleSetback: scaled(0.3, bodyLength),
        motorMass: scaled(0.35, quantity<Dimension>("mass")),
      }),
      limits: statedLimits<Dimension>(params, HAIR_CARE_UNITS, {
        handleSetback: "The handle stands before the intake.",
        motorMass: "The motor has a positive mass.",
      }),
      choices: {
        kind: {
          value: "hairdryer",
          options: {
            hairbrush: {},
            hairdryer: {
              limits: authoredLimits(HAIR_CARE_UNITS, {
                bodyDiameter: "The motor housing is a positive diameter.",
                bodyLength: "The housing has a positive length.",
                nozzleDiameter: "The nozzle is a positive diameter.",
                nozzleLength: "The nozzle has a positive length.",
                handleLength: "The handle reaches down to the floor.",
                handleWidth: "The handle has a positive width.",
                handleDepth: "The handle has a positive depth.",
                switchTravel: "The switch slides a positive distance.",
                mass: "The dryer has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: { bodyDiameter: 1, nozzleDiameter: -1 },
          minimum: 0,
          reason: "The nozzle narrows from the housing.",
        },
        {
          terms: { handleSetback: 1, bodyLength: -0.15, handleDepth: -0.5 },
          minimum: 0,
          reason: "The handle stands under the full round of the housing.",
        },
        {
          terms: { bodyLength: 0.8, handleSetback: -1, handleDepth: -0.5 },
          minimum: 0,
          reason: "The handle stands behind the housing's narrowing.",
        },
        {
          terms: { mass: 1, motorMass: -1 },
          minimum: 0,
          reason: "The motor is a part of the dryer's mass.",
        },
      ],
    },
    relations: [{ type: "apart", things: ["powerSwitch"], from: ["housing"] }],
    parts: [
      {
        id: "housing",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            {
              y: 0,
              outer: scaled(0.8, bodyRadius),
              inner: scaled(0.7, bodyRadius),
            },
            {
              y: scaled(0.15, bodyLength),
              outer: bodyRadius,
              inner: scaled(0.9, bodyRadius),
            },
            {
              y: scaled(0.8, bodyLength),
              outer: bodyRadius,
              inner: scaled(0.9, bodyRadius),
            },
            {
              y: bodyLength,
              outer: nozzleRadius,
              inner: scaled(0.85, nozzleRadius),
            },
          ],
        },
        color: SHELL,
        surface: "plastic",
      },
      {
        id: "nozzle",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: nozzleRadius, inner: scaled(0.85, nozzleRadius) },
            {
              y: nozzleLength,
              outer: scaled(0.85, nozzleRadius),
              inner: scaled(0.7, nozzleRadius),
            },
          ],
        },
        color: DARK,
        surface: "plastic",
      },
      {
        id: "motor",
        shape: {
          type: "strut",
          radius: scaled(0.45, bodyRadius),
          from: { part: "housing", align: { y: "min" }, offset: { y: grille } },
          to: {
            part: "housing",
            align: { y: "min" },
            offset: { y: scaled(0.6, bodyLength) },
          },
        },

        color: DARK,
        surface: "steel",
      },
      {
        id: "grilleRing",
        shape: {
          type: "torus",
          radius: scaled(0.6, bodyRadius),
          tube: scaled(0.02, bodyRadius),
          sides: 6,
          segments: 32,
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "grilleSpoke",
        shape: {
          type: "strut",
          radius: scaled(0.03, bodyRadius),
          from: { part: null },
          to: { part: null, offset: { x: scaled(0.75, bodyRadius) } },
        },
        color: DARK,
        surface: "steel",
      },
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: [
            section(0),
            section(sum<Dimension>(handleLength, scaled(0.1, bodyRadius))),
          ],
        },
        color: SHELL,
        surface: "plastic",
      },
      {
        id: "powerSwitch",
        shape: {
          type: "box",
          width: scaled(0.5, handleWidth),
          height: scaled(0.15, handleLength),
          depth: scaled(0.12, handleDepth),
        },
        color: "#d8d8da",
        surface: "plastic",
      },
    ],
    repeats: [
      {
        parts: ["grilleSpoke"],
        at: { part: "housing", align: { y: "min" }, offset: { y: grille } },
        course: { type: "circle" },
        count: 12,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: axis }, turn: { x: 90 } },
        child: { part: "housing", align: { y: "min" } },
      },
      {
        parent: { part: "housing", align: { y: "max" } },
        child: { part: "nozzle", align: { y: "min" } },
      },
      {
        parent: { part: "housing", align: { y: "min" }, offset: { y: grille } },
        child: { part: "grilleRing" },
      },
      {
        parent: { part: null, offset: { y: switchHeight, z: front } },
        child: { part: "powerSwitch", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "powerSwitch",
        kind: "slider",
        at: {
          part: "powerSwitch",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("switchTravel"),
        grip: "precision",
        carries: ["powerSwitch"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "powerSwitchPad",
        kind: "surface",
        at: {
          part: "powerSwitch",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: scaled(0.15, handleLength),
        depth: scaled(0.5, handleWidth),
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, handleLength), z: back },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleDepth,
        length: handleLength,
      },
      {
        id: "nozzle",
        kind: "surface",
        direction: "along",
        at: { part: "nozzle", align: { y: "max" } },
        width: scaled(1.4, nozzleRadius),
        depth: scaled(1.4, nozzleRadius),
      },
      {
        id: "cordTail",
        kind: "socket",
        direction: "along",
        at: {
          part: null,
          offset: { z: back },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [{ parts: ["motor"], mass: quantity<Dimension>("motorMass") }],
      material: "plastic",
      rests: "plastic",
    },
  };
}
