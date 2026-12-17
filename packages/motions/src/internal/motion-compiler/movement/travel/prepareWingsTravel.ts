import {
  AutoMovieCoreMotionCycle,
  AutoMovieCoreMotionWing,
} from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJoint,
  IAutoMovieMotionCycle,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTravelWings,
  IAutoMovieResult,
} from "@automovie/interface";

import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

/**
 * Beat a pair of wings, or hold them spread.
 *
 * `AutoMovieCoreMotionWing` carries the harmonic stroke (Nabawy and Crowther
 * 2014), Pennycuick's beat rate (1990) and the intermittent flight of Tobalske
 * (2007).
 *
 * @param travel The wings.
 * @param path Where the movement declares them.
 * @param rig The moved entity's joints.
 * @param span The film seconds of the stroke; the wings hold outside.
 * @returns The hinges' moves and, for a steady beat, the `wingbeat` cycle, or
 *   the finding of the stroke or of a hinge that cannot take it.
 */
export function prepareWingsTravel(
  travel: IAutoMovieMotionTravelWings,
  path: string,
  rig: IMovementRig,
  span: IAutoMovieMotionInterval,
): MovementResult<IMovementTravel> {
  const { mode, shoulders, folds, duty, amplitude }: IAutoMovieMotionTravelWings = travel;
  const intermittent: boolean = mode === "flapBound" || mode === "flapGlide";
  const wing: ReturnType<typeof AutoMovieCoreMotionWing.prepare> =
    locateMovementFindings(
      AutoMovieCoreMotionWing.prepare({
        mass: travel.mass,
        span: travel.span,
        area: travel.area,
        mode,
        amplitude,
        // An intermittent stroke without its share reaches the kernel's refusal.
        duty: intermittent ? (duty ?? Number.NaN) : 1,
        ...(travel.frequency === undefined ? {} : { frequency: travel.frequency }),
        ...(travel.gravity === undefined ? {} : { gravity: travel.gravity }),
        ...(travel.density === undefined ? {} : { density: travel.density }),
      }),
      path,
      rig.location,
    );
  if (!wing.success) return wing;
  const { at, frequency }: AutoMovieCoreMotionWing.IPrepared = wing.value;
  const local = (t: number): number =>
    Math.max(span.start, Math.min(t, span.end)) - span.start;

  const leaders: Set<string> = new Set();
  for (const { joint } of rig.bones.values())
    if (joint.type !== "fixed" && joint.type !== "spherical") {
      if (joint.coupling !== undefined) leaders.add(joint.coupling.leader);
      if (joint.interlock !== undefined) leaders.add(joint.interlock.by);
    }
  const moves: IMovementMove[] = [];
  const extent: number = frequency === 0 ? 0 : amplitude / 2;
  const channel: "sweep" | "elevation" = mode === "hover" ? "sweep" : "elevation";
  const sign: number = mode === "hover" ? -1 : 1;
  if (shoulders !== undefined)
    for (const side of ["left", "right"] as const) {
      const shoulder: string = shoulders[side];
      const opened: IAutoMovieResult<undefined, MovementError, null> = hinge(
        shoulder,
        `${path}.shoulders.${side}`,
        { min: -extent, max: extent },
        (t: number): number => sign * at(local(t))[channel],
      );
      if (!opened.success) return opened;
      if (mode !== "flapBound") continue;
      const fold: IAutoMovieMotionTravelWings.IFold | undefined = folds?.[side];
      const place: string = `${path}.folds.${side}`;
      if (
        fold === undefined ||
        fold.folded === 0 ||
        Math.abs(fold.folded) > 180 ||
        !under(fold.link, shoulder)
      )
        return refuseMovement(
          {
            kind: "topology",
            path: place,
            value: fold,
            expected:
              "a hinge under the shoulder with a nonzero tucked travel within 180 degrees",
            reason: "A bounding wing tucks between its beats.",
            fix: "Name the outboard hinge and how far it folds.",
            location: rig.location,
          },
          null,
        );
      const { link, folded }: IAutoMovieMotionTravelWings.IFold = fold;
      const tucked: IAutoMovieResult<undefined, MovementError, null> = hinge(
        link,
        place,
        { min: Math.min(0, folded), max: Math.max(0, folded) },
        (t: number): number => at(local(t)).fold * folded,
      );
      if (!tucked.success) return tucked;
    }

  const cycles: IAutoMovieMotionCycle[] = [];
  if (frequency > 0 && !intermittent && span.end > span.start) {
    const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
      locateMovementFindings(
        AutoMovieCoreMotionCycle.prepareFromTime({
          name: "wingbeat",
          start: span.start,
          ...(span.end === Infinity ? {} : { end: span.end }),
          frequency,
        }),
        path,
        rig.location,
      );
    if (!cycle.success) return cycle;
    cycles.push(cycle.value);
  }
  return { ...wing, value: { span, moves, cycles } };

  /** Admit one independent hinge for its whole stroke. */
  function hinge(
    link: string,
    place: string,
    range: IAutoMovieAngleRange,
    read: (t: number) => number,
  ): IAutoMovieResult<undefined, MovementError, null> {
    const joint = rig.joint(link, ["revolute"], place, true);
    if (!joint.success) return joint;
    const { min, max } = (
      joint.value as Extract<IAutoMovieJoint, { type: "revolute" }>
    ).limit;
    const shared: boolean =
      leaders.has(link) || moves.some((move): boolean => move.link === link);
    if (shared || rig.bones.get(link)!.parent === null)
      return refuseMovement(
        {
          kind: "topology",
          path: place,
          value: link,
          expected: "a hinge of its own that no other joint follows",
          reason: `${link} moves more than this wing.`,
          fix: "Name a separate hinge of the wing.",
          location: rig.location,
        },
        null,
      );
    if (range.min < min || range.max > max)
      return refuseMovement(
        {
          kind: "rom",
          path: place,
          value: range.min < min ? range.min : range.max,
          feasible: { kind: "range", minimum: min, maximum: max, unit: "deg" },
          expected: "a stroke within the hinge's range",
          reason: `The stroke leaves the range of ${link}.`,
          fix: "Narrow the stroke or widen the hinge.",
          location: rig.location,
        },
        null,
      );
    moves.push({
      link,
      path: place,
      ...settled(),
      at: read,
      reach: prepareMovementReach.within(read, range),
    });
    return { success: true, value: undefined };
  }

  function settled(): Pick<IMovementMove, "start" | "end" | "settled"> {
    return { start: span.start, end: span.end, settled: span.end };
  }

  function under(link: string, shoulder: string): boolean {
    let above: string | null | undefined = rig.bones.get(link)?.parent;
    while (above !== null && above !== undefined && above !== shoulder)
      above = rig.bones.get(above)?.parent;
    return above === shoulder;
  }
}
