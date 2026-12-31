import {
  type IAutoMovieContourLoft64,
  type IAutoMovieGeometryError,
  type IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieAdmitContourEvents64 } from "../../../geometry/curve/IAutoMovieAdmitContourEvents64";
import type {
  IAutoMoviePrepareContourDocument64Document,
} from "../../../geometry/curve/IAutoMoviePrepareContourDocument64Document";
import type {
  IAutoMoviePrepareContourDocument64Observation,
} from "../../../geometry/curve/IAutoMoviePrepareContourDocument64Observation";
import type {
  IAutoMoviePrepareContourDocument64Slice,
} from "../../../geometry/curve/IAutoMoviePrepareContourDocument64Slice";
import type {
  IAutoMoviePreparedContourEvent64,
} from "../../../geometry/curve/IAutoMoviePreparedContourEvent64";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { clone } from "../engineCurveMath64/clone";
import { admitContourBrackets64 } from "./admitContourBrackets64";
import { admitContourEvents64 } from "./admitContourEvents64";

/**
 * Admit saved contour events and build the local section document.
 *
 * A refused interval keeps the document with the failure. Without a usable
 * document the value is `null`.
 */
export function prepareContourDocument64(
  input: IAutoMovieContourLoft64,
): IAutoMovieResult<
  IAutoMoviePrepareContourDocument64Document,
  IAutoMovieGeometryError,
  IAutoMoviePrepareContourDocument64Document | null
> {
  if (input.chordToleranceMm <= 0)
    return refuseGeometry("surface", "Positive physical curve chord tolerance required", {
      path: "$input.chordToleranceMm",
      value: input.chordToleranceMm,
    });
  const sectionCount: number = input.sections.length;
  const sections: Map<number, IAutoMovieContourLoft64.ISection> = new Map();
  const sectionCoords: Float64Array = new Float64Array(sectionCount);
  for (let index: number = 0; index < sectionCount; ++index) {
    const section: IAutoMovieContourLoft64.ISection = input.sections[index]!;
    const coord: number = section.coordinateMm;
    if (index > 0 && coord <= sectionCoords[index - 1]!)
      return refuseGeometry("surface", "Increasing section coordinates required", {
        path: `$input.sections[${index}].coordinateMm`,
        value: coord,
      });
    sectionCoords[index] = coord;
    sections.set(coord, section);
  }
  const admitted: ReturnType<typeof admitContourEvents64> =
    admitContourEvents64(input, sections);
  if (!admitted.success) return admitted;
  const admittedEvents: IAutoMovieAdmitContourEvents64.IResult = admitted.value;
  const events: IAutoMovieContourLoft64.IEvent[] = admittedEvents.events;
  // Index supported event coordinates once for O(1) empty-section filtering.
  const supportedEventCoords: Set<number> = new Set();
  for (let i: number = 0; i < events.length; ++i)
    if (admittedEvents.unsupported[i] === undefined)
      supportedEventCoords.add(events[i]!.coordinateMm);

  const slices: IAutoMoviePrepareContourDocument64Slice[] = [];
  for (let index: number = 0; index < sectionCount; ++index) {
    const section: IAutoMovieContourLoft64.ISection = input.sections[index]!;
    const coord: number = sectionCoords[index]!;
    if (section.loops.length === 0 && supportedEventCoords.has(coord))
      continue;
    slices.push({
      y: coord,
      loops: section.loops.map(
        (
          loop: IAutoMovieContourLoft64.ISection["loops"][number],
        ): IAutoMoviePrepareContourDocument64Observation => ({
          curve: loop.curve,
          winding: loop.winding,
        }),
      ),
    });
  }
  const document: IAutoMoviePrepareContourDocument64Document = {
    declaredEvents: events,
    slices,
    events: events.map(
      (
        event: IAutoMovieContourLoft64.IEvent,
        i: number,
      ): IAutoMoviePreparedContourEvent64 => ({
        y: event.coordinateMm,
        y0: event.beforeMm,
        y1: event.afterMm,
        point: event.terminal === null ? null : clone(event.terminal),
        below: event.before.map(
          (loop: number): IAutoMoviePreparedContourEvent64.IIncident => ({
            loop,
            winding: sections.get(event.beforeMm)!.loops[loop]!.winding,
          }),
        ),
        above: event.after.map(
          (loop: number): IAutoMoviePreparedContourEvent64.IIncident => ({
            loop,
            winding: sections.get(event.afterMm)!.loops[loop]!.winding,
          }),
        ),
        lowerLinkComponents: event.kind === "minimum" ? 0 : 1,
        upperLinkComponents: event.kind === "maximum" ? 0 : 1,
        manifoldLink: event.regular,
        equalHeightNeighbour: !event.regular,
        ...(admittedEvents.unsupported[i] === undefined
          ? {}
          : { unsupported: admittedEvents.unsupported[i] }),
      }),
    ),
  };
  const brackets: ReturnType<typeof admitContourBrackets64> =
    admitContourBrackets64(
      document.slices,
      input.intervals,
      input.events,
      admittedEvents.unsupported,
    );
  if (brackets.value !== null) document.intervalSlabs = brackets.value;
  if (!brackets.success)
    return { ...brackets, value: brackets.value === null ? null : document };
  return { success: true, value: document };
}
