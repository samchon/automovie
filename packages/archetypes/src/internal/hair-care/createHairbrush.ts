import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";
import { declarePaddleHead } from "./declarePaddleHead";
import { declareRoundHead } from "./declareRoundHead";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;

/**
 * A hairbrush lying along `+Z` from the butt of its handle: a paddle on its
 * flat back with its bristles up, or a round brush on its butt and bristles.
 */
export function createHairbrush(
  params: AutoMovieArchetypeHairCare.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, head, location, id, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleThickness = quantity<Dimension>("handleThickness");
  const form = head === "paddle" ? declarePaddleHead() : declareRoundHead();
  const reasons: Partial<Record<Dimension, string>> = {
    handleLength: "The handle has a positive length.",
    handleWidth: "The handle has a positive width.",
    handleThickness: "The handle has a positive thickness.",
    headLength: "The head has a positive length.",
    headWidth: "The head has a positive width.",
    bristleLength: "The bristles have a positive length.",
    mass: "The brush has a positive mass.",
  };
  if (head === "paddle")
    reasons.headThickness = "The paddle head has a positive thickness.";
  return {
    type: "model",
    location,
    id: id ?? "hairCare",
    name: `${head} hairbrush`,
    draw: {
      family: "hairCare",
      units: HAIR_CARE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "hairbrush",
          options: {
            hairbrush: { limits: authoredLimits(HAIR_CARE_UNITS, reasons) },
            hairdryer: {},
          },
        },
      },
      constraints: [
        {
          terms: { headWidth: 1, handleWidth: -1 },
          minimum: 0,
          reason: "The handle runs into a wider head.",
        },
      ],
    },
    stands: true,
    parts: [
      {
        id: "handle",
        shape: {
          type: "oval",
          across: scaled(0.5, quantity<Dimension>("handleWidth")),
          along: scaled(0.5, handleThickness),
          sides: 16,
          latitudes: 3,
          from: form.butt,
          to: form.neck,
          start: scaled(0.5, handleThickness),
        },
        color: "#5a2a3a",
        surface: "plastic",
      },
      ...form.parts,
    ],
    repeats: form.repeats,
    connections: form.connections,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        // The bar's own axes: +Y runs along it and -Z is its upper side.
        at: {
          part: "handle",
          align: { y: "min" },
          offset: { y: scaled(0.5, handleLength) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleThickness,
        length: handleLength,
      },
      form.face,
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
