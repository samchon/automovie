import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkLegCapsulesPair } from "./IWalkLegCapsulesPair";
import { type IWalkLegCapsulesPrepared } from "./IWalkLegCapsulesPrepared";
import { type IWalkLegCapsulesReadable } from "./IWalkLegCapsulesReadable";
import { type IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";
import { prepareWalkLegBindingInside } from "./prepareWalkLegBindingInside";
import { prepareWalkLegBindingRelative } from "./prepareWalkLegBindingRelative";
import { prepareWalkLegCapsulesApart } from "./prepareWalkLegCapsulesApart";
import { prepareWalkLegCapsulesBones } from "./prepareWalkLegCapsulesBones";
import { prepareWalkLegCapsulesToes } from "./prepareWalkLegCapsulesToes";

/*
 * How far two legs of one body pass into each other, read as the tangle audit
 * reads them: each leg posed as the posture shows it (its hip, knee and ankle
 * and its thigh's and shank's rotations, `HumanLegChain`, and its foot's
 * rotation), and the deepest probe of either leg's thigh, shank, foot or toes
 * in a segment of the other beyond the probe's own reference depth there
 * (`AutoMovieMotionHumanAuditTangleModel.excess`). A planner that keeps it
 * within the audit's give (`AutoMovieEngineFilmTolerance.SELF`) keeps
 * two legs that cross, as a sideways recovery's do, clear of each other where
 * the audit would find them run through each other.
 */

/**
 * How far two legs pass into each other beyond what the body's reference
 * postures already share: the deepest probe of a segment of either in a
 * segment of the other less its reference depth there, as the tangle audit
 * reads every pair.
 * Parameter prepared: The body's leg-collider preparation (`prepare`).
 * Returns: Metres, by one leg and the other leg; zero where no probe lies deeper
 * than its reference.
 */
export function prepareWalkLegClearanceExcess(
  prepared: IWalkLegCapsulesPrepared,
): (
  one: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  other: IAutoMovieMotionHumanWalkLegClearance.ILeg,
) => number {
  const m: IAutoMovieMotionHumanAuditTangleModel.IModel = prepared.model;
  const toesOf: ReturnType<typeof prepareWalkLegCapsulesToes> =
    prepareWalkLegCapsulesToes(prepared);
  const bonesOf: ReturnType<typeof prepareWalkLegCapsulesBones> =
    prepareWalkLegCapsulesBones(prepared);

  // Each segment's capsule as posed: along the thigh's or the shank's line
  // from its joint, and carried rigidly with the foot for the foot and the
  // toes.
  function axes(leg: IAutoMovieMotionHumanWalkLegClearance.ILeg): IAxis[] {
    const [thigh, shank, foot, toes] = (
      leg.side === "left" ? prepared.left : prepared.right
    ).segments;
    function lined(
      segment: IWalkLegCapsulesSegment,
      place: number,
      joint: IAutoMovieVector3,
      end: IAutoMovieVector3,
    ): IAxis {
      const { lo, hi } = segment.capsule!;
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(end, joint),
      );
      return {
        segment,
        place,
        from: AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineVector3.scale(along, lo),
        ),
        to: AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineVector3.scale(along, hi),
        ),
      };
    }
    function rigid(
      segment: IWalkLegCapsulesSegment,
      place: number,
      joint: IAutoMovieVector3,
    ): IAxis {
      const { from, to } = segment.capsule!;
      return {
        segment,
        place,
        from: AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineQuaternion.rotateVector(leg.rotation, from),
        ),
        to: AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineQuaternion.rotateVector(leg.rotation, to),
        ),
      };
    }
    return [
      lined(thigh!, 0, leg.hip, leg.knee),
      lined(shank!, 1, leg.knee, leg.ankle),
      rigid(foot!, 2, leg.ankle),
      rigid(toes!, 3, toesOf(leg)),
    ];
  }

  // A leg's placed segments and their shapes' depths, in its segments' order,
  // of the segments that meet the other leg.
  function placed(
    leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
    requested: readonly boolean[],
  ): (IPlaced | undefined)[] {
    const bones: ReturnType<typeof bonesOf> = bonesOf(leg, {
      thigh: requested[0]!,
      shank: requested[1]!,
      foot: requested[2]!,
      toes: requested[3]!,
    });
    return (
      leg.side === "left" ? prepared.left : prepared.right
    ).segments.map(
      (
        segment: IWalkLegCapsulesSegment,
        place: number,
      ): IPlaced | undefined => {
        if (!requested[place]!) return undefined;
        const at: IAutoMovieMotionHumanColliders.IPlaced =
          segment.placed(bones).at(-1)!;
        return { at, depths: at.shapes.map(prepareWalkLegBindingInside) };
      },
    );
  }
  return (one, other) => {

  // A probe whose reference depth is unbounded, a corner of two colliders
  // that share one volume by their build, is set aside by the audit
  // (`AutoMovieMotionHumanAuditTangleModel.reference`): only the others are
  // read. A segment's collider and its probes lie inside its capsule, the
  // points of a thigh's or a shank's bone axis on its capsule's axis, so
  // the probes of one segment the audit reads can lie in another's collider
  // only where the first's capsule, or its axis where only points of a
  // thigh's or a shank's bone axis are read, comes within the second's
  // capsule's radius of its axis.
    const left: boolean = one.side === "left";
    const second: readonly IAxis[] = axes(other);
    const grid: readonly (readonly IMeeting[])[][] = axes(one).map((a: IAxis) => {
    const apart: (
      otherFrom: IAutoMovieVector3,
      otherTo: IAutoMovieVector3,
    ) => number = prepareWalkLegCapsulesApart(a.from, a.to);
    return second.map((b: IAxis): IMeeting[] => {
      const meeting: IMeeting[] = [];
      const gap: number = apart(b.from, b.to);
      const pair: IWalkLegCapsulesPair = left
        ? prepared.pairs[a.place]![b.place]!
        : prepared.pairs[b.place]![a.place]!;
      function meet(
        x: IAxis,
        y: IAxis,
        readable: IWalkLegCapsulesReadable,
        forward: boolean,
      ): void {
        if (
          readable.probes.length > 0 &&
          gap <
            (readable.surface || !x.segment.capsule!.line
              ? x.segment.capsule!.radius
              : 0) +
              y.segment.capsule!.radius
        )
          meeting.push({ one: a, other: b, forward, readable });
      }
      meet(a, b, (left ? pair.left : pair.right)!, true);
      meet(b, a, (left ? pair.right : pair.left)!, false);
      return meeting;
    });
  });
    const meeting: readonly IMeeting[] = grid.flat(2);
    if (meeting.length === 0) return 0;

  // Each meeting pair read as the audit reads it: every readable probe of
  // the first segment in each convex hull of the second, its depth the
  // least of its distances inside the hull's face planes, less its
  // reference; the deepest is kept.
    const ones: readonly (IPlaced | undefined)[] = placed(
      one,
      grid.map((row: readonly (readonly IMeeting[])[]): boolean =>
        row.some((met: readonly IMeeting[]): boolean => met.length > 0),
      ),
    );
    const others: readonly (IPlaced | undefined)[] = placed(
    other,
    second.map(({ place }: IAxis): boolean =>
      grid.some(
        (row: readonly (readonly IMeeting[])[]): boolean =>
          row[place]!.length > 0,
      ),
    ),
  );
    let worst: number = 0;
    for (const { one: near, other: far, forward, readable: pair } of meeting) {
      const at: IPlaced = ones[near.place]!;
      const opposite: IPlaced = others[far.place]!;
      const a: IPlaced = forward ? at : opposite;
      const b: IPlaced = forward ? opposite : at;
      const relative: (probe: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareWalkLegBindingRelative(a.at, b.at);

    // A probe outside the bounding sphere of the second segment's corners
    // lies outside every hull of it.
      const sphere: IAutoMovieMotionHumanAuditTangleModel.IPart =
      m.parts[(forward ? far : near).segment.part!]!;
      for (let k: number = 0; k < pair.probes.length; k++) {
        const local: IAutoMovieVector3 = relative(pair.probes[k]!);
        if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(local, sphere.centre),
        ) >= sphere.radius
      )
        continue;
        for (const inside of b.depths) {
          const depth: number = inside(
            local,
            Math.max(0, worst + pair.references[k]!),
          );
          if (depth > 0 && depth - pair.references[k]! > worst)
          worst = depth - pair.references[k]!;
        }
      }
    }
    return worst;
  };
}

/**
 * A segment's capsule axis as posed, with the segment's place in its leg.
 */
interface IAxis {
  segment: IWalkLegCapsulesSegment;
  place: number;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}

/**
 * A segment of one leg near one of the other, with the probes read between
 * them: the first's in the second's where `forward`, the second's in the
 * first's where not.
 */
interface IMeeting {
  one: IAxis;
  other: IAxis;
  forward: boolean;
  readable: IWalkLegCapsulesReadable;
}

/**
 * A placed segment and its shapes' depths.
 */
interface IPlaced {
  at: IAutoMovieMotionHumanColliders.IPlaced;
  depths: ((local: IAutoMovieVector3, floor: number) => number)[];
}
