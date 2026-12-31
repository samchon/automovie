import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigMaterial,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeetingLaw,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

import type { ITouch } from "../contact-resting/ITouch";
import { holdOf } from "../contact-resting/holdOf";
import { isTouchPair } from "../contact-resting/isTouchPair";
import { meetingsOf } from "../contact-resting/meetingsOf";
import type { prepareMeetingReader } from "../contact-resting/prepareMeetingReader";
import { findingsOf } from "../finding-placing/findingsOf";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { isRunAt } from "../loose-running/isRunAt";
import { statementInterval } from "../schedule-setting/statementInterval";
import { beforeCut } from "../staged-motion/beforeCut";
import { meetsAtCut } from "../staged-motion/meetsAtCut";
import type { IStrike } from "./IStrike";

/**
 * List the impacts that one statement declares.
 *
 * A goal is one where it brings a link to another one and a law of the pair lets them touch. A target
 * in the world that belongs to no body strikes the one link that the law names beside the end. A
 * relation is one at each edge that has a speed. A touch that a movement has shown belongs to the
 * relation that holds both together from then on, or to the law that lets them touch.
 *
 * What a run of loose things moves by itself is not among them, because that run meets it.
 */
export function strikesOf(
  timed: Pick<ITimed, "staging" | "holders" | "schedule" | "requests" | "touches">,
  statement: number,
  touches: readonly ITouch[] = timed.touches ?? [],
  meetings?: ReturnType<typeof prepareMeetingReader>,
): readonly IStrike[] {
  const { staging, schedule: { seconds } } = timed;
  const resolved = staging.statements[statement]!;
  const { statement: declared, frames } = resolved;
  if (declared.type === "goal") {
    if (declared.aim.type !== "frame") return [];
  } else if (declared.type === "relation") {
    if (!touches.length && (declared.begin?.speed ?? 0) <= 0 && (declared.end?.speed ?? 0) <= 0)
      return [];
  } else if (declared.type !== "meeting" || !touches.length) return [];
  const { start, end }: IAutoMovieMotionInterval = statementInterval(
    staging,
    seconds,
    statement,
  );
  // A planned arrival can still shape the approach without striking at the cut.
  if (!beforeCut(resolved, seconds, start)) return [];
  const found: readonly IStrike[] =
    declared.type === "goal"
      ? start === end
        ? arrivalOf(declared, start)
        : []
      : declared.type === "relation"
        ? [...edgesOf(declared), ...touchesOf()]
        : declared.type === "meeting"
          ? touchesOf()
          : [];
  return found.filter(
    ({ a, b, second, kind }) =>
      kind === "end" || ![a, b].some(({ body }) => isRunAt(timed, body, second)),
  );

  function touchesOf(): readonly IStrike[] {
    return touches.flatMap(
      ({ meeting, relation, second, a, b }): readonly IStrike[] => {
        const source = staging.statements[meeting]!;
        const { statement: met } = source;
        const at: number = relation === -1 ? second : start;
        if (
          statement !== (relation === -1 ? meeting : relation) || met.type !== "meeting" ||
          !meetsAtCut(source, seconds, at)
        )
          return [];
        return [
          {
            statement,
            second: at,
            kind: "touch",
            a,
            b: { body: b.body, link: b.link, frame: b },
            target: null,
            isTurned: true,
            ...answerTo(met.law, "a", a, { body: b.body, link: b.link, frame: b }),
            parts: 0,
            stiff: [],
          },
        ];
      },
    );
  }

  function arrivalOf(
    { aim }: AutoMovieResolvedNumbers<IAutoMovieStagingGoal>,
    second: number,
  ): readonly IStrike[] {
    if (aim.type !== "frame") return [];
    const { hold = {} } = aim;
    if ((["x", "y", "z"] as const).every((name) => hold[name]?.type === "open"))
      return [];
    const a: IAutoMovieResolvedFrameFixed | null = rigidFrame(frames[1]!);
    if (a === null || a.body === -1) return [];
    const laws = meetings ? meetings(second)(a) : meetingsOf(timed, second, a);
    const b: IStrike.IStruck | null = struckBy(a, laws);
    if (b === null) return [];
    const met = laws.find(({ others }) =>
      others.some(({ body, link }) => body === b.body && link === b.link),
    );
    if (met === undefined) return [];
    const { law, isSecond } = met;
    if (law.type === "pass" || law.type === "clear") return [];
    // A goal can still guide two joined links. Only making contact can strike them.
    // At the first instant the touch and goal compete by rank. The release is free.
    if (timed.touches?.some((touch: ITouch): boolean => {
      if (touch.relation === -1 || !isTouchPair(touch, a, b)) return false;
      const held: IAutoMovieMotionInterval = statementInterval(staging, seconds, touch.relation);
      return held.start < second && second < held.end &&
        beforeCut(staging.statements[touch.relation]!, seconds, second);
    })) return [];
    return [
      {
        statement,
        meeting: met.statement,
        second,
        kind: "goal",
        a,
        b,
        target: frames[0]!,
        isTurned: hold.turnX?.type !== "open" && hold.turnZ?.type !== "open",
        ...answerTo(law, isSecond ? "b" : "a", a, b),
        parts: 0,
        stiff: [],
      },
    ];
  }

  /**
   * What a law lets a touch do.
   *
   * @param own The side of the law on which `a` stands.
   */
  function answerTo(
    law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>,
    own: "a" | "b",
    a: IPart,
    b: IPart,
  ): Pick<IStrike, "response" | "findings" | "answers" | "holds"> {
    const { friction, rebound, moves } = law.type === "solid"
      ? law
      : { friction: undefined, rebound: 0, moves: undefined };
    return {
      ...answerOf(a, b, friction, rebound),
      answers: [
        moves === undefined || moves === own,
        moves === undefined || (moves !== "none" && moves !== own),
      ],
      holds: law.type === "stick" ? AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES : [],
    };
  }

  /** What the end meets: the link that carries its target, or the only one that a law names. */
  function struckBy(
    a: IAutoMovieResolvedFrameFixed,
    laws: ReturnType<typeof meetingsOf>,
  ): IStrike.IStruck | null {
    const frame: IAutoMovieResolvedFrameFixed | null = rigidFrame(frames[0]!);
    if (frame !== null && frame.body !== -1)
      return frame.body === a.body ? null : { body: frame.body, link: frame.link, frame };
    const [part, another] = laws[0]?.others.filter(({ body }) => body !== a.body) ??
      [];
    return part === undefined || another !== undefined
      ? null
      : { ...part, frame: null };
  }

  function edgesOf(
    relation: AutoMovieResolvedNumbers<IAutoMovieStagingRelation>,
  ): readonly IStrike[] {
    if ((relation.begin?.speed ?? 0) <= 0 && (relation.end?.speed ?? 0) <= 0)
      return [];
    const [a, b] = [rigidFrame(frames[0]!), rigidFrame(frames[1]!)];
    if (a === null || b === null) return [];
    const { coordinates } = staging.statements[statement]!;
    const { begin, end: last, friction } = relation;
    // The names stand in the order of the fields, and nothing follows those of the end.
    const behind: number = coordinates.length -
      (last?.approach?.own?.length ??
      0);
    const before: number = behind - (last?.stiff?.length ?? 0);
    const own: number = before - (begin?.approach?.own?.length ?? 0);
    const base = {
      statement,
      a,
      b: { body: b.body, link: b.link, frame: b },
      target: null,
      isTurned: true,
      answers: [true, true] as const,
    };
    const hold: ReturnType<typeof holdOf> = holdOf(staging, statement);
    const holds: IStrike["holds"] = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.filter((name) => {
      const direction = hold[name];
      return name !== "y" && (direction === undefined || direction.type === "held" || direction.type === "kept");
    });
    return [
      ...(begin?.speed === undefined || begin.speed <= 0 ? [] : [{
        ...base, ...answerOf(a, b, friction, 0), second: start, kind: "begin" as const, holds, parts: 0,
        stiff: coordinates.slice(own - (begin.stiff?.length ?? 0), own),
      }]),
      ...(last?.speed === undefined || last.speed <= 0 || !beforeCut(resolved, seconds, end) ? [] : [{
        ...base, ...answerOf(a, b, friction, 0), second: end, kind: "end" as const, holds: [], parts: last.speed,
        stiff: coordinates.slice(before, behind),
      }]),
    ];
  }

  function answerOf(
    a: IPart,
    b: IPart,
    friction: number | undefined,
    rebound: number | undefined,
  ): Pick<IStrike, "response" | "findings"> {
    const answer: ReturnType<typeof AutoMoviePhysicsImpact.respond> = AutoMoviePhysicsImpact.respond(
      {
        a: materialOf(a),
        b: materialOf(b),
        ...(friction === undefined ? {} : { friction }),
        ...(rebound === undefined ? {} : { rebound }),
      },
    );
    return { response: answer.value, findings: findingsOf(answer) };
  }

  /** The matter of a site, or else that of the first solid of its link. */
  function materialOf(
    { body, link, site, frame }: IPart,
  ): IAutoMovieRigMaterial | null {
    if (body === -1) return null;
    const { rig: { rig, links } } = staging.bodies[body]!;
    const number: number = site ?? frame?.site ?? -1;
    const id: string | undefined = rig.sites?.[number]?.material ??
      rig.links.find((
      one,
    ) => one.id === links[link]?.id)?.solids[0]?.material;
    return rig.materials?.find((one) => one.id === id) ?? null;
  }
}

/** A link with the site at which it is met, as far as one is named. */
interface IPart extends Pick<IStrike.IStruck, "body" | "link"> {
  readonly site?: number;
  readonly frame?: IAutoMovieResolvedFrameFixed | null;
}
