import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import { sampleProp } from "../performance/sampleProp";
import type { IParry } from "./IParry";
import { bladePoint } from "./bladePoint";
import { toolGrip } from "./toolGrip";

export function witnessParry(
  reader: Reader,
  strike: IStrikeLocator,
  parry: IParry,
): IAutoMovieResult<Reader.ICustody, IAutoMovieCompilerFinding, null> {
  const { row, tool, contact, point } = strike;
  const { locator, attackShare, parryShare } = parry;
  const other = locator.tool;
  const path: string[] = [row.performer, row.action, "taken"];
  const props = retainedPropsOf(reader);
  const grip = toolGrip(strike, reader.custody, reader.interval.end);
  const guard = toolGrip(locator, reader.custody, reader.interval.end);
  if (!props || !tool || !other || !grip || !guard || contact === undefined ||
      point?.effector.type !== "held" || point.effector.prop !== tool.prop || point.side !== tool.side ||
      grip.interval.end < contact || (grip.interval.end === contact &&
        contact < reader.interval.end) ||
      guard.interval.end < contact)
    return motionFailure("motion.against", "reference", row.action, "two held blades at the stop",
      "The strike and parry do not retain both tools through contact.", path);
  const a = bladePoint(props, tool, attackShare);
  if (!a.success) return a;
  const b = bladePoint(props, other, parryShare);
  if (!b.success) return b;

  // The stop belongs to the incoming attack even when the next action
  // starts on that same film second. Read both props from one fitted pose.
  const instant: Reader.IInstant = { filmSecond: contact, side: "left" };
  const sample = reader.read(instant);
  if (!sample.success)
    return { success: false, value: null, errors: sample.errors };
  const attacker = sample.value.performers.find(
    (actor) => actor.id === row.performer,
  );
  const defender = sample.value.performers.find(
    (actor) => actor.id === locator.row.performer,
  );
  const landing = attacker?.limbs.find((limb) =>
    limb.action === row.action && limb.limb === `${point.side}Arm`);
  const meeting = defender?.limbs.find((limb) =>
    limb.action === locator.row.action && limb.limb === `${other.side}Arm`);
  const blade = sampleProp(reader, sample.value, instant, tool.prop);
  const block = sampleProp(reader, sample.value, instant, other.prop);
  if (!landing?.contacts.length || meeting?.contacts.length !== 1 ||
      !blade || !("position" in blade) || !block || !("position" in block))
    return motionFailure("motion.against", "reference", row.action, "the fitted attack and parry",
      "The displayed pose lacks a landing or a unique parry contact.", path);

  const first: Vector = Rigid.preparePoint(blade)(a.value);
  const second: Vector = Rigid.preparePoint(block)(b.value);
  const separation: number = Math.hypot(
    first.x - second.x,
    first.y - second.y,
    first.z - second.z,
  );
  const bound: number | null = meeting.contacts[0]!.boundMetres;
  // A wrist residual cannot bound a distant point on a rotated blade.
  if (
    !(separation === 0 ||
    (bound !== null &&
    bound < Infinity &&
    separation <= bound))
  )
    return motionFailure("motion.against", "reach", separation,
      "coincident blade points or a separation within the parry's material tolerance",
      "The displayed blade points do not establish the meeting.", path);
  return { success: true, value: grip };
}
