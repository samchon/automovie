import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { followedBody } from "../contact-resting/followedBody";
import { standCurve } from "../curve-writing/standCurve";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { WORLD } from "../frame-moving/WORLD";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { movesFrame } from "../frame-owners/movesFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { addressKey } from "../staging-reading/addressKey";
import type { IAskedDirection } from "../target-solving/IAskedDirection";
import { askDirections } from "../target-solving/askDirections";
import type { ILooseRun } from "./ILooseRun";
import type { endsOfLoose } from "./endsOfLoose";

/**
 * Write the relations that hold something loose as its simulation takes them.
 *
 * A direction that keeps a value, or whose value the engine chooses, has the one with which the
 * relation begins. Every such begin has to be the begin of the asked time.
 *
 * The first frame gives the axes. The place at which something stands goes into that end, so that its pull
 * acts there. Turns, bounds and what changes over time are numbers of the hold itself.
 *
 * A place that is stated along a cord has no axes. So a hold there keeps the place, and the turn only where
 * the relation itself asks for it, which the simulation then tells.
 *
 * @param props.moves Whether a part moves by itself.
 * @param props.place Places a frame at the begin of the asked time.
 * @param props.kept What relations keep that began before.
 * @param props.ends Writes the ends, and tells of one that cannot be followed.
 */
export function holdsOfLoose(props: {
  readonly timed: ITimed;
  readonly interval: IAutoMovieMotionInterval;
  readonly moves: (part: IPart) => boolean;
  readonly place: (
    frame: IAutoMovieResolvedFrame,
  ) => IAutoMovieRigidTransform | null;
  readonly kept: readonly ILooseRun.IKept[];
  readonly ends: Pick<ReturnType<typeof endsOfLoose>, "write">;
}): IHolds {
  const { timed, interval, moves, place } = props;
  const { staging, schedule: { seconds } } = timed;
  const holds: { readonly key: string; readonly hold: IHold }[] = [];
  const kept: ILooseRun.IKept[] = [...props.kept];

  for (const [statement, resolved] of staging.statements.entries()) {
    const { statement: relation, address } = resolved;
    if (relation.type !== "relation" || relation.meet !== "frames") continue;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      statement,
    );
    if (
      !(during.start <=
      during.end) ||
      during.end < interval.start ||
      interval.end < during.start
    )
      continue;
    // Only in a time without a length does something hold that touches it at one second.
    if (
      interval.start < interval.end &&
      (during.end === interval.start ||
      during.start === interval.end ||
      during.start === during.end)
    )
      continue;
    const [a, b] = resolved.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
    if (![a, b].some((frame) => movesFrame(staging, frame, moves))) continue;
    const follow = followedBody(timed, statement);
    if (follow !== null && !movesFrame(staging, follow.follower, moves)) continue;
    const key: string = addressKey(address);

    let six: Float64Array | undefined;
    if (
      Object.values(relation.hold ?? {}).some(
        (one) => one.type === "kept" || one.type === "rested",
      )
    ) {
      six = kept.find((one) => one.key === key)?.six;
      if (six === undefined) {
        const [from, to] = [place(a), place(b)];
        if (from === null || to === null) {
          timed.passes.tell(
            stagingFinding({
              kind: "missing",
              segments: ["statements", statement, "hold"],
              value: interval.start,
              expected: "Both frames at the start of the hold",
              reason: "The starting separation is unknown, so this hold cannot be placed.",
              fix: "Place both ends when the hold begins or state their separation.",
            }),
          );
          continue;
        }
        six = directionsBetween(from, to);
        kept.push({ key, six });
      }
    }
    const asked: readonly IAskedDirection[] = askDirections(
      staging,
      seconds,
      statement,
      () => six!,
    );
    if (asked.length === 0) continue;
    /** Where the second frame stands in the first one, by the numbers that never change. */
    const stood: number[] = [0, 0, 0];
    const directions: number[] = [];
    const rows: AutoMoviePhysicsLooseSimulation.IRow[] = [];
    for (const { axis, still, least, most } of asked) {
      if (still === null) rows.push({ axis, least, most });
      else if (axis > 2) {
        const stands: IAutoMovieStagedCurve = standCurve(
          "scalar",
          [still],
          during,
        );
        rows.push({ axis, least: stands, most: stands });
      } else {
        stood[axis] = still;
        directions.push(...[0, 1, 2].map((other) => (other === axis ? 1 : 0)));
      }
    }
    const within: IAutoMovieRigidTransform = frameFromDirections([
      stood[0]!,
      stood[1]!,
      stood[2]!,
      0,
      0,
      0,
    ]);

    const [alongA, alongB] = [
      along(statement, a, during),
      along(statement, b, during),
    ];
    // The simulation reads the directions in the axes of its second end.
    const ends: readonly [IEnd | null, IEnd | null] = [
      (alongA === null ? alongB : null) ??
        props.ends.write(statement, ["b"], b, WORLD.at),
      alongA ?? props.ends.write(statement, ["a"], a, within),
    ];
    const isAlong: boolean = alongA !== null || alongB !== null;
    if (ends[0] === null || ends[1] === null) continue;

    const pulls: readonly number[] = [a, b].flatMap((frame) => {
      if (frame.type === "derived" || frame.body === -1 || frame.site === -1)
        return [];
      const { pull } = staging.bodies[frame.body]!.rig.rig.sites![frame.site]!;
      return pull === undefined ? [] : [pull];
    });
    holds.push({
      key,
      hold: {
        statement,
        during,
        a: ends[0],
        b: ends[1],
        directions: Float64Array.from(directions),
        turns: false,
        rows: isAlong
          ? rows.filter(
              ({ axis }) => axis < 3 || relation.hold?.[Reading.DIRECTION_NAMES[axis]!] !== undefined,
            )
          : rows,
        breaks: pulls.length === 0 ? null : Math.min(...pulls),
        ...(relation.closes === undefined ? {} : { closes: relation.closes }),
      },
    });
  }
  return { holds, kept };

  /** The place along a cord that a relation names on a frame, or `null` when it names none there. */
  function along(
    number: number,
    frame: IAutoMovieResolvedFrame,
    { start, end }: IAutoMovieMotionInterval,
  ): IEnd | null {
    const { statement: relation, moments } = staging.statements[number]!;
    if (
      relation.type !== "relation" ||
      relation.cord === undefined ||
      frame.type !== "loose"
    )
      return null;
    const { body, site } = frame;
    const { rig } = staging.bodies[body]!;
    const part: number = rig.sites[site]!.loose;
    if (
      rig.rig.loose?.[part]?.type !== "cord" ||
      !moves({ body, link: null, loose: part })
    )
      return null;
    const { at: scalar } = relation.cord;
    const at: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write({
      scalar,
      // The moments of its keys are the last ones of a relation.
      seconds:
        typeof scalar === "number"
          ? []
          : Array.from(
              moments.subarray(moments.length - scalar.keys.length),
              (moment) => seconds[moment]!,
            ),
      interval: { start, end: start < end ? end : start + 1 },
    });
    return at === null ? null : { type: "along", body, part, at };
  }
}
type IHold = AutoMoviePhysicsLooseSimulation.IHold;
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** What holds loose things over some seconds. */
interface IHolds {
  /** The holds, each with the key of its relation, which another reading knows too. */
  readonly holds: readonly { readonly key: string; readonly hold: IHold }[];

  /** What the relations keep that began so far. */
  readonly kept: readonly ILooseRun.IKept[];
}
