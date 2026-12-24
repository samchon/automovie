import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { prepareProbe } from "./prepareProbe";

export const penetration: Motion["audit"]["penetration"] = (
  reader,
  request,
) => {
  const { interval: { start, end }, rate: { numerator, denominator } } = request;
  const count = Math.ceil((end - start) * numerator / denominator);
  if (!(reader.interval.start <= start && start <= end && end <= reader.interval.end &&
      Number.isSafeInteger(numerator) && numerator > 0 && Number.isSafeInteger(denominator) && denominator > 0 &&
      count < 0xffff_ffff && (start === end || count > 0)))
    return motionFailure("motion.penetration", "range", null, "a representable covered schedule",
      "The probe rate or interval cannot be sampled.");
  for (const [index, t] of request.instants.entries())
    if (!Number.isFinite(t)) return motionFailure("motion.penetration", "range", null,
      "a finite action instant", "An action key is not a finite film second.", ["instants", index]);
  const probe = prepareProbe(reader, request, true);
  const times = new Set([start, end]);
  for (let i = 1; i < count; i++) times.add(start + (end - start) * i / count);
  if (times.size !== count + 1)
    return motionFailure("motion.penetration", "range", null, "distinct sample instants",
      "Two grid instants round to the same second.");
  for (const t of request.instants) if (t >= start && t <= end) times.add(t);
  let self = 0;
  let rigid = 0;
  for (const filmSecond of [...times].sort((a, b) => a - b)) {
    const row = probe?.({ filmSecond });
    if (row?.self === undefined) return motionFailure("motion.penetration", "reference", request.subject,
      "retained segment shapes, joint frames and a prop frame", "Missing probe evidence at " + filmSecond + ".");
    self = Math.max(self, row.self);
    rigid = Math.max(rigid, -row.gap);
  }
  return { success: true, value: { self, rigid } };
};
