import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IContactTurn } from "./IContactTurn";
import type { IGoalContext } from "./IGoalContext";
import type { IJoinedHand } from "./IJoinedHand";
import { contactTurn } from "./contactTurn";
import { descendByCompass } from "./descendByCompass";
import { limbFitMiss } from "./limbFitMiss";
import { rotateSwivelPole } from "./rotateSwivelPole";

/** One surface lies on another with the normals opposed and the tangents alike. */
const FACING = { x: 0, y: 0, z: 1, w: 0 } as const;
/** Without a word on it, joined surfaces close with their tangents alike or across, never opposed. */
const CLOSING: IContactTurn = {
  axis: { x: 0, y: 1, z: 0 },
  from: -90,
  to: 90,
  bias: 0,
};
/** Joined surfaces may face any way together. */
const ANY = [-180, 180] as const;

/**
 * Turn two joined hands so that both limbs stay within their ranges.
 *
 * Nothing declares which way joined surfaces face in the world, so both turn
 * together as far as the limbs ask. The turn of one on the other is found where
 * they close and kept, unless the touch leaves it free. Each named instant and
 * each middle between two is one key. A key starts from the one before it, so
 * hands that fit stay as they are.
 *
 * @param hands The leading hand first.
 * @param place Where the leading surface is and which way it faces of itself.
 * @returns The frames of both hands at an instant, the leading one first.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold.freedom`
 */
