import type { IAutoMovieModelReader } from "@automovie/interface";

/** Absolute scalar command at a stop, or the corresponding distance from home. */
export function jointEnd(
  reader: Pick<IAutoMovieModelReader, "joints">,
  id: string,
  end: "travel" | "reverse",
  relative = false,
): number {
  const joint = reader.joints.find((entry) => entry.id === id);
  if (!joint) throw new Error(`Missing joint ${id}`);
  if (joint.axes.length !== 1) throw new Error(`Expected one axis for ${id}`);
  const { range, home = 0 } = joint.axes[0]!;
  if (range === null) throw new Error(`Endless joint ${id} has no stop`);
  const limit = end === "travel" ? range[1] : range[0];
  if (!Number.isFinite(limit) || !(end === "travel" ? limit > home : limit < home))
    throw new Error(`Joint ${id} has no ${end} from home ${home}`);
  return relative ? Math.abs(limit - home) : limit;
}
