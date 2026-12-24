import type { IMirrorWalk } from "./IMirrorWalk";
import { MIDLINE } from "./MIDLINE";
import type { MirrorOp } from "./MirrorOp";
import { PART_SIGNS } from "./PART_SIGNS";
import { SHARED_SIGNS } from "./SHARED_SIGNS";
import { STROKE_SIGNS } from "./STROKE_SIGNS";
import { exchangeSide } from "./exchangeSide";
import { isFrameTarget } from "./isFrameTarget";
import { isPlaced } from "./isPlaced";
import { isRecord } from "./isRecord";
import { negateQuantity } from "./negateQuantity";
import { reflectFrameTarget } from "./reflectFrameTarget";
import { reflectMeasure } from "./reflectMeasure";
import { reflectRegion } from "./reflectRegion";
import { reflectTrace } from "./reflectTrace";

/**
 * Reflect one declared value across the performer's median plane.
 *
 * Every named side changes to the other. A signed field changes by the row of
 * its part. Coordinates change where the frame they are stated in is the
 * performer's own. Reflecting twice gives the declaration back.
 */
export function reflectValue(value: unknown, walk: IMirrorWalk): unknown {
  if (Array.isArray(value))
    return value.map((item) => reflectValue(item, walk));
  if (!isRecord(value)) return value;
  // A row about another performer, or a prop, keeps its sides.
  if (typeof value.subject === "string" && value.subject !== walk.performer)
    return value;
  const plain: IMirrorWalk = { ...walk, row: {} };
  if (isFrameTarget(value))
    return reflectFrameTarget(value, walk, (child) => reflectValue(child, plain));
  if (value.kind === "point") return isPlaced(value, walk.performer) ? value
    : { ...value, at: reflectMeasure("vector", value.at), ...("normal" in value
      ? { normal: reflectMeasure("vector", value.normal) } : {}) };
  // A walk's authored heading is a direction of the world.
  if (value.type === "yaw" && "yaw" in value) return value;
  // `left` of a shifted palm is a distance and not a slot. The goal that holds it decides its sign.
  if (value.type === "shift" && "left" in value) return value;
  if (value.type === "course" && "effector" in value)
    return course(value, walk);
  if (value.type === "dominant" && "limb" in value) {
    const { other, ...rule } = value;
    return other ? rule : { ...rule, other: true };
  }
  if ("leftTarget" in value) return strain(value, plain);
  if (typeof value.type === "string" && Object.hasOwn(PART_SIGNS, value.type) &&
      ["props", "operation", "parts", "match", "by"].some((key) => key in value))
    return fields(value, { ...walk, row: PART_SIGNS[value.type as keyof typeof PART_SIGNS], local: false }, false);
  return fields(value, walk, false);
}

type Fields = Readonly<Record<string, unknown>>;

/** Reflect the fields of one object, and state the sides it leaves to their defaults. */
function fields(value: Fields, outer: IMirrorWalk, inputs: boolean): Fields {
  const walk: IMirrorWalk = { ...outer, local: isLocal(value, outer) };
  const placed: boolean | undefined = hostPlaced(value, walk.performer);
  const midline: boolean = typeof value.bone === "string" &&
    MIDLINE.has(value.bone);
  const next: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    const op: MirrorOp | undefined = walk.row[key] ?? SHARED_SIGNS[key];
    if (key === "props" && isRecord(child))
      next[key] = fields(child, walk, true);
    else if (NAMED.has(key) && isRecord(child) && !isFrameTarget(child))
      next[key] =
        Object.fromEntries(Object.entries(child).map(([name, item]) => [name, reflectValue(item, walk)]));
    else if (key === "stroke" && isRecord(child))
      next[key] = fields(child, { ...walk, row: STROKE_SIGNS }, false);
    // A seat states the place and the rests of a chair.
    else if (key === "seat" && isRecord(child) && !("type" in
      child))
      next[key] = child;
    else if (HOSTED.has(key) && placed !== undefined && isRecord(child))
      next[key] = hosted(key, child, placed, walk);
    else if (key === "path" && reflectTrace(child))
      next[key] =
        isPlaced(value.frame, walk.performer) ? child : reflectTrace(child);
    else if (midline && (key === "abduction" ||
      key === "twist"))
      next[key] = negateQuantity(child);
    else if (
      MIDLINE.has(key) &&
      (Array.isArray(child) ? child.length === 3 : isRecord(child))
    )
      next[key] = joint(child, walk);
    else next[exchangeSide(key)] =
      op === undefined ? reflectValue(child, walk) : apply(op, child, value, walk);
  }
  for (const [key, op] of Object.entries(walk.row))
    if (typeof op === "object" && "absent" in op && value[key] === undefined &&
        (op.of ? value[op.of[0]] === op.of[1] : inputs)) next[key] =
          exchangeSide(op.absent);
  return next;
}

