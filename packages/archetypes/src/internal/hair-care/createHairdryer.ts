import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;

const SHELL: string = "#2f3742";

/** A pistol-grip dryer standing on its handle, its nozzle toward `+Z`. */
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
  const back = scaled(0.3, bodyLength);
  const halfWidth = scaled(0.5, handleWidth);
  const halfDepth = scaled(0.5, handleDepth);
  const front = sum<Dimension>(back, halfDepth);
  const switchHeight = scaled(0.75, handleLength);
  const inset = scaled(0.7, halfWidth);
  const rear = difference<Dimension>(back, halfDepth);
  const rearShoulder = difference<Dimension>(back, scaled(0.6, halfDepth));
  const frontShoulder = sum<Dimension>(back, scaled(0.6, halfDepth));
  const section = (y: IAutoMovieModelDeclaration.IBind<number, Dimension>) => [
    { x: scaled(-1, inset), y, z: rear },
    { x: inset, y, z: rear },
    { x: halfWidth, y, z: rearShoulder },
    { x: halfWidth, y, z: frontShoulder },
    { x: inset, y, z: front },
    { x: scaled(-1, inset), y, z: front },
    { x: scaled(-1, halfWidth), y, z: frontShoulder },
    { x: scaled(-1, halfWidth), y, z: rearShoulder },
  ];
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
          terms: { bodyLength: 0.3, handleDepth: -0.5 },
          minimum: 0,
          reason: "The handle stands under the housing.",
        },
      ],
    },
    parts: [
      {
        id: "housing",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.8, bodyRadius) },
            { y: scaled(0.15, bodyLength), outer: bodyRadius },
            { y: scaled(0.8, bodyLength), outer: bodyRadius },
            { y: bodyLength, outer: nozzleRadius },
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
        color: "#15181d",
        surface: "plastic",
      },
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: [
            section(0),
            section(sum<Dimension>(handleLength, scaled(0.5, bodyRadius))),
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
          depth: scaled(0.2, handleDepth),
        },
        color: "#d8d8da",
        surface: "plastic",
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
        parent: { part: null, offset: { y: switchHeight, z: front } },
        child: { part: "powerSwitch", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "powerSwitch",
        kind: "slider",
        at: {
          part: null,
          offset: { y: switchHeight, z: front },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("switchTravel"),
        carries: ["powerSwitch"],
      },
    ],
    sites: [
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
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
