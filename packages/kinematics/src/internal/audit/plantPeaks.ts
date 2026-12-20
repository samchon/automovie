import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { humanSignature } from "./humanSignature";
import { soleContact } from "./soleContact";

export const plantPeaks: Motion["plantPeaks"] = (reader, { subject, rate }) => {
  const invalid = (reason: string) => motionFailure("motion.plantPeaks", "range", subject,
    "complete plant windows and a representable positive sampling rate", reason);
  const missing = (reason: string) => motionFailure("motion.plantPeaks", "reference", subject,
    "the retained performer and required sole sites", reason);
  const { numerator, denominator } = rate;
  if (![numerator, denominator].every((n) => n > 0 && Number.isSafeInteger(n)))
    return invalid("Invalid plant sampling rate.");
  const rig = rigsOf(reader)?.get(subject);
  const events = new Map<number, Array<{
    action: string;
    part: "leftFoot" | "rightFoot";
    ground: boolean;
    anchors: Map<string, Vector>;
    held: Parameters<typeof soleContact>[2];
  }>>();
  for (const c of reader.contacts) {
    if (c.performer !== subject || c.kind !== "plant" || (c.part !== "leftFoot" && c.part !== "rightFoot") ||
        c.end < reader.interval.start || c.start > reader.interval.end) continue;
    if (!(reader.interval.start <= c.start && c.start <= c.end && c.end <= reader.interval.end))
      return invalid("The plant is clipped or has an invalid interval.");
    const held = typeof c.socket === "string" ? c.socket : c.socket?.type === "named" ? c.socket.name : undefined;
    const plant = { action: c.action, part: c.part, ground: c.support.kind === "ground",
      held, anchors: new Map<string, Vector>() } as const;
    let previous = -Infinity;
    for (let i = 0; ; i++) {
      const time = c.start + i * denominator / numerator;
      if (time > c.end) break;
      if (!(time > previous)) return invalid("Two plant samples round to the same second.");
      const at = events.get(time);
      if (at) at.push(plant);
      else events.set(time, [plant]);
      if (time === c.end) break;
      previous = time;
    }
  }
  let slip: Motion.IPlantPeak | null = null;
  let grounded: Motion.IPlantPeak | null = null;
  if (!events.size) {
    const start = reader.read({ filmSecond: reader.interval.start });
    if (!start.success) return start;
    if (!start.value.performers.some((p) => p.id === subject)) return missing("No matching performer.");
  }
  for (const filmSecond of [...events.keys()].sort((a, b) => a - b)) {
    const sample = reader.read({ filmSecond });
    if (!sample.success) return sample;
    const row = sample.value.performers.find((p) => p.id === subject);
    if (!row) return missing("The performer is absent during a plant.");
    const pose = humanSignature(row, rig);
    for (const { action, part, ground, anchors, held } of events.get(filmSecond)!) {
      const chosen = soleContact(pose, part === "leftFoot" ? "Left" : "Right", held);
      if (!chosen) return missing("Missing sole evidence at " + filmSecond + ".");
      const { point, socket } = chosen;
      const anchor = anchors.get(socket) ?? point;
      anchors.set(socket, anchor);
      const value = V.horizontalDistance(point, anchor);
      if (!Number.isFinite(value) || !Number.isFinite(point.y)) return invalid("Unrepresentable sole observation.");
      if (!slip || value > slip.value) slip = { value, filmSecond, action, part };
      if (ground && (!grounded || Math.abs(point.y) > grounded.value))
        grounded = { value: Math.abs(point.y), filmSecond, action, part };
    }
  }
  return { success: true, value: { slip, grounded } };
};
