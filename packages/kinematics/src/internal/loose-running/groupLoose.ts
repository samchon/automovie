import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import { followedBody } from "../contact-resting/followedBody";
import { boxesOfBodies } from "../edge-passing/boxesOfBodies";
import { joinBoxes } from "../edge-passing/joinBoxes";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { tellFreed } from "../finding-placing/tellFreed";
import { tellLedJoints } from "../finding-placing/tellLedJoints";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { movesFrame } from "../frame-owners/movesFrame";
import { movesIn } from "../frame-owners/movesIn";
import { releaseJoints } from "../joint-keeping/releaseJoints";
import { releasedMembers } from "../joint-keeping/releasedMembers";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { reachOf } from "../mass-leading/reachOf";
import { freeSpans } from "../root-carrying/freeSpans";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { heldFrames } from "../solve-order/heldFrames";
import type { ILooseRequest } from "./ILooseRequest";
import { contactsOfLoose } from "./contactsOfLoose";
import { drawnReach } from "./drawnReach";
import { looseLinks } from "./looseLinks";
import { moverOfLoose } from "./moverOfLoose";
import { widenReaches } from "./widenReaches";

/**
 * Tell which loose things of a staging are run together, what each run waits for, and what waits
 * for it.
 *
 * It reads the whole life of everything and never an asked second, so the same requests come out
 * for each part of a run. A body that is free and that neither meets nor is pushed by anything is
 * no request, because its flight is a formula.
 *
 * A part that follows by its lag pushes nothing, so it joins no run and is a request of its own. It is led by its body and
 * by what comes near it.
 *
 * Loose joints that nobody asks to simulate are led with their body, so they are no part of any request.
 *
 * What it leaves out or assumes is told where the runs read it. Here only what the grouping itself
 * finds is told, and what is not played because nobody asks to simulate it: the softness of matter that
 * nothing carries any more, and joints that do not give way although something acts behind them.
 *
 * How far a part reaches from what holds it is an estimate before anything has run. Whoever has a finished
 * movement asks again with its boxes, and then no part is farther from its hold than its reach says.
 *
 * @param movement The movement as far as it is worked out. Boxes around its ways count.
 * @param reached Where other movements had each body and its loose matter. These boxes count beside those of
 *   the ways, and the reaches grow to hold them, so they only add to what can meet.
 */
