import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { ACCESS_BUILD } from "./ACCESS_BUILD";
import { ACCESS_COLORS } from "./ACCESS_COLORS";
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
  const colors = { ...ACCESS_COLORS, ...params.colors };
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
    // Two rows keep the keys on the plate, read from the sizes. A relation would
    // be asked again with a key pressed in, where it no longer rests on the face.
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
  if (params.kind === "key") return declareKey(params, build, colors, draw);
  if (params.kind === "keycard")
    return declareKeycard(params, build, colors, draw);
  if (params.kind === "accessKeypad")
    return declareKeypad(params, build, colors, draw);
  return declareDoorbell(params, build, colors, draw);
}

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;
