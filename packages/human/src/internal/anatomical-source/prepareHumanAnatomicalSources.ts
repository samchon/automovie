import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanSegmentFrameMirror } from "../kinematics/segment-frame/humanSegmentFrameMirror";
import { humanSegmentFrameToLocal } from "../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToWorld } from "../kinematics/segment-frame/humanSegmentFrameToWorld";
import { humanResultFailure } from "../result/humanResultFailure";
import type { IHumanAnatomicalDatum } from "./IHumanAnatomicalDatum";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";

/**
 * Admit a parent-first declaration against a clinical rest frame table.
 *
 * Capture each referenced frame once. Mirroring conjugates its basis to keep
 * determinant +1. No triangle, trim or skin data is required to query a point.
 */
export function prepareHumanAnatomicalSources(
  declarations: readonly IHumanAnatomicalDatum[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  reflectedFrom?: ReadonlyMap<string, "left" | "right">,
): IAutoMovieResult<readonly IHumanAnatomicalSource[], IAutoMovieGeometryError, null> {
  const sources: IHumanAnatomicalSource[] = [];
  const slots: Map<number | null, Set<number>> = new Map();
  const direct: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
  const reflected: Map<string, IAutoMovieHumanSegmentFrame> = new Map();
  for (const datum of declarations) {
    const ordinal: number = sources.length;
    const path: string = `sources[${ordinal}]`;
    if (datum.parent !== null && sources[datum.parent] === undefined)
      return humanResultFailure("Missing anatomical parent.", path, datum.parent, "an earlier parent ordinal");
    const ancestor = datum.parent === null ? null : sources[datum.parent]!;
    const jointSide = datum.joint.startsWith("left")
      ? "left"
      : datum.joint.startsWith("right")
        ? "right"
        : "midline";
    if (jointSide !== "midline" && jointSide !== datum.side)
      return humanResultFailure("Changed joint side.", path, datum.joint, "a joint on the declared side");
    if (datum.mirror) {
      const side = reflectedFrom?.get(datum.segment);
      if (side === undefined || datum.side === "midline" || side === datum.side)
        return humanResultFailure("Unregistered reflection.", path, datum.segment, "a symmetric opposite segment");
    }
    const group: Set<number> = slots.get(datum.parent) ?? new Set<number>();
    if (
      !Number.isSafeInteger(datum.slot) ||
      datum.slot < 0 ||
      group.has(datum.slot)
    )
      return humanResultFailure("Invalid source slot.", path, datum.slot, "a distinct nonnegative slot per parent");
    group.add(datum.slot);
    slots.set(datum.parent, group);
    const domain: IHumanAnatomicalDatum["domain"] = structuredClone(
      datum.domain,
    );
    if (domain.type === "loft") {
      const turn: number = Math.abs(domain.phase[1] - domain.phase[0]);
      if (
        !(domain.station[0] < domain.station[1] &&
        turn > 0 &&
        turn <= 2 * Math.PI)
      )
        return humanResultFailure("Invalid source chart.", path, datum.label, "increasing stations and up to one turn");
      Object.freeze(domain.station);
      Object.freeze(domain.phase);
    } else Object.freeze(domain.local);
    Object.freeze(domain);
    let base: IAutoMovieHumanSegmentFrame | undefined = direct.get(
      datum.segment,
    );
    if (base === undefined) {
      const input: IAutoMovieHumanSegmentFrame | undefined = frames.get(
        datum.segment,
      );
      if (input === undefined)
        return humanResultFailure("Missing clinical segment.", path, datum.segment, "an attached rest frame");
      base = structuredClone(input);
      direct.set(datum.segment, base);
    }
    const captured: IAutoMovieHumanSegmentFrame = base;
    const frame: IAutoMovieHumanSegmentFrame = datum.mirror
      ? (reflected.get(datum.segment) ?? humanSegmentFrameMirror(base))
      : base;
    if (datum.mirror) reflected.set(datum.segment, frame);
    sources.push(Object.freeze({
      ...datum,
      ordinal,
      domain,
      ancestor,
      toParent: (local: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
        // Both clinical frames are already in the figure basis. Apply the
        // inverse parent after the child, without chaining rounded matrices.
        const point = humanSegmentFrameToWorld(frame, local);
        return ancestor === null ? point : ancestor.local(point);
      },
      matches: (input: IAutoMovieHumanSegmentFrame): boolean =>
        captured.origin.every((x: number, i: number): boolean => x === input.origin[i]) &&
        captured.axes.every((axis: AutoMovieVector3Tuple, i: number): boolean =>
          axis.every((x: number, j: number): boolean => x === input.axes[i]![j]),
        ),
      figure: (local: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        humanSegmentFrameToWorld(frame, local),
      local: (figure: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        humanSegmentFrameToLocal(frame, figure),
    }));
  }
  return { success: true, value: Object.freeze(sources) };
}
