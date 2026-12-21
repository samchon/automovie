import type { IAutoMovieHumanNativeFields } from "@automovie/interface";

import { humanArmSections } from "../../internal/native-body/native-scaling/humanArmSections";
import { humanHeadSections } from "../../internal/native-body/native-scaling/humanHeadSections";
import { humanLegSections } from "../../internal/native-body/native-scaling/humanLegSections";

type Fields = Pick<IAutoMovieHumanNativeFields, "wall" | "roots" | "arm" | "leg" | "extremities">;

/** Change the full support distances of a section in its own material plane. */
export function editNativeSections<T extends Partial<Fields>>(
  reference: T,
  input: unknown,
): T & Pick<IAutoMovieHumanNativeFields, "head" | "armSections" | "legSections"> {
  const result: T & Pick<IAutoMovieHumanNativeFields, "head" | "armSections" | "legSections"> = { ...reference };
  for (const [group, stations] of entries(input, "sections")) {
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
