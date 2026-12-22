import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { ILimbHold } from "./ILimbHold";
import type { IStanceLive } from "./IStanceLive";
import { footBend } from "./footBend";
import { leaveHold } from "./leaveHold";

/** What a limb does over one interval. */
interface IWay {
  start: number;
  end: number;
  read: (live: IStanceLive) => IAutoMovieHumanLimbGoal;
}

/**
 * Lead one limb through its holds.
 *
 * It keeps a hold exactly. From one hold to the next it follows `carry`. Where
 * `carry` gives no way, it goes over into the posture until the first knot and
 * comes from the posture after the last one. Between them it has no goal.
 *
 * @param props.holds Ordered by their start and never overlapping.
 * @param props.knots The seconds at which the postures change, ascending.
 * @param props.driven Whether another law moves the limb outside its holds.
 * @param props.carry The way between two holds, or `undefined` where the posture leads.
 */
export function prepareLimbWays(props: {
  limb: AutoMovieHumanLimb;
  holds: readonly ILimbHold[];
  knots: readonly number[];
  start: number;
  end: number;
  driven: boolean;
  carry: (before: ILimbHold, after: ILimbHold) => ((live: IStanceLive) => IAutoMovieRigidTransform) | undefined;
}): { knots: readonly number[]; read: (live: IStanceLive) => IAutoMovieHumanLimbGoal | undefined } {
  const { limb, holds, knots, start, end, driven, carry } = props;
  const [upper, lower, tip] = BODY_LIMBS[limb];
  const leg: boolean = limb === "leftLeg" || limb === "rightLeg";

  function aim(
    live: IStanceLive, frame: IAutoMovieRigidTransform, hold: Pick<ILimbHold, "turned" | "contact">, bears: boolean,
    posed: number = 0,
  ): IAutoMovieHumanLimbGoal {
    const { root, bones } = live;
    const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(root);
    const base: IAutoMovieVector3 = bones[Index[upper]]!.worldPosition;
    const middle: IAutoMovieVector3 = bones[Index[lower]]!.worldPosition;
    const first: number = V.distance(base, middle);
    const second: number = V.distance(middle, bones[Index[tip]]!.worldPosition);
    // A knee goes ahead of the hip, an elbow behind where the posture has it.
    const bend: IAutoMovieVector3 = leg
      ? footBend(world(base), frame, first, second, world(V.add(base, { x: 0, y: 0, z: first })))
      : world(V.add(middle, { x: 0, y: 0, z: -first }));
    return {
      point: frame.position, bend: posed === 0 ? bend : V.prepareLerp(bend, world(middle))(posed),
      ...(hold.turned && { rotation: frame.rotation }),
      reach: bears ? "exact" : "along", planted: bears, ...(bears && hold.contact && { contact: hold.contact }),
    };
  }
  /** Go between a hold, at `held`, and the posture, at `free`. */
  function part(hold: ILimbHold, held: number, free: number): IWay {
    function read(live: IStanceLive): IAutoMovieHumanLimbGoal {
      const share: number = (live.second - held) / (free - held);
      const from: IAutoMovieRigidTransform = hold.at({ ...live, second: held, left: held < free });
      const posed: IAutoMovieRigidTransform = Rigid.prepareCompose(live.root)(Rigid.bone(live.bones[Index[tip]]!));
      return aim(live, leaveHold(from, posed, share), hold, false, Ease.smootherstep(share));
    }
    return { start: Math.min(held, free), end: Math.max(held, free), read };
  }

  const ways: IWay[] = [];
  for (let k: number = 0; k <= holds.length; ++k) {
    const before: ILimbHold | undefined = holds[k - 1], after: ILimbHold | undefined = holds[k];
    const from: number = before?.end ?? start, to: number = after?.start ?? end;
    if (from < to && !driven && (before || after)) {
      const way: ((live: IStanceLive) => IAutoMovieRigidTransform) | undefined = before && after && carry(before, after);
      const inner: readonly number[] = knots.filter((second: number): boolean => from < second && second < to);
      const middle: number = (from + to) / 2;
      const turned: boolean = before?.turned === true && after?.turned === true;
      if (way) ways.push({ start: from, end: to, read: (live: IStanceLive): IAutoMovieHumanLimbGoal =>
        aim(live, way(live), { turned, contact: null }, false) });
      else {
        if (before) ways.push(part(before, from, inner[0] ?? (after ? middle : to)));
        if (after) ways.push(part(after, to, inner.at(-1) ?? (before ? middle : from)));
      }
    }
    if (after) ways.push({ start: after.start, end: after.end, read: (live: IStanceLive): IAutoMovieHumanLimbGoal =>
      aim(live, after.at(live), after, true) });
  }
  function read(live: IStanceLive): IAutoMovieHumanLimbGoal | undefined {
    const { second, left } = live;
    // Where two meet, the later one has the right limit and the earlier one the left.
    for (let k: number = ways.length - 1; k >= 0; --k) {
      const way: IWay = ways[k]!;
      const point: boolean = way.start === way.end && way.start === second;
      const opened: boolean = way.start < second || (way.start === second && (!left || second === start));
      const open: boolean = second < way.end || (second === way.end && (left || second === end));
      if (point || (opened && open)) return way.read(live);
    }
    return undefined;
  }
  return { read, knots: ways.flatMap((way: IWay): number[] => [way.start, way.end]) };
}