export function prepareJoinedTurns(
  context: IGoalContext,
  hands: readonly [IJoinedHand, IJoinedHand],
  place: (instant: Reader.IInstant) => Result<Frame>,
): Result<(instant: Reader.IInstant) => Result<readonly [Frame, Frame]>> {
  const [first, second] = hands;
  const turns: IContactTurn[] = [];
  for (const [index, { hold, row }] of second.holds.entries()) {
    const freedom = hold.freedom ?? first.holds[index]!.hold.freedom;
    const turn: IContactTurn | null = freedom ? contactTurn(freedom) : CLOSING;
    if (!turn) return motionFailure("motion.link", "service", freedom!.type,
      "a turn about a declared line within ordered bounds", "The contact freedom needs another law.",
      [row.action, "holds", hold.on.site, "freedom"]);
    turns.push(turn);
  }
  const mounts = hands.map(({ surface }) => Rigid.prepareParent(surface));

  /** The two hands at a place, turned by a key. */
  function lay(
    frame: Frame,
    [x = 0, y = 0, z = 0, turn = 0]: readonly number[],
    axis: Vector,
  ): readonly [Frame, Frame] {
    const way: Vector = { x, y, z };
    const angle: number = V.length(way);
    const rotation = angle > 0
      ? Q.multiply(
          frame.rotation,
          Q.prepareAxisAngle(V.scale(way, 1 / angle))(angle),
        )
      : frame.rotation;
    return [
      mounts[0]!({ position: frame.position, rotation }),
      mounts[1]!({
        position: frame.position,
        rotation: Q.multiply(
          rotation,
          Q.multiply(FACING, Q.prepareAxisAngle(axis)(turn)),
        ),
      }),
    ];
  }

  // ---- the instants to solve
  const bounds = hands.map(({ holds }) => ({
    from: holds[0]!.arrival,
    to: Math.min(holds.at(-1)!.departure, holds[0]!.row.interval.end),
  }));
  const from: number = Math.min(...bounds.map((bound) => bound.from));
  const to: number = Math.max(...bounds.map((bound) => bound.to));
  const named = new Set<number>([from, to]);
  for (const { holds } of hands) for (
    const { row, arrival, departure } of
    holds
  )
    for (
      const time of
      [arrival, departure, ...row.instants.map((
      { filmSecond },
    ) => filmSecond)]
    )
      if (time > from && time < to) named.add(time);
  const times: number[] = [...named].sort((a, b) => a - b).flatMap(
    (time, index, all) => index ? [(all[index - 1]! + time) / 2, time] : [time],
  );

  /** The touch that an instant belongs to. The hands are apart between two of them. */
  function touching(
    time: number,
  ): { readonly index: number; readonly apart: boolean } {
    let index: number = 0;
    while (
      index + 1 < first.holds.length &&
      hands.some(({ holds }) => holds[index + 1]!.arrival <= time)
    )
      ++index;
    return {
      index,
      apart: hands.every(({ holds }) => holds[index]!.departure < time),
    };
  }

  const keys: IKey[] = [];
  for (const time of times) {
    const instant: Reader.IInstant = time === to && to > from
      ? { filmSecond: time, side: "left" }
      : { filmSecond: time };
    const frame = place(instant);
    if (!frame.success) return frame;
    const { index, apart } = touching(time);
    const turn: IContactTurn = turns[index]!;
    const before: IKey | undefined = keys.at(-1);
    const free: boolean = !before ||
      apart ||
      (second.holds[index]!.hold.freedom ??
      first.holds[index]!.hold.freedom) !== undefined;
    const seed: readonly number[] = before
      ? [
          ...before.angles.slice(0, 3),
          free
            ? Math.min(Math.max(before.angles[3]!, turn.from), turn.to)
            : before.angles[3]!,
        ]
      : [0, 0, 0, turn.bias];
    const costs: ((frames: readonly [Frame, Frame]) => number)[] = [];
    for (const [side, { fit, holds, surface }] of hands.entries()) {
      if (time < bounds[side]!.from || time > bounds[side]!.to) continue;
      const { row, side: limb, partner } = holds[0]!;
      const owner = context.base(row.performer, instant);
      const bones = owner?.bones;
      const pose = owner?.motion?.pose ??
        { skeleton: context.rigs.get(row.performer)?.skeleton?.id ?? "", root: null, joints: [] };
      if (!owner || !bones) return motionFailure("motion.link", "reference", partner, "two posed performers",
        "A linked body has no pose.", [row.action]);
      costs.push((frames) => {
        const { position, rotation } = frames[side]!;
        const bend: Vector | undefined = rotateSwivelPole(
          owner,
          limb,
          position,
          0,
        );
        return bend
          ? limbFitMiss(
              fit(
                owner.root,
                pose,
                bones,
                {
                  point: position,
                  rotation,
                  bend,
                  contact: surface.position,
                  reach: "exact",
                },
                row.action,
              ),
            )
          : Infinity;
      });
    }
    const cost = (angles: readonly number[]): number => {
      const frames = lay(frame.value, angles, turn.axis);
      return costs.reduce((sum, miss) => sum + miss(frames), 0);
    };
    const spans = [
      ANY,
      ANY,
      ANY,
      free ? [turn.from, turn.to] as const : [seed[3]!, seed[3]!] as const,
    ];
    let found = descendByCompass(seed, spans, cost);
    // The way the hands face of themselves may fit where the last key leads nowhere.
    if (found.cost > 0 && before)
      found = descendByCompass([0, 0, 0, seed[3]!], spans, cost);
    if (found.cost > 0) {
      const { row, hold, partner } = first.holds[index]!;
      // @todo Joined hands that no lean on standing feet brings together need the
      //   bodies to step or to turn: a common solve of two bodies joined by a touch.
      return motionFailure(
        "motion.link",
        "reach",
        partner,
        "a place and an attitude of the joined hands that both arms reach",
        "No way for the joined hands to face keeps both arms within their reach and ranges.",
        [row.action, "holds", hold.on.site],
        {
          termination: "exhausted",
          witness: {
            filmSecond: time,
            task: `joinedHands:${first.holds[0]!.side}`,
          },
        },
      );
    }
    keys.push({ time, angles: found.angles });
  }

  return { success: true, value: (instant) => {
    const frame = place(instant);
    if (!frame.success) return frame;
    const time: number = instant.filmSecond;
    let low: number = 0;
    let high: number = keys.length;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (keys[middle]!.time <= time) low = middle + 1;
      else high = middle;
    }
    const before: IKey = keys[Math.max(0, low - 1)]!;
    const after: IKey = keys[low] ?? before;
    const share: number = after.time > before.time ? Math.max(0, (time - before.time) / (after.time - before.time)) : 0;
    return { success: true, value: lay(frame.value,
      before.angles.map((angle, index) => angle + (after.angles[index]! - angle) * share),
      turns[touching(time).index]!.axis) };
  } };
}

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

/** Three angles that turn both surfaces together, and the turn of one on the other. */
interface IKey {
  readonly time: number;
  readonly angles: readonly number[];
}