function apply(
  op: MirrorOp,
  value: unknown,
  owner: Fields,
  walk: IMirrorWalk,
): unknown {
  if (value === undefined || op === "keep") return value;
  if (typeof op === "function") return op(value, owner, walk);
  if (op === "side" || (typeof op === "object" &&
    "absent" in op))
    return side(value, walk);
  if (op === "swap")
    return Array.isArray(value) ? value.map((item) => side(item, walk)).reverse() : value;
  if (op === "localNegate" && !walk.local) return value;
  if (op === "negate" || op === "localNegate")
    return isFrameTarget(value) ? reflectValue(value, walk) : negateQuantity(value);
  const local: boolean = typeof op !== "object";
  const reflected: unknown = reflectMeasure(
    typeof op === "object" ? op.local : op,
    value,
  );
  if (reflected === undefined) return side(value, walk);
  return local || walk.local ? reflected : value;
}

/** Exchange the sides a field names. A structured value reflects as a declaration. */
function side(value: unknown, walk: IMirrorWalk): unknown {
  if (typeof value === "string") return exchangeSide(value);
  return Array.isArray(value)
    ? value.map((item) => side(item, walk))
    : reflectValue(value, walk);
}

/** A joint of the trunk or head keeps its flexion and reverses its side bend and twist. */
function joint(value: unknown, walk: IMirrorWalk): unknown {
  if (Array.isArray(value))
    return [value[0], negateQuantity(value[1]), negateQuantity(value[2])];
  if (
    !isRecord(value) ||
    !["flexion", "abduction", "twist"].some((key) => key in value)
  )
    return reflectValue(value, walk);
  return Object.fromEntries(Object.entries(value).map(([key, angle]) =>
    [key, key === "abduction" || key === "twist" ? negateQuantity(angle) : angle]));
}

/** What an effector's goal states in the axes of the frame it is held to. */
function hosted(
  key: string,
  value: Fields,
  placed: boolean,
  walk: IMirrorWalk,
): unknown {
  const inner: unknown = reflectValue(value, { ...walk, row: {} });
  if (placed) return inner;
  if (key === "freedom" || key === "tolerance") return reflectRegion(inner);
  if (value.type === "offset" && "out" in value)
    return { ...value, out: negateQuantity(value.out) };
  if (value.type === "shift")
    return { ...value, left: negateQuantity(value.left) };
  return reflectMeasure("transform", value) ??
    reflectMeasure("vector", value) ??
    inner;
}

/** Whether the frame an object is held to stays. Undefined where it names none. */
function hostPlaced(value: Fields, performer: string): boolean | undefined {
  const { target, on, site } = value;
  if (isRecord(target))
    return isPlaced(isRecord(target.on) ? target.on : target, performer);
  if (isRecord(on)) return isPlaced(on, performer);
  // A site beside a prop is a site of that prop.
  if (typeof site === "string") return true;
  return "freedom" in value ? false : undefined;
}

/** Whether an object's coordinates are the performer's own, by the frame it states. */
function isLocal(
  value: Fields,
  { local, performer, row }: IMirrorWalk,
): boolean {
  const { frame, on } = value;
  if (typeof frame === "string") return frame !== "world";
  if (isFrameTarget(frame)) return !isPlaced(frame, performer);
  if (isFrameTarget(on)) return !isPlaced(on, performer);
  return local || (typeof on === "string" && row.on === "side");
}

/** A course states its own mirror image, about the frame it is drawn in. */
function course(value: Fields, walk: IMirrorWalk): Fields {
  const plain: IMirrorWalk = { ...walk, row: {} };
  const own: boolean = value.axes !== "world" &&
    !isPlaced(value.of, walk.performer);
  return {
    ...value,
    effector: reflectValue(value.effector, plain),
    of: reflectValue(value.of, plain),
    ...(own ? { mirrored: !value.mirrored } : {}),
  };
}

/** Two targets, one for each hand, exchange their hands. */
function strain(value: Fields, walk: IMirrorWalk): Fields {
  const goal = reflectValue(value.goal, walk) as Fields;
  return {
    ...value,
    goal: { ...goal, target: reflectValue(value.leftTarget, walk) },
    leftTarget: goal.target,
  };
}

/** Records keyed by names an author chose. */
const NAMED: ReadonlySet<string> = new Set([
  "roles",
  "goals",
  "radii",
  "shares",
  "params",
  "operands",
  "groups",
  "lengths",
]);

/** The fields stated in the axes of the frame an effector is held to. */
const HOSTED: ReadonlySet<string> = new Set([
  "offset",
  "approach",
  "tolerance",
  "freedom",
]);
