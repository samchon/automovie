import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

import { HUMAN_F1_ARM_SKETCHES } from "../../internal/arm/f1-arm/HUMAN_F1_ARM_SKETCHES";
import type { HumanArmSketch } from "../../internal/arm/f1-arm/HumanArmSketch";
import { editHumanArmSketches } from "../../internal/arm/f1-arm/editHumanArmSketches";
import { editHumanJointSketches } from "../../internal/conic/measured-section/editHumanJointSketches";
import { HUMAN_F1_TOE_SKETCHES } from "../../internal/digit/f1-toes/HUMAN_F1_TOE_SKETCHES";
import { HUMAN_F1_LEG_SKETCHES } from "../../internal/leg/f1-leg/HUMAN_F1_LEG_SKETCHES";
import type { HumanLegSketch } from "../../internal/leg/f1-leg/HumanLegSketch";
import type { HumanHandSketch } from "../../internal/limbs/distal-wall/HumanHandSketch";
import type { HumanToeSketch } from "../../internal/limbs/distal-wall/HumanToeSketch";
import { editHumanHandSketches } from "../../internal/limbs/distal-wall/editHumanHandSketches";
import { editHumanToeSketches } from "../../internal/limbs/distal-wall/editHumanToeSketches";
import { HUMAN_F1_HAND_SKETCHES } from "../../internal/native-body/f1/HUMAN_F1_HAND_SKETCHES";
import { humanArmSections } from "../../internal/native-body/native-scaling/humanArmSections";
import { humanHeadSections } from "../../internal/native-body/native-scaling/humanHeadSections";
import { humanLegSections } from "../../internal/native-body/native-scaling/humanLegSections";
import { HUMAN_F1_TRUNK_SKETCHES } from "../../internal/native-body/trunk-sketch/HUMAN_F1_TRUNK_SKETCHES";
import type { HumanTrunkSketch } from "../../internal/native-body/trunk-sketch/HumanTrunkSketch";
import { editHumanTrunkSketches } from "../../internal/native-body/trunk-sketch/editHumanTrunkSketches";

type Fields = Pick<IAutoMovieHumanNativeFields, "wall" | "roots" | "arm" | "leg" | "extremities">;

type Edits = Pick<IAutoMovieHumanNativeFields, "head" | "armSections" | "legSections"> & {
  trunkSections?: readonly HumanTrunkSketch[];
  handSketches?: Readonly<Record<string, readonly HumanHandSketch[]>>;
  toeSketches?: Readonly<Record<string, readonly HumanToeSketch[]>>;
  legSketches?: readonly HumanLegSketch[];
  armSketches?: readonly HumanArmSketch[];
};

/** Edit local section contacts and curves before the figure is placed. */
export function editNativeSections<T extends Partial<Fields>>(
  reference: T,
  input: unknown,
): T & Edits {
  const result: T & Edits = { ...reference };
  for (const [group, stations] of entries(input, "sections")) {
    if (group === "armSketches") {
      if (!reference.arm) throw new Error("Unavailable arm sketches.");
      const original = HUMAN_F1_ARM_SKETCHES;
      result.armSketches = editHumanArmSketches(original, stations)
        .filter((row, i) => row !== original[i]);
      continue;
    }
    if (group === "trunkSections") {
      if (!reference.wall) throw new Error("Unavailable trunk sections.");
      const original = HUMAN_F1_TRUNK_SKETCHES;
      result.trunkSections = editHumanTrunkSketches(original, stations)
        .filter((row, i) => row !== original[i]);
      continue;
    }
    if (group === "handSketches") {
      if (!reference.arm) throw new Error("Unavailable hand sketches.");
      const edits: Record<string, HumanHandSketch[]> = {};
      for (const [name, values] of entries(stations, group)) {
        if (!Object.hasOwn(HUMAN_F1_HAND_SKETCHES, name))
          throw new Error("Unknown hand sketch " + name);
        const original = HUMAN_F1_HAND_SKETCHES[name]!.rows;
        edits[name] = editHumanHandSketches(original, values)
          .filter((row, i) => row !== original[i]);
      }
      result.handSketches = edits;
      continue;
    }
    if (group === "toeSketches") {
      if (!reference.leg) throw new Error("Unavailable toe sketches.");
      const edits: Record<string, HumanToeSketch[]> = {};
      for (const [name, values] of entries(stations, group)) {
        if (!Object.hasOwn(HUMAN_F1_TOE_SKETCHES, name))
          throw new Error("Unknown toe sketch " + name);
        const original = HUMAN_F1_TOE_SKETCHES[name]!.rows;
        edits[name] = editHumanToeSketches(original, values)
          .filter((row, i) => row !== original[i]);
      }
      result.toeSketches = edits;
      continue;
    }
    if (group === "legSketches") {
      if (!reference.leg) throw new Error("Unavailable leg sketches.");
      const original = HUMAN_F1_LEG_SKETCHES;
      result.legSketches = editHumanJointSketches(original, stations, "hip")
        .filter((row, i) => row !== original[i]);
      continue;
    }
    if (group === "legSections") {
      if (!reference.leg) throw new Error("Unavailable leg sections.");
      humanLegSections(stations);
      result.legSections = stations.map((section) => ({ ...section }));
      continue;
    }
    if (group === "armSections") {
      if (!reference.arm) throw new Error("Unavailable arm sections.");
      humanArmSections(stations);
      result.armSections = stations.map((section) => ({ ...section }));
      continue;
    }
    if (group === "head") {
      if (!reference.wall) throw new Error("Unavailable head wall.");
      humanHeadSections(stations);
      result.head = stations.map((section) => ({ ...section }));
      continue;
    }
    if (group !== "wall" && group !== "roots" && group !== "arm" && group !== "leg" && group !== "extremities")
      throw new Error("Unknown section group " + group);
    const family: Record<string, IAutoMovieHumanNativeFields.ISize> | undefined = reference[group];
    if (!family) throw new Error("Unavailable section group " + group);
    const edited = { ...family };
    for (const [name, calipers] of entries(stations, group)) {
      if (!Object.hasOwn(family, name)) throw new Error("Unknown station " + group + "." + name);
      const section = { ...family[name]! };
      for (const [axis, mm] of entries(calipers, name)) {
        if (axis !== "breadth" && axis !== "depth") throw new Error("Unknown section axis " + axis);
        if (typeof mm !== "number" || !Number.isFinite(mm) || mm <= 0)
          throw new Error("Expected a positive section distance in millimetres at " + name + "." + axis);
        section[axis] = mm;
      }
      edited[name] = section;
    }
    Object.assign(result, { [group]: edited });
  }
  return result;
}

function entries(input: unknown, field: string): [string, unknown][] {
  if (!input || typeof input !== "object" || Array.isArray(input) || !Object.keys(input).length)
    throw new Error("Expected a nonempty section edit at " + field);
  return Object.entries(input);
}
