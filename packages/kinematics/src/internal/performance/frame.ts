import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "./retainedProps";
import { rigsOf } from "./retainedRigs";

export const frame: Motion["query"]["frame"] = (
  reader,
  subject,
  target,
  instant,
) => {
  const sample = reader.read(instant);
  if (!sample.success) return sample;
  const actor = sample.value.performers.find(({ id }) => id === subject);
  if (!actor) return motionFailure("motion.frame", "reference", subject, "a retained performer",
    "The acting subject is unavailable at the requested instant.");
  return resolveFrame(actor, target, (id, name) => {
    const owner = sample.value.performers.find((row) => row.id === id);
    if (!owner) {
      const prop = reader.prop(id, instant, name);
      function finding(row: NonNullable<typeof prop.warnings>[number]) {
        return { ...row, domain: "compiler" as const, producer: "motion.frame", feasible: row.feasible ?? undefined };
      }
      const warnings = prop.warnings?.map(finding);
      return prop.success ? { success: true, value: prop.value, warnings }
        : { success: false, value: null, errors: prop.errors.map(finding), warnings };
    }
    if (name === undefined) return { success: true, value: owner.root };
    const frame = owner.frames.find((row) => (row.type === "site" || row.type === "joint") &&
      row.path.length === 1 && row.path[0] === name);
    if (frame)
      return { success: true, value: { position: frame.world.translation, rotation: frame.world.rotation } };
    const carrier = retainedPropsOf(reader)?.carrier?.(id, name, instant, owner);
    return carrier ? { success: true, value: carrier } : motionFailure("motion.frame", "reference",
      name, "an oriented site", "The requested site is missing from this retained performer.");
  }, rigsOf(reader), retainedPropsOf(reader));
};
