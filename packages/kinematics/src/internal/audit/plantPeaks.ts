import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { humanSignature } from "./humanSignature";
import { soleContact } from "./soleContact";

export const plantPeaks: Motion["audit"]["plantPeaks"] = (
  reader,
  { subject, rate },
) => {
  const invalid = (reason: string) => motionFailure(
    "motion.plantPeaks",
    "range",
    subject,
    "complete plant windows and a representable positive sampling rate",
    reason,
  );
  const missing = (reason: string) => motionFailure(
    "motion.plantPeaks",
    "reference",
    subject,
    "the retained performer and required sole sites",
    reason,
  );
  const { numerator, denominator } = rate;
  if (
    !(numerator > 0 &&
    Number.isSafeInteger(numerator) &&
    denominator > 0 &&
    Number.isSafeInteger(denominator))
  )
    return invalid("Invalid plant sampling rate.");
  const rig = rigsOf(reader)?.get(subject);
  const plants: {
    start: number;
    end: number;
    index: number;
    time: number;
    action: string;
    part: "leftFoot" | "rightFoot";
    ground: boolean;
    anchors: Map<string, Vector>;
    held: Parameters<typeof soleContact>[2];
  }[] = [];
  let count = 0;
  for (const c of reader.contacts) {
    if (c.performer !== subject || c.kind !== "plant" || (c.part !== "leftFoot" &&
      c.part !== "rightFoot") ||
        c.end < reader.interval.start || c.start > reader.interval.end) continue;
    if (
      !(reader.interval.start <= c.start &&
      c.start <= c.end &&
      c.end <= reader.interval.end)
    )
      return invalid("The plant is clipped or has an invalid interval.");
    const held = typeof c.socket === "string"
      ? c.socket
      : c.socket?.type === "named"
        ? c.socket.name
        : undefined;
    // The recording schedule is indexed by ECMAScript array positions.
    // Reject an unrepresentable union before reading any frame.
    count += Math.floor((c.end - c.start) * numerator / denominator) + 1;
    if (
      !(count <
      0x1_0000_0000) ||
      (c.end > c.start &&
      c.start + denominator / numerator === c.start)
    )
      return invalid("The plant schedule cannot be represented.");
    plants.push({
      start: c.start,
      end: c.end,
      time: c.start,
      index: 0,
      action: c.action,
      part: c.part,
      ground: c.support.kind === "ground",
      held,
      anchors: new Map(),
    });
  }
  let slip: Motion.IPlantPeak | null = null;
  let grounded: Motion.IPlantPeak | null = null;
  if (!plants.length) {
    const start = reader.read({ filmSecond: reader.interval.start });
    if (!start.success) return start;
    if (!start.value.performers.some((p) => p.id === subject))
      return missing("No matching performer.");
  }
  // Merge the current heads only. Simultaneous feet share the same pose.
  for (;;) {
    let filmSecond = Infinity;
    for (let i = 0; i < plants.length; ++i) {
      const p = plants[i]!;
      if (p.time <= p.end && p.time < filmSecond) filmSecond = p.time;
    }
    if (filmSecond === Infinity) break;
    const sample = reader.read({ filmSecond });
    if (!sample.success) return sample;
    const performers = sample.value.performers;
    let row: (typeof performers)[number] | undefined;
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === subject) {
        row = performers[i]!;
        break;
      }
    }
    if (!row) return missing("The performer is absent during a plant.");
    const pose = humanSignature(row, rig);
    // A finished plant can have its next grid instant on another foot's
    // grid. Never measure that released foot during its following swing.
    for (let i = 0; i < plants.length; ++i) {
      const plant = plants[i]!;
      if (plant.time !== filmSecond || filmSecond > plant.end) continue;
      const { action, part, ground, anchors, held } = plant;
      plant.time =
        filmSecond === plant.end ? Infinity : plant.start + ++plant.index * denominator / numerator;
      if (!(plant.time >
        filmSecond))
        return invalid("Two plant samples round to the same second.");
      const chosen = soleContact(
        pose,
        part === "leftFoot" ? "Left" : "Right",
        held,
      );
      if (!chosen)
        return missing("Missing sole evidence at " + filmSecond + ".");
      const { point, socket } = chosen;
      let anchor = anchors.get(socket);
      if (!anchor) anchors.set(socket, anchor = point);
      const value = V.horizontalDistance(point, anchor);
      if (!Number.isFinite(value) || !Number.isFinite(point.y))
        return invalid("Unrepresentable sole observation.");
      if (!slip || value > slip.value)
        slip = { value, filmSecond, action, part };
      if (ground && (!grounded || Math.abs(point.y) > grounded.value))
        grounded = { value: Math.abs(point.y), filmSecond, action, part };
    }
  }
  return { success: true, value: { slip, grounded } };
};
