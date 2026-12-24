import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsLooseGrouping,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { ILooseRequest } from "./ILooseRequest";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { boxesOfBodies } from "./boxesOfBodies";
import { contactsOfLoose } from "./contactsOfLoose";
import { drawnReach } from "./drawnReach";
import { findingsOf } from "./findingsOf";
import { freeSpans } from "./freeSpans";
import { linksBehind } from "./linksBehind";
import { movesFrame } from "./movesFrame";
import { movesIn } from "./movesIn";
import { overlapInTime } from "./overlapInTime";
import { reachOf } from "./reachOf";
import { rigidFrame } from "./rigidFrame";
import { statementInterval } from "./statementInterval";

/**
 * Tell which loose things of a staging are run together, what each run waits for, and what waits
 * for it.
 *
 * It reads the whole life of everything and never an asked second, so the same requests come out
 * for each part of a run. A body that is free and that neither meets nor is pushed by anything is
 * no request, because its flight is a formula.
 *
 * What it leaves out or assumes is told where the runs read it. Here only what the grouping itself
 * finds is told.
 *
 * @param movement The movement as far as it is worked out. Boxes around its ways count.
 */
export function groupLoose(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
): IAutoMovieStagingResult<readonly ILooseRequest[], readonly ILooseRequest[]> {
  const { passes, staging, schedule: { seconds, phases } } = timed;
  const spans: readonly ILooseRequest.IMember[] = freeSpans(timed);
  const parts: readonly ILooseRequest.IMember[] = staging.bodies.flatMap(
    ({ rig, from, to }, body) =>
      (rig.rig.loose ?? []).map((_, loose) => ({
        part: { body, link: null, loose },
        from,
        to,
      })),
  );
  const members: readonly ILooseRequest.IMember[] = [...parts, ...spans];
  if (members.length === 0) return { success: true, value: [] };

  const lifeOf = (
    { from, to }: Pick<ILooseRequest.IMember, "from" | "to">,
  ): IAutoMovieMotionInterval => ({
    start: seconds[from]!,
    end: seconds[to]!,
  });
  const gravity: number = AutoMovieGeometryVector3.length(
    staging.staging.gravity,
  );
  const boxOf = boxesOfBodies(timed, pieces);
  const whole: IAutoMovieMotionInterval = {
    start: phases[0]!.interval.start,
    end: phases.at(-1)!.interval.end,
  };
  const leaders: AutoMoviePhysicsLooseGrouping.ILeader[] = staging.bodies.map((
    { rig },
    body,
  ) => ({
    part: { body, link: null, loose: null },
    // A body without a solid holds something and meets nothing.
    boxes: rig.rig.links.some(({ solids }) => solids.length > 0) ? boxOf(body) : nowhere(whole),
  }));

  /** What a body is over some seconds: free members, and what leads between them. */
  const sidesOfBody = (
    body: number,
    during: IAutoMovieMotionInterval,
  ): readonly IHeldSide[] => {
    const own = [...members.entries()].filter(
      ([, { part }]) => part.body === body && part.loose === null,
    );
    const sides: IHeldSide[] = own
      .map(([member, one]): IHeldSide => ({ during: overlapOf(lifeOf(one), during), to: { type: "member", member } }))
      .filter((side) => side.during.start < side.during.end);
    const borders: readonly number[] = [
      during.start,
      ...sides.flatMap((side) => [side.during.start, side.during.end]),
      during.end,
    ];
    for (let at: number = 0; at < borders.length; at += 2)
      if (borders[at]! < borders[at + 1]! || (sides.length === 0 && at === 0))
        sides.push({ during: { start: borders[at]!, end: borders[at + 1]! }, to: { type: "leader", leader: body, place: boxOf(body) } });
    return sides;
  };
  const sidesOf = (
    frame: IAutoMovieResolvedFrame,
    during: IAutoMovieMotionInterval,
  ): readonly IHeldSide[] => {
    if (frame.type === "loose") {
      const loose: number = staging.bodies[frame.body]!.rig.sites[frame.site]!.loose;
      const member: number = members.findIndex(
        ({ part }) => part.body === frame.body && part.loose === loose,
      );
      return [{ during, to: { type: "member", member } }];
    }
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
    if (rigid !== null && rigid.body !== -1) {
      const { rig } = staging.bodies[rigid.body]!;
      const hung: number = members.findIndex(
        ({ part }) => part.body === rigid.body && part.loose !== null && linksBehind(rig, part.loose).has(rigid.link),
      );
      return hung === -1
        ? sidesOfBody(rigid.body, during)
        : [{ during, to: { type: "member", member: hung } }];
    }
    // The world, or a place that several things give. Neither is a body that something could meet.
    const leader: number = leaders.push({ part: { body: -1, link: null, loose: null }, boxes: nowhere(whole) }) -
      1;
    const { x, y, z } = rigid?.transform.position ?? { x: 0, y: 0, z: 0 };
    const [low, high] = rigid === null
      ? [
          [-Infinity, -Infinity, -Infinity],
          [Infinity, Infinity, Infinity],
        ]
      : [
          [x, y, z],
          [x, y, z],
        ];
    const place: IBoxes = {
      times: Float64Array.of(whole.start, Math.max(whole.end, whole.start + 1)),
      boxes: Float64Array.of(...low!, ...high!),
    };
    return [{ during, to: { type: "leader", leader, place } }];
  };
  const joins: AutoMoviePhysicsLooseGrouping.IJoin[] = [];
  const join = (
    one: readonly IHeldSide[],
    other: readonly IHeldSide[],
  ): void => {
    for (const a of one)
      for (const b of other) {
        if (!overlapInTime(a.during, b.during)) continue;
        const during: IAutoMovieMotionInterval = overlapOf(a.during, b.during);
        if (a.to.type === "member")
          joins.push({ member: a.to.member, to: b.to, during });
        else if (b.to.type === "member")
          joins.push({ member: b.to.member, to: a.to, during });
      }
  };
  for (const [member, { part, from, to }] of parts.entries()) {
    const loose = staging.bodies[part.body]!.rig.rig.loose![part.loose!]!;
    const during: IAutoMovieMotionInterval = lifeOf({ from, to });
    if (
      loose.type === "joints" ||
      loose.fixed.some(({ points }) => points.length > 0)
    )
      join([{ during, to: { type: "member", member } }], sidesOfBody(part.body, during));
  }
  /** Members that one statement joins although none of them stays near another one for that. */
  const together: (readonly number[])[] = [];
  for (
    const [statement, { statement: stated, frames }] of
    staging.statements.entries()
  ) {
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      statement,
    );
    if (!(during.start <= during.end)) continue;
    // A tie moves what is on its way together. A place that several things give joins these to what it holds,
    // and a push there is shared by them as they lie then.
    const isPush: boolean = stated.type === "influence" &&
      (stated.law.type === "force" ||
      stated.law.type === "impulse");
    const isTie: boolean = stated.type === "influence" &&
      stated.law.type === "tie";
    const joined: readonly IAutoMovieResolvedFrame[] = isTie
      ? frames
      : isPush
        ? frames.slice(0, 1)
        : stated.type === "relation"
          ? frames.slice(0, 2)
          : [];
    if (isTie || joined.some(({ type }) => type === "derived"))
      together.push([...members.entries()].flatMap(([member, one]) =>
        (overlapInTime(lifeOf(one), during) && joined.some((frame) => movesFrame(staging, frame, movesIn(staging, [one]))) ? [member] : [])));
    if (stated.type !== "relation") continue;
    const [a, b] = frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
    join(sidesOf(a, during), sidesOf(b, during));
  }

  const grouped: IAutoMovieStagingResult<readonly IGroup[], readonly IGroup[]> = AutoMoviePhysicsLooseGrouping.group({
    members: members.map((one) => ({
      part: one.part,
      during: lifeOf(one),
      reach:
        one.part.loose === null
          ? 2 * reachOf(passes, staging.bodies[one.part.body]!.rig)
          : drawnReach(passes, staging.bodies[one.part.body]!.rig, one.part.loose, gravity),
    })),
    leaders,
    joins,
    together,
    contacts: contactsOfLoose(timed, movesIn(staging, members)),
  });

  const requests: readonly ILooseRequest[] = grouped.value.flatMap((
    { members: numbers, leaders: read },
  ): readonly ILooseRequest[] => {
    const own: readonly ILooseRequest.IMember[] = numbers.map((number) => members[number]!);
    const touching: readonly IAutoMovieResolvedStatement[] = staging.statements.filter((
      statement,
    ) => pushes(statement, own));
    const beside: readonly number[] = read.map((leader) => leaders[leader]!.part.body).filter((
      body,
    ) => body !== -1);
    const isAlone: boolean = own.length === 1 && own[0]!.part.loose === null && beside.every((
      body,
    ) => body === own[0]!.part.body);
    if (isAlone && touching.length === 0) return [];
    const from: number = own.reduce((first, one) => (seconds[one.from]! < seconds[first]! ? one.from : first), own[0]!.from);
    const to: number = own.reduce((last, one) => (seconds[one.to]! > seconds[last]! ? one.to : last), own[0]!.to);
    const life: IAutoMovieMotionInterval = lifeOf({ from, to });
    /** A body that moves by itself over all of the run is no leader of it. */
    const isLed = (body: number): boolean =>
      !own.some(({ part, from: begin, to: end }) => part.body === body && part.loose === null && seconds[begin]! <= life.start && life.end <= seconds[end]!);
    const holding: readonly number[] = joinsOf(staging.statements, own).flatMap((
      { frames },
    ) => frames.slice(0, 2).flatMap(bodiesOfFrame));
    const carriers: readonly number[] = touching.flatMap(({ frames }) => frames.flatMap(bodiesOfFrame));
    const cutting: readonly number[] = staging.statements.filter((statement) => cuts(statement, own)).flatMap((
      { frames },
    ) => frames.flatMap(bodiesOfFrame));
    const waits: readonly number[] = [...new Set([...beside, ...own.map((
      { part },
    ) => part.body), ...holding, ...carriers, ...cutting])];
    return [
      {
        members: own,
        leaders: Int32Array.from(waits.filter(isLed)).sort(),
        readers: Int32Array.from(staging.statements.flatMap((
          statement,
          number,
        ) => (reads(statement, own) ? [number] : []))),
        from,
        to,
      },
    ];
  });
  return answerWith(
    requests,
    findingsOf(grouped).map(
      (finding): IPasses.IFinding => ({ ...finding, segments: ["bodies"] }),
    ),
  );

  /** Whether an influence reaches one of some members. */
  function pushes(
    { statement, frames, sets, from, to }: IAutoMovieResolvedStatement,
    own: readonly ILooseRequest.IMember[],
  ): boolean {
    if (statement.type !== "influence" || !(seconds[from]! <=
      seconds[to]!))
      return false;
    return own.some((one) => {
      if (
        !(seconds[from]! <= seconds[one.to]! && seconds[one.from]! <= seconds[to]!)
      )
        return false;
      const { body } = one.part;
      // What another body carries is reached with it, and a carrier may change. So any set that carries counts.
      return frames.some((frame) => bodiesOfFrame(frame).includes(body)) || sets.some((
        { parts: named, carried },
      ) => carried || named.some((
        part,
      ) => part.body === body));
    });
  }

  /** Whether a statement cuts one of some members. What carries its edge has to be finished first, whether it meets the part or not. */
  function cuts(
    { statement, bodies }: IAutoMovieResolvedStatement,
    own: readonly ILooseRequest.IMember[],
  ): boolean {
    return statement.type === "cut" &&
      own.some(({ part: { body, loose } }) => loose !== null && bodies[0] === body && staging.bodies[body]!.rig.rig.loose![loose]!.id === statement.loose);
  }

  /** Whether a statement moves something to one of some members, and so waits for it. */
  function reads(
    resolved: IAutoMovieResolvedStatement,
    own: readonly ILooseRequest.IMember[],
  ): boolean {
    const { statement: { type }, frames, from, to } = resolved;
    if (
      type !== "goal" &&
      type !== "path" &&
      type !== "addition" &&
      type !== "relation"
    )
      return false;
    return own.some((one) => {
      if (
        !(seconds[from]! <= seconds[one.to]! && seconds[one.from]! <= seconds[to]!)
      )
        return false;
      // A relation that holds the member from its begin leads it, and nothing goes there before.
      if (type === "relation" && seconds[from]! <= seconds[one.from]!)
        return false;
      return frames.some((frame) => isOnMember(frame, one.part));
    });
  }

  /** The relations that have a frame on one of some members. */
  function joinsOf(
    statements: readonly IAutoMovieResolvedStatement[],
    own: readonly ILooseRequest.IMember[],
  ): readonly IAutoMovieResolvedStatement[] {
    return statements.filter(
      ({ statement: { type }, frames }) => type === "relation" && frames.slice(0, 2).some((
        frame,
      ) => own.some((
        { part },
      ) => isOnMember(frame, part))),
    );
  }

  function isOnMember(
    frame: IAutoMovieResolvedFrame,
    { body, loose }: IPart,
  ): boolean {
    if (frame.type === "loose")
      return frame.body === body &&
      staging.bodies[body]!.rig.sites[frame.site]!.loose === loose;
    if (frame.type === "fixed")
      return frame.body === body &&
      (loose === null ||
      linksBehind(staging.bodies[body]!.rig, loose).has(frame.link));
    return frame.of.some((one) => isOnMember(one, { body, link: null, loose })) ||
      (loose === null &&
      frame.bodies.includes(body));
  }
}
type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;
type IGroup = AutoMoviePhysicsLooseGrouping.IGroup;

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** What a hold has on one of its sides over some seconds. */
interface IHeldSide {
  readonly during: IAutoMovieMotionInterval;
  readonly to: AutoMoviePhysicsLooseGrouping.IHolder;
}

function overlapOf(
  a: IAutoMovieMotionInterval,
  b: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval {
  return { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
}

/** The boxes of something without a solid, which nothing meets. */
function nowhere({ start, end }: IAutoMovieMotionInterval): IBoxes {
  return {
    times: Float64Array.of(start, end > start ? end : start + 1),
    boxes: Float64Array.of(
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    ),
  };
}
