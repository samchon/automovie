import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { ACCESS_BUILD } from "./ACCESS_BUILD";
import { ACCESS_UNITS } from "./ACCESS_UNITS";
import { declareDoorbell } from "./declareDoorbell";
import { declareKey } from "./declareKey";
import { declareKeycard } from "./declareKeycard";
import { declareKeypad } from "./declareKeypad";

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
    // @todo A relation that rests a thing on a face reports a key as soon as it is
    // pressed in. One that reads the thing at rest replaces the two rows that keep
    // the keys on the plate.
    [
      {
        terms: { bowSize: 0.7, bladeWidth: -1 },
        minimum: 0,
        reason: "The blade is narrower than the bow.",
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
        terms: { buttonDepth: 1, travel: -1 },
        minimum: 0,
        reason: "The pressed button stays proud of the plate.",
      },
    ],
  );
  if (params.kind === "key") return declareKey(params, build, draw);
  if (params.kind === "keycard") return declareKeycard(params, build, draw);
  if (params.kind === "accessKeypad") return declareKeypad(params, build, draw);
  return declareDoorbell(params, build, draw);
}

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;
