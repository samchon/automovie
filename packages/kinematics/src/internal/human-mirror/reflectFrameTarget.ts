import type { IMirrorWalk } from "./IMirrorWalk";
import { exchangeSide } from "./exchangeSide";
import { isPlaced } from "./isPlaced";
import { isRecord } from "./isRecord";
import { negateQuantity } from "./negateQuantity";
import { reflectMeasure } from "./reflectMeasure";

/**
 * Reflect a named frame. A part of the performer's own body becomes the one on
 * the other side. A place of the world, of a prop or of someone else stays, and
 * so does what is stated in its axes.
 */
export function reflectFrameTarget(
  target: Fields,
  { performer }: Pick<IMirrorWalk, "performer">,
  walk: (value: unknown) => unknown,
): Fields {
  const own: boolean = target.entity === undefined ||
    target.entity === performer;
  const placed: boolean = isPlaced(target, performer);
  switch (target.type) {
    case "world":
    case "root":
    case "surface":
    case "centre":
    case "string":
    case "station":
    case "against":
      return target;
    case "site":
    case "link":
    case "segment":
      return own ? exchange(target, ["site", "link", "face"]) : target;
    case "place":
      if (!own) return target;
      return {
        ...exchange(target, ["side", "bone", "region", "child", "carrier", "site", "name"]),
        ...("lateral" in target ? { lateral: negateQuantity(target.lateral) } : {}),
        ...("outward" in target ? { outward: reflectMeasure("vector", target.outward) } : {}),
      };
    case "offset":
      return {
        ...target,
        of: walk(target.of),
        ...(target.axes === "world" || placed ? {} : { transform: reflectMeasure("transform", target.transform) }),
      };
    case "extended":
      return { ...exchange(target, ["side"]), of: walk(target.of) };
    case "proportional":
      return proportional(target, placed, walk);
    case "turn":
      return {
        ...target,
        of: walk(target.of),
        from: walk(target.from),
        to: walk(target.to),
        ...(isPlaced(target.from, performer) ? {} : { degrees: negateQuantity(target.degrees) }),
      };
    case "surfacePatch": {
      const placement = target.placement as Fields;
      return {
        ...target,
        of: walk(target.of),
        placement: placement.type === "offset"
          ? placed
            ? placement
            : { ...placement, out: negateQuantity(placement.out) }
          : children(placement, walk),
      };
    }
    default:
      return children(target, walk);
  }
}

type Fields = Readonly<Record<string, unknown>>;

/** An offset in body measures. Its sideways length and its turn about the vertical are signed. */
function proportional(
  target: Fields,
  placed: boolean,
  walk: (value: unknown) => unknown,
): Fields {
  const { axes, facing } = target;
  const next: Record<string, unknown> = { ...target };
  for (const key of ["of", "toward"])
    if (key in target) next[key] = walk(target[key]);
  for (const key of ["x", "y", "z"]) {
    const length: unknown = target[key];
    if (isRecord(length) && "from" in length)
      next[key] = { ...length, from: walk(length.from) };
  }
  // The heading and the stance are the performer's own axes, wherever the offset starts.
  if (axes === "world" || (placed &&
    axes !== "heading" &&
    axes !== "stance"))
    return next;
  if ("x" in target) next.x = negateQuantity(next.x);
  if ("yaw" in target) next.yaw = negateQuantity(target.yaw);
  if (isRecord(facing))
    next.facing =
      { ...facing, y: reflectMeasure("vector", facing.y), z: reflectMeasure("vector", facing.z) };
  return next;
}

function exchange(target: Fields, keys: readonly string[]): Fields {
  const next: Record<string, unknown> = { ...target };
  for (const key of keys) {
    const name: unknown = target[key];
    if (typeof name === "string") next[key] = exchangeSide(name);
  }
  return next;
}

/** Reflect the frames a composite frame is built on, and the roles of a meeting. */
function children(target: Fields, walk: (value: unknown) => unknown): Fields {
  return Object.fromEntries(Object.entries(target).map(([key, value]) =>
    [key, Array.isArray(value) || isRecord(value) ? walk(value) : value]));
}