export function groupLoose(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  laggingParts?: Set<ILooseRequest.IMember["part"]>,
  reached?: IPassState["reached"],
):IAutoMovieStagingResult<readonly ILooseRequest[], readonly ILooseRequest[]> {
  const { passes, staging, schedule: { seconds, phases } } = timed;
  const spans: readonly ILooseRequest.IMember[] = freeSpans(timed);
  const whichever: readonly ILooseRequest.IMember[] = [
    ...staging.bodies.flatMap(({ rig, from, to }, body) =>
      (rig.rig.loose ?? []).map((_, loose) => ({
        part: { body, link: null, loose },
        from,
        to,
      })),
    ),
    ...releasedMembers(timed),
  ];
  const led: ILooseRequest.IMember[] = [];
  const lagging: ILooseRequest.IMember[] = [];
  const simulated: ILooseRequest.IMember[] = [];
  for (const one of whichever) {
    const { by } = moverOfLoose(timed, one.part);
    if (by === "pose") led.push(one);
    else if (by === "lag") {
      lagging.push(one);
      laggingParts?.add(one.part);
    }
    else simulated.push(one);
  }
  const findings: IPasses.IFinding[] = [...tellLedJoints(timed, led)];
  const members: readonly ILooseRequest.IMember[] = [...simulated, ...spans];
  if (members.length + lagging.length === 0) return answerWith([], findings);
  /** What each member moves, asked by one statement after the other. */
  const moving: ReadonlyMap<ILooseRequest.IMember, ReturnType<typeof movesIn>> = new Map(
    [...members, ...lagging].map((one) => [one, movesIn(staging, [one])]),
  );

  const lifeOf = (
    { from, to }: Pick<ILooseRequest.IMember, "from" | "to">,
  ): IAutoMovieMotionInterval => ({
    start: seconds[from]!,
    end: seconds[to]!,
  });
  const gravity: number = AutoMovieGeometryVector3.length(
    staging.staging.gravity,
  );
  const laidBoxOf = boxesOfBodies(timed, pieces);
  const boxOf = (body: number): IBoxes => joinBoxes(laidBoxOf(body), reached?.[body]?.own);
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

  const freeMembersByBody: Map<
    number,
    { readonly member: number; readonly one: ILooseRequest.IMember }[]
  > = new Map();
  const looseMemberIndex: Map<number, Map<number, number>> = new Map();
  for (let member: number = 0; member < members.length; ++member) {
    const one: ILooseRequest.IMember = members[member]!;
    if (one.part.loose === null) {
      let list = freeMembersByBody.get(one.part.body);
      if (list === undefined) {
        list = [];
        freeMembersByBody.set(one.part.body, list);
      }
      list.push({ member, one });
    } else {
      let byLoose = looseMemberIndex.get(one.part.body);
      if (byLoose === undefined) {
        byLoose = new Map();
        looseMemberIndex.set(one.part.body, byLoose);
      }
      if (!byLoose.has(one.part.loose)) byLoose.set(one.part.loose, member);
    }
  }
  const influences: IAutoMovieResolvedStatement[] = [];
  const relations: IAutoMovieResolvedStatement[] = [];
  const cutStatements: IAutoMovieResolvedStatement[] = [];
  const solidOrStickMeetings: { readonly number: number; readonly resolved: IAutoMovieResolvedStatement }[] = [];
  const readerStatements: { readonly number: number; readonly resolved: IAutoMovieResolvedStatement }[] = [];
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
    const { statement, sets } = resolved;
    switch (statement.type) {
      case "influence":
        influences.push(resolved);
        break;
      case "cut":
        cutStatements.push(resolved);
        break;
      case "meeting":
        if (
          (statement.law.type === "solid" || statement.law.type === "stick") &&
          sets.length >= 2
        )
          solidOrStickMeetings.push({ number, resolved });
        break;
      case "relation":
      case "goal":
      case "path":
      case "addition":
        readerStatements.push({ number, resolved });
        break;
      case "base":
      case "condition":
      case "coupling":
      case "instant":
      case "keys":
      case "lock":
      case "manner":
      case "release":
      case "replace":
      case "set":
      case "shape":
        break;
    }
  }

  // A goal may finish before the body it reads even comes free. Keep
  // those references by their own moment, including inside an offset.
  const later = new Map<number, Map<number, Set<number>>>();
  for (const { number, resolved } of readerStatements) {
    if (resolved.statement.type !== "goal" || resolved.from < 0) continue;
    for (const { moment, of } of timed.reads.statements[number]!.values) {
      const at = seconds[moment]!;
      if (of.type !== "frame" || at === Infinity || at <= seconds[resolved.from]!) continue;
      for (const frame of heldFrames(resolved.frames[of.frame]!, moment))
        for (const body of bodiesRead(staging, frame)) {
          const moments = later.get(number) ?? new Map<number, Set<number>>();
          const bodies = moments.get(moment) ?? new Set<number>();
          bodies.add(body);
          moments.set(moment, bodies);
          later.set(number, moments);
        }
    }
  }

  /** What a body is over some seconds: free members, and what leads between them. */
  const sidesOfBody = (
    body: number,
    during: IAutoMovieMotionInterval,
  ): readonly IHeldSide[] => {
    const own = freeMembersByBody.get(body) ?? [];
    const sides: IHeldSide[] = own
      .map(({ member, one }): IHeldSide => ({ during: overlapOf(lifeOf(one), during), to: { type: "member", member } }))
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
      const member: number = looseMemberIndex.get(frame.body)?.get(loose) ?? -1;
      // One that follows by its lag bears nothing, and what is on it goes with its body.
      return member === -1
        ? sidesOfBody(frame.body, during)
        : [{ during, to: { type: "member", member } }];
    }
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
    if (rigid !== null && rigid.body !== -1) {
      const link = { body: rigid.body, link: rigid.link, loose: null };
      const hung: readonly IHeldSide[] = [...members.entries()].flatMap(
        ([member, one]): readonly IHeldSide[] => {
          if (one.part.loose === null || !moving.get(one)!(link)) return [];
          const own: IAutoMovieMotionInterval = overlapOf(lifeOf(one), during);
          return own.start < own.end || during.start === during.end
            ? [{ during: own, to: { type: "member", member } }]
            : [];
        },
      );
      const isWhole: boolean = hung.some(
        (side) =>
          side.during.start <= during.start && during.end <= side.during.end,
      );
      // Beside a joint that is released for a part of the time the body leads it in the rest.
      return isWhole ? hung : [...hung, ...sidesOfBody(rigid.body, during)];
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
  for (const [member, { part, from, to }] of simulated.entries()) {
    // Joints that a change releases are none of the parts of the rig.
    const loose = staging.bodies[part.body]!.rig.rig.loose?.[part.loose!];
    const during: IAutoMovieMotionInterval = lifeOf({ from, to });
    for (const fit of staging.bodies[part.body]!.fittings ?? []) {
      if (fit.part !== part.loose) continue;
      const fitted = overlapOf(during, lifeOf(fit));
      if (fitted.start < fitted.end)
        join([{ during: fitted, to: { type: "member", member } }], sidesOfBody(fit.carrier, fitted));
    }
    if (
      loose === undefined ||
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
    if (during.start > during.end) continue;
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
        (overlapInTime(lifeOf(one), during) && joined.some((frame) => movesFrame(staging, frame, moving.get(one)!)) ? [member] : [])));
    if (stated.type !== "relation") continue;
    const [a, b] = frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
    const follow = followedBody(timed, statement);
    if (
      follow !== null &&
      freeMembersByBody.get(follow.leader)?.some(({ one }) =>
        seconds[one.from]! <= during.start && during.end <= seconds[one.to]!) &&
      !simulated.some((one) =>
        overlapInTime(lifeOf(one), during) &&
        movesFrame(staging, follow.follower, moving.get(one)!))
    ) continue;
    relations.push(staging.statements[statement]!);
    join(sidesOf(a, during), sidesOf(b, during));
  }

  const groupings: readonly IGrouping[] = [
    { among: members, joins, together },
    ...lagging.map((one): IGrouping => ({
      among: [one],
      joins: [{ member: 0, to: { type: "leader", leader: one.part.body, place: boxOf(one.part.body) }, during: lifeOf(one) }],
      together: [],
    })),
  ].filter(({ among }) => among.length > 0);
  findings.push(...tellFreed(timed, lagging));
  const drawnReaches: Map<object, Map<number, number>> = new Map();
  const reachOfLoose = (one: ILooseRequest.IMember): number => {
    const rig = releaseJoints(staging, [one]).bodies[one.part.body]!.rig;
    let byPart: Map<number, number> | undefined = drawnReaches.get(rig);
    if (byPart === undefined) {
      byPart = new Map();
      drawnReaches.set(rig, byPart);
    }
    const part: number = one.part.loose!;
    let reach: number | undefined = byPart.get(part);
    if (reach === undefined) {
      reach = drawnReach(passes, rig, part, gravity);
      byPart.set(part, reach);
    }
    return reach;
  };
  /** Where a movement had a member. Loose joints are bounded with their body, and matter alone. */
  const shownOf = ({ part: { body, loose } }: ILooseRequest.IMember): IBoxes | undefined => {
    const shown = reached?.[body];
    const part = loose === null ? undefined : staging.bodies[body]!.rig.rig.loose?.[loose];
    return part === undefined || part.type === "joints" ? shown?.own : shown?.matter.get(loose!);
  };
  const requests: readonly ILooseRequest[] = groupings.flatMap((
    { among, ...held },
  ) => {
    const estimated: readonly AutoMoviePhysicsLooseGrouping.IMember[] = among.map((one) => ({
      part: one.part,
      during: lifeOf(one),
      reach:
        one.part.loose === null
          ? 2 * reachOf(passes, staging.bodies[one.part.body]!.rig)
          : reachOfLoose(one),
    }));
    const grouped: IAutoMovieStagingResult<readonly IGroup[], readonly IGroup[]> = AutoMoviePhysicsLooseGrouping.group({
      ...held,
      members: reached === undefined
        ? estimated
        : widenReaches(estimated, held.joins, (member) => shownOf(among[member]!)),
      leaders,
      contacts: contactsOfLoose(timed, movesIn(staging, among)),
    });
    findings.push(...findingsOf(grouped).map((finding) => ({ ...finding, segments: ["bodies"] })));
    return grouped.value.flatMap((group) => requestOf(among, group));
  });
  return answerWith(requests, findings);

  /** What one group of members waits for, and what waits for it. A free body that nothing reaches is no request. */
  function requestOf(
    among: readonly ILooseRequest.IMember[],
    { members: numbers, leaders: read }: IGroup,
  ): readonly ILooseRequest[] {
    const own: readonly ILooseRequest.IMember[] = numbers.map(
      (number) => among[number]!,
    );
    const touching: readonly IAutoMovieResolvedStatement[] = influences.filter((
      statement,
    ) => pushes(statement, own));
    const from: number = own.reduce(
      (first, one) => (seconds[one.from]! < seconds[first]! ? one.from : first),
      own[0]!.from,
    );
    const to: number = own.reduce(
      (last, one) => (seconds[one.to]! > seconds[last]! ? one.to : last),
      own[0]!.to,
    );
    const life: IAutoMovieMotionInterval = lifeOf({ from, to });
    const holding: readonly number[] = joinsOf(relations, own).flatMap((
      { frames },
    ) => frames.slice(0, 2).flatMap(bodiesOfFrame));
    const carriers: number[] = touching.flatMap(({ frames }) =>
      frames.flatMap(bodiesOfFrame),
    );
    for (const one of own)
      for (const fit of staging.bodies[one.part.body]!.fittings ?? [])
        if (fit.part === one.part.loose && overlapInTime(lifeOf(one), lifeOf(fit)))
          carriers.push(fit.carrier);
    const cutting: readonly number[] = cutStatements.filter((statement) => cuts(statement, own)).flatMap((
      { frames },
    ) => frames.flatMap(bodiesOfFrame));
    const readers: number[] = [];
    const held: { statement: number; moment: number }[] = [];
    for (const { number, resolved } of readerStatements) {
      const before = held.length;
      for (const [moment, bodies] of later.get(number) ?? []) {
        const at = seconds[moment]!;
        if (own.some(({ part, from, to }) => part.loose === null && bodies.has(part.body) &&
          seconds[from]! < at && at <= seconds[to]!))
          held.push({ statement: number, moment });
      }
      if (!reads(resolved, own)) continue;
      // A frame on the same body can also be read live. Keep both edges
      // only when something besides the later frame needs this run now.
      if (before === held.length || own.some((one) =>
        resolved.frames.some((frame) => movesFrame(staging, frame, moving.get(one)!))))
        readers.push(number);
    }
    const readerBodies: ReadonlySet<number> = new Set(
      [...readers, ...held.map(({ statement }) => statement)].flatMap((number) =>
        timed.reads.statements[number]!.may.map(({ body }) => body),
      ),
    );
    const ownBodies: ReadonlySet<number> = new Set(
      own.map(({ part }) => part.body),
    );
    const physical: ReadonlySet<number> = new Set([
      ...ownBodies,
      ...holding,
      ...carriers,
      ...cutting,
      ...metWith(own),
    ]);
    // A body that only reads this loose group (e.g. a goal reading a gap between free bodies)
    // without holding, pushing, cutting, or declaring contact with it must not be forced into a
    // spurious cyclic leader dependency by proximity boxes alone.
    const beside: readonly number[] = read
      .map((leader) => leaders[leader]!.part.body)
      .filter((body) => body !== -1 && (!readerBodies.has(body) || physical.has(body)));
    const isAlone: boolean = own.length === 1 && own[0]!.part.loose === null && beside.every((
      body,
    ) => body === own[0]!.part.body);
    if (isAlone && touching.length === 0) return [];
    /** Whether a body carries non-loose coordinates whose curves `simulateLoose` reads over `life`. */
    const hasLedCoordinates = (body: number): boolean => {
      const { rig } = staging.bodies[body]!;
      if (rig.coordinates.length === 0) return false;
      const fullLoose: readonly ILooseRequest.IMember[] = own.filter(
        (one) =>
          one.part.body === body &&
          one.part.loose !== null &&
          seconds[one.from]! <= life.start &&
          life.end <= seconds[one.to]!,
      );
      const released = releaseJoints(staging, fullLoose).bodies[body]!.rig;
      const looseSet: ReadonlySet<number> = new Set(
        fullLoose.flatMap((one) => looseLinks(released, one.part.loose!)),
      );
      let looseCoords: number = 0;
      for (const link of looseSet) looseCoords += released.links[link]!.count;
      return looseCoords < rig.coordinates.length;
    };
    /**
     * A body that moves by itself over all of the run is no leader of it, unless it already
     * existed before the run began (so `simulateLoose` reads its pre-run state at `begin`) or
     * carries non-loose coordinates whose curves `simulateLoose` reads over the run.
     */
    const isLed = (body: number): boolean =>
      !own.some(
        ({ part, from: begin, to: end }) =>
          part.body === body &&
          part.loose === null &&
          seconds[begin]! <= life.start &&
          life.end <= seconds[end]! &&
          seconds[begin]! <= seconds[staging.bodies[body]!.from]! &&
          !hasLedCoordinates(body),
      );
    const waits: readonly number[] = [...new Set([...beside, ...own.map((
      { part },
    ) => part.body), ...holding, ...carriers, ...cutting])];
    return [
      {
        members: own,
        leaders: Int32Array.from(waits.filter(isLed)).sort(),
        readers: Int32Array.from(readers),
        ...(held.length > 0 && { held }),
        from,
        to,
      },
    ];
  }

  /** Bodies sharing an overlapping declared solid or stick meeting with any member of `own`. */
  function metWith(own: readonly ILooseRequest.IMember[]): readonly number[] {
    const found: number[] = [];
    for (const { number, resolved: { sets } } of solidOrStickMeetings) {
      const during: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      if (
        !own.some((one) => overlapInTime(lifeOf(one), during))
      )
        continue;
      const sides: readonly (readonly number[])[] = sets.slice(0, 2).map(
        ({ parts }) => parts.map(({ body }) => body),
      );
      const hasA: boolean = own.some(({ part }) =>
        sides[0]!.includes(part.body),
      );
      const hasB: boolean = own.some(({ part }) =>
        sides[1]!.includes(part.body),
      );
      if (hasA) found.push(...sides[1]!);
      if (hasB) found.push(...sides[0]!);
    }
    return found;
  }

  /** Whether an influence reaches one of some members. */
  function pushes(
    { statement, frames, sets, from, to }: IAutoMovieResolvedStatement,
    own: readonly ILooseRequest.IMember[],
  ): boolean {
    if (statement.type !== "influence" || from < 0 || seconds[from]! > seconds[to]!) return false;
    return own.some((one) => {
      if (seconds[from]! > seconds[one.to]! || seconds[one.from]! > seconds[to]!)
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
      own.some(({ part: { body, loose } }) => loose !== null && bodies[0] === body && staging.bodies[body]!.rig.rig.loose?.[loose]?.id === statement.loose);
  }

  /** Whether a statement moves something to one of some members, and so waits for it. */
  function reads(
    resolved: IAutoMovieResolvedStatement,
    own: readonly ILooseRequest.IMember[],
  ): boolean {
    const { statement: { type }, frames, from, to } = resolved;
    if (
      from < 0 ||
      (type !== "goal" &&
      type !== "path" &&
      type !== "addition" &&
      type !== "relation")
    )
      return false;
    return own.some((one) => {
      if (seconds[from]! > seconds[one.to]! || seconds[one.from]! > seconds[to]!)
        return false;
      // A relation that holds the member from its begin leads it, and nothing goes there before.
      if (type === "relation" && seconds[from]! <= seconds[one.from]!)
        return false;
      return frames.some((frame) => isOnMember(frame, one));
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
      ) => own.some((one) => isOnMember(frame, one))),
    );
  }

  function isOnMember(
    frame: IAutoMovieResolvedFrame,
    member: ILooseRequest.IMember,
  ): boolean {
    const { body, loose } = member.part;
    if (frame.type === "loose")
      return frame.body === body &&
      staging.bodies[body]!.rig.sites[frame.site]!.loose === loose;
    if (frame.type === "fixed")
      return moving.get(member)!({
        body: frame.body,
        link: frame.link,
        loose: null,
      });
    return frame.of.some((one) => isOnMember(one, member)) ||
      (loose === null &&
      frame.bodies.includes(body));
  }
}
type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;
type IGroup = AutoMoviePhysicsLooseGrouping.IGroup;

/** Things that may run together, with what joins them. */
interface IGrouping extends Pick<
  AutoMoviePhysicsLooseGrouping.IProps,
  "joins" | "together"
> {
  readonly among: readonly ILooseRequest.IMember[];
}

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
