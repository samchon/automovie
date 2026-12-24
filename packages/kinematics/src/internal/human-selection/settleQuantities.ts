import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionFrameTargetProportional as Proportional,
  IAutoMovieMotionHumanQuantity as Quantity,
  IAutoMovieMotionHumanVariation as Variation,
} from "@automovie/interface";

/**
 * Put its number in place of every declared quantity of a phase or a part.
 *
 * A quantity that nothing settles stays as declared, for its reader to answer.
 *
 * @param settle The number of one quantity, or undefined.
 */
export function settleQuantities<T>(
  value: T,
  settle: (quantity: Context.IData<Quantity>) => number | undefined,
): T {
  function bare(range: Context.IData<Variation.IRange>): number | undefined {
    return settle({ type: "range", range });
  }
  function scaled(
    record: Readonly<Record<string, number | undefined>>,
    scale: number,
  ): Record<string, number> {
    return Object.fromEntries(
      Object.entries(record).flatMap(([key, amount]) =>
        amount === undefined ? [] : [[key, amount * scale]],
      ),
    );
  }
  /** A distance with its factor multiplied in. */
  function distance(
    stated: Context.IData<Proportional.IDistance>,
  ): Context.IData<Proportional.IDistance> {
    const { factor, metres, shares, radii, ...rest } = stated;
    if (factor === undefined) return stated;
    const scale: number | undefined = typeof factor === "number"
      ? factor
      : "type" in factor
        ? undefined
        : bare(factor);
    return scale === undefined
      ? stated
      : {
          ...rest,
          ...(metres !== undefined && { metres: metres * scale }),
          ...(shares !== undefined && { shares: scaled(shares, scale) }),
          ...(radii !== undefined && { radii: scaled(radii, scale) }),
        };
  }
  /** Degrees, where the turn is a range without a tag. */
  function turn(
    angle: Context.IData<Proportional.Angle>,
  ): Context.IData<Proportional.Angle> {
    if (typeof angle === "number") return angle;
    if (!("type" in angle)) return bare(angle) ?? angle;
    if (
      angle.type !== "jointTwist" ||
      typeof angle.share === "number" ||
      "type" in angle.share
    )
      return angle;
    const share: number | undefined = bare(angle.share);
    return share === undefined ? angle : { ...angle, share };
  }
  function place(
    target: Context.IData<Proportional>,
  ): Context.IData<Proportional> {
    const { x, y, z, yaw, pitch } = target;
    const next = {
      ...(x && { x: distance(x) }),
      ...(y && { y: distance(y) }),
      ...(z && { z: distance(z) }),
      ...(yaw !== undefined && { yaw: turn(yaw) }),
      ...(pitch !== undefined && { pitch: turn(pitch) }),
    };
    return next.x === x && next.y === y && next.z === z && next.yaw === yaw && next.pitch === pitch
      ? target
      : { ...target, ...next };
  }
  function walk(item: unknown): unknown {
    if (item === null || typeof item !== "object") return item;
    if (Array.isArray(item)) {
      let copy: unknown[] | undefined;
      for (const [i, entry] of item.entries()) {
        const next: unknown = walk(entry);
        if (next !== entry) (copy ??= item.slice())[i] = next;
      }
      return copy ?? item;
    }
    const record = item as Readonly<Record<string, unknown>>;
    if (isQuantity(record)) return settle(record) ?? item;
    let copy: Record<string, unknown> | undefined;
    for (const key of Object.keys(record)) {
      const next: unknown = walk(record[key]);
      if (next !== record[key]) (copy ??= { ...record })[key] = next;
    }
    const walked: Readonly<Record<string, unknown>> = copy ?? record;
    return walked.type === "proportional" && "of" in walked
      ? place(walked as unknown as Context.IData<Proportional>)
      : walked;
  }
  return walk(value) as T;
}

/** Limits, targets and strokes share some of the tags, so a quantity also shows its own field. */
function isQuantity(record: object): record is Context.IData<Quantity> {
  if (!("type" in record)) return false;
  switch (record.type) {
    case "range":
      return "range" in record;
    case "between":
      return "minimum" in record;
    case "choice":
      return "options" in record;
    case "scattered":
      return "bound" in record;
    case "fault":
      return "key" in record;
    default:
      return record.type === "anticipation" || record.type === "latency";
  }
}
