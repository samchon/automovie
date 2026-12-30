import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { HAIRBRUSH_PADDLE_BUILD } from "./HAIRBRUSH_PADDLE_BUILD";
import { HAIRBRUSH_ROUND_BUILD } from "./HAIRBRUSH_ROUND_BUILD";
import { HAIR_CARE_COLORS } from "./HAIR_CARE_COLORS";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";
import { declarePaddleHead } from "./declarePaddleHead";
import { declareRoundHead } from "./declareRoundHead";
import { paddleColumnFit } from "./paddleColumnFit";
import { paddleCounts } from "./paddleCounts";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;
/** Radius of a bristle whose author states none, metres; an estimate. */
const PIN: number = 0.001;
/** Bristles of each column of a paddle whose author counts none, an oval field. */
const FIELD: readonly number[] = [5, 7, 9, 9, 9, 7, 5];
/**
 * A hairbrush lying along `+Z` from the butt of its handle: a paddle on its
 * flat back with its bristles up, or a round brush on its butt and bristles.
 */
export function createHairbrush(
  params: AutoMovieArchetypeHairCare.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { head, location, id } = params;
  // Column lists and ring counts belong to repeats. Only measured quantities
  // belong to the dimension draw.
  const sizes = {
    handleLength: params.handleLength,
    handleWidth: params.handleWidth,
    handleThickness: params.handleThickness,
    headLength: params.headLength,
    headWidth: params.headWidth,
    bristleLength: params.bristleLength,
    bristleRadius: params.bristleRadius ?? PIN,
    mass: params.mass,
    ...(head === "paddle" && {
      headThickness: params.headThickness,
      ...(params.bristleSpacing !== undefined && { bristleSpacing: params.bristleSpacing }),
    }),
  };
  const handleLength = quantity<Dimension>("handleLength");
  const handleThickness = quantity<Dimension>("handleThickness");
  const paddle = params.head === "paddle" ? params : null;
  const field = paddle?.bristleField ?? FIELD;
  const plate = { ...HAIRBRUSH_PADDLE_BUILD, ...paddle?.build };
  const barrel = {
    ...HAIRBRUSH_ROUND_BUILD,
    ...(params.head === "round" ? params.build : {}),
  };
  const flat = { ...HAIR_CARE_COLORS.paddle, ...paddle?.colors };
  const turned = {
    ...HAIR_CARE_COLORS.round,
    ...(params.head === "round" ? params.colors : {}),
  };
  const form =
    params.head === "paddle"
      ? declarePaddleHead(field, plate, flat)
      : declareRoundHead(
          params.rings ?? RINGS,
          params.ringBristles ?? ROUND,
          barrel,
          turned,
        );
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
  // Only the aggregate contact needs every column. Independent rows keep their own repeats.
  const counts = params.head === "paddle"
    ? paddleCounts(field)
    : [
        { name: "rings", value: params.rings ?? RINGS, least: 2, reason: "Two rings span the barrel." },
        { name: "ringBristles", value: params.ringBristles ?? ROUND, least: 1, reason: "A ring needs a pin." },
      ];
  const contact = counts.reduceRight<IAutoMovieModelDeclaration.IGroupBody<Dimension>>(
    (atFirst, count, index) => ({ groups: [{ index: `field${index}`, count, atFirst }] }),
    { sites: touching([form.face]) },
  );
  return {
    type: "model",
    location,
    id: id ?? "hairCare",
    name: `${head} hairbrush`,
    draw: {
      family: "hairCare",
      units: HAIR_CARE_UNITS,
      seed,
      fixed: sizes,
      laws:
        paddle === null
          ? undefined
          : {
              // An estimate, which stands until the author states the spacing.
              bristleSpacing: scaled(0.08, quantity<Dimension>("headLength")),
            },
      limits:
        paddle === null
          ? undefined
          : authoredLimits<Dimension>(HAIR_CARE_UNITS, {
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
      constraints: paddle === null ? [] : [paddleColumnFit(plate.cushion, field)],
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
        color: (paddle === null ? turned : flat).handle,
        surface: "plastic",
      },
      ...form.parts,
    ],
    repeats: form.repeats,
    groups: [...(form.groups ?? []), ...(contact.groups ?? [])],
    connections: form.connections,
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        // The bar's own axes: +Y runs along it and -Z is its upper side.
        at: {
          part: "handle",
          align: { y: "min" },
          offset: { y: scaled(0.5, handleLength) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handleThickness,
        length: handleLength,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
/** Rings of a round brush whose author counts none, and the bristles of each. */
const RINGS: number = 8;

const ROUND: number = 12;
