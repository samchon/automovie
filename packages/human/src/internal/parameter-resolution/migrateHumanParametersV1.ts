import type { IAutoMovieHumanError } from "@automovie/interface";

import { HUMAN_SKIN_MARK_KINDS } from "../skin-marks/HUMAN_SKIN_MARK_KINDS";
import type { HumanSkinMarkName } from "../skin-marks/HumanSkinMarkName";
import { humanParameterError } from "./humanParameterError";

interface ILegacyMarkSpec {
  readonly source: "freckles" | "moles" | "acne";
  readonly target: "freckle" | "mole" | "blemish";
  readonly amountKey: "density" | "count";
  readonly contrastKey: "contrast" | "severity";
  readonly maxV1: number;
}

const LEGACY_MARKS: readonly ILegacyMarkSpec[] = [
  {
    source: "freckles",
    target: "freckle",
    amountKey: "density",
    contrastKey: "contrast",
    maxV1: 40,
  },
  {
    source: "moles",
    target: "mole",
    amountKey: "count",
    contrastKey: "contrast",
    maxV1: 200,
  },
  {
    source: "acne",
    target: "blemish",
    amountKey: "density",
    contrastKey: "severity",
    maxV1: 10,
  },
];

/**
 * Map fields saved under schema version 1 to their present schema version 2 form.
 *
 * - `appearance.skin.freckles`, `moles` and `acne` become `marks.freckle`,
 *   `marks.mole` and `marks.blemish`. When a version 1 density exceeds the
 *   version 2 full population of that kind, `amount` saturates to 1 and a
 *   named finding is appended to `findings`.
 * - A flat `head.face.eyeGlobe` becomes `{ left, right }`.
 * - `extremities.footAssembly` has no replacement and is left untouched so the
 *   caller receives its unknown-field finding.
 */
export function migrateHumanParametersV1(
  input: unknown,
  findings: IAutoMovieHumanError[] = [],
): unknown {
  if (!isRecord(input)) return input;
  const head: unknown = migrateHead(input.head);
  const appearance: unknown = migrateAppearance(input.appearance, findings);
  if (head === input.head && appearance === input.appearance) return input;
  return {
    ...input,
    ...(Object.hasOwn(input, "head") ? { head } : {}),
    ...(Object.hasOwn(input, "appearance") ? { appearance } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fullPopulation(kind: HumanSkinMarkName): number {
  const { population } = HUMAN_SKIN_MARK_KINDS[kind];
  return population.type === "density"
    ? population.perSquareCm
    : population.type === "ranked"
      ? population.count
      : 1;
}

function migrateHead(head: unknown): unknown {
  if (!isRecord(head) || !isRecord(head.face)) return head;
  const face: Record<string, unknown> = head.face;
  if (!Object.hasOwn(face, "eyeGlobe")) return head;
  const eyeGlobe: unknown = face.eyeGlobe;
  if (
    !isRecord(eyeGlobe) ||
    Object.hasOwn(eyeGlobe, "left") ||
    Object.hasOwn(eyeGlobe, "right")
  )
    return head;
  return {
    ...head,
    face: {
      ...face,
      eyeGlobe: { left: eyeGlobe, right: eyeGlobe },
    },
  };
}

function migrateAppearance(
  appearance: unknown,
  findings: IAutoMovieHumanError[],
): unknown {
  if (!isRecord(appearance) || !isRecord(appearance.skin)) return appearance;
  const skin: Record<string, unknown> = appearance.skin;
  const hasLegacy: boolean = LEGACY_MARKS.some(
    (spec: ILegacyMarkSpec): boolean =>
      Object.hasOwn(skin, spec.source) && skin[spec.source] !== undefined,
  );
  if (!hasLegacy) return appearance;
  if (
    Object.hasOwn(skin, "marks") &&
    skin.marks !== undefined &&
    !isRecord(skin.marks)
  )
    return appearance;
  const nextSkin: Record<string, unknown> = { ...skin };
  const nextMarks: Record<string, unknown> = isRecord(skin.marks)
    ? { ...skin.marks }
    : {};
  for (const spec of LEGACY_MARKS) {
    if (!Object.hasOwn(skin, spec.source)) continue;
    const raw: unknown = skin[spec.source];
    delete nextSkin[spec.source];
    if (raw === undefined) continue;
    if (
      !Object.hasOwn(nextMarks, spec.target) ||
      nextMarks[spec.target] === undefined
    )
      nextMarks[spec.target] = convertLegacyMark(raw, spec, findings);
  }
  nextSkin.marks = nextMarks;
  return {
    ...appearance,
    skin: nextSkin,
  };
}

function convertLegacyMark(
  raw: unknown,
  spec: ILegacyMarkSpec,
  findings: IAutoMovieHumanError[],
): unknown {
  if (!isRecord(raw)) return raw;
  const converted: Record<string, unknown> = {};
  const full: number = fullPopulation(spec.target);
  if (Object.hasOwn(raw, spec.amountKey)) {
    const value: unknown = raw[spec.amountKey];
    if (typeof value === "number") {
      if (value >= 0 && value <= spec.maxV1) {
        if (value > full) {
          converted.amount = 1;
          findings.push(
            humanParameterError(
              "measurement",
              `$.parameters.appearance.skin.${spec.source}.${spec.amountKey}`,
              `at most ${full} (version 2 full ${spec.target} population)`,
              `Version 1 ${spec.source}.${spec.amountKey} (${value}) exceeds the version 2 full ${spec.target} population (${full}) and was saturated to amount 1.`,
              value,
            ),
          );
        } else {
          converted.amount = value / full;
        }
      } else if (value > spec.maxV1) {
        converted.amount = Math.max(value / full, value / spec.maxV1);
      } else {
        converted.amount = value / full;
      }
    } else {
      converted.amount = value;
    }
  }
  if (Object.hasOwn(raw, "diameterMm")) converted.sizeMm = raw.diameterMm;
  if (Object.hasOwn(raw, spec.contrastKey))
    converted.contrast = raw[spec.contrastKey];
  for (const key of Object.keys(raw)) {
    if (
      key === spec.amountKey ||
      key === "diameterMm" ||
      key === spec.contrastKey
    )
      continue;
    converted[key] = raw[key];
  }
  return converted;
}
