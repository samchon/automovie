import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { ACCESS_BUILD } from "./ACCESS_BUILD";
import { ACCESS_UNITS } from "./ACCESS_UNITS";
import { declareDoorbell } from "./declareDoorbell";
import { declareKey } from "./declareKey";
import { declareKeycard } from "./declareKeycard";
import { declareKeypad } from "./declareKeypad";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** A key, a keycard, a numeric keypad or a doorbell button. */
export function createAccessHardwareArchetype(
  params: AutoMovieArchetypeAccessHardware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const build = { ...ACCESS_BUILD, ...params.build };
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypeAccessHardware.Kind
  >(
    "accessHardware",
    ACCESS_UNITS,
    {
      key: ["bowSize", "bladeLength", "bladeWidth", "keyThickness", "mass"],
      keycard: ["cardWidth", "cardHeight", "cardThickness", "mass"],
      accessKeypad: [
        "plateWidth",
        "plateHeight",
        "plateDepth",
        "keySize",
        "keyPitch",
        "travel",
        "mass",
      ],
      doorbell: [
        "plateWidth",
        "plateHeight",
        "plateDepth",
        "buttonDiameter",
        "buttonDepth",
        "travel",
        "mass",
      ],
    },
    params.kind,
    params,
    seed,
    // @todo The relation of two parts that keep apart or lie inside one another
    // replaces the rows at rest, and its proof over a joint's travel the rows
    // with `travel`.
    [
      {
        terms: { bowSize: 0.7, bladeWidth: -1 },
        minimum: 0,
        reason: "The blade is narrower than the bow.",
      },
      {
        terms: { keyPitch: 1, keySize: -1.1 },
        minimum: 0,
        reason: "Neighbouring keys stand apart.",
      },
      {
        terms: { plateWidth: 1, keyPitch: -2, keySize: -1 },
        minimum: 0,
        reason: "Three columns of keys fit the plate.",
      },
      {
        terms: { plateHeight: 1, keyPitch: -4, keySize: -1 },
        minimum: 0,
        reason: "Four rows of keys and the card zone fit the plate.",
      },
      {
        terms: { keySize: build.keyHeight, travel: -1 },
        minimum: 0,
        reason: "A pressed key stays proud of the plate.",
      },
      {
        terms: { plateWidth: 1, buttonDiameter: -build.collarOuter },
        minimum: 0,
        reason: "The button and its collar fit across the plate.",
      },
      {
        terms: { plateHeight: 1, buttonDiameter: -build.collarOuter },
        minimum: 0,
        reason: "The button and its collar fit up the plate.",
      },
      {
        terms: { buttonDepth: 1, travel: -1 },
        minimum: 0,
        reason: "The pressed button stays proud of the plate.",
      },
    ],
  );
  if (params.kind === "key") return declareKey(params, build, draw);
  if (params.kind === "keycard") return declareKeycard(params, draw);
  if (params.kind === "accessKeypad") return declareKeypad(params, build, draw);
  return declareDoorbell(params, build, draw);
}
