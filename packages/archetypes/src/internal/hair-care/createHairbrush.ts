import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { touching } from "../contact-surfaces/touching";
import { HAIRBRUSH_PADDLE_BUILD } from "./HAIRBRUSH_PADDLE_BUILD";
import { HAIRBRUSH_PIN } from "./HAIRBRUSH_PIN";
import { HAIRBRUSH_ROUND_BUILD } from "./HAIRBRUSH_ROUND_BUILD";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";
import { declarePaddleHead } from "./declarePaddleHead";
import { declareRoundHead } from "./declareRoundHead";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;
/** Bristles of each column of a paddle whose author counts none, an oval field. */
const FIELD: readonly number[] = [5, 7, 9, 9, 9, 7, 5];
/** Rings of a round brush whose author counts none, and the bristles of each. */
const RINGS: number = 8;
const ROUND: number = 12;

/**
 * A hairbrush lying along `+Z` from the butt of its handle: a paddle on its
 * flat back with its bristles up, or a round brush on its butt and bristles.
 */
export function createHairbrush(
  params: AutoMovieArchetypeHairCare.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, head, location, id, build: _build, ...sizes } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleThickness = quantity<Dimension>("handleThickness");
  const paddle = params.head === "paddle" ? params : null;
  const field = paddle?.bristleField ?? FIELD;
  const plate = { ...HAIRBRUSH_PADDLE_BUILD, ...paddle?.build };
  const form =
    params.head === "paddle"
      ? declarePaddleHead(field, plate)
      : declareRoundHead(params.rings ?? RINGS, params.ringBristles ?? ROUND, {
          ...HAIRBRUSH_ROUND_BUILD,
          ...params.build,
        });
  const reasons: Partial<Record<Dimension, string>> = {
    handleLength: "The handle has a positive length.",
    handleWidth: "The handle has a positive width.",
    handleThickness: "The handle has a positive thickness.",
    headLength: "The head has a positive length.",
    headWidth: "The head has a positive width.",
    bristleLength: "The bristles have a positive length.",
    bristleRadius: "A bristle has a positive radius.",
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
      fixed: { ...sizes, bristleRadius: sizes.bristleRadius ?? HAIRBRUSH_PIN },
      laws:
        paddle === null
          ? undefined
          : openLaws<Dimension>(paddle, {
              bristleSpacing: scaled(0.08, quantity<Dimension>("headLength")),
            }),
      limits:
        paddle === null
          ? undefined
          : statedLimits<Dimension>(paddle, HAIR_CARE_UNITS, {
              bristleSpacing: "Bristles stand apart along a column.",
            }),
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
        ...(paddle === null
          ? []
          : [
              {
                terms: {
                  headLength: plate.cushion,
                  bristleSpacing: 1 - Math.max(...field),
                },
                minimum: 0,
                reason: "The longest column of bristles stands on the cushion.",
              },
            ]),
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
    sites: touching([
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
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
