import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRigReader,
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieJoint,
} from "@automovie/interface";

import type { IMotionCertificate } from "../../certificate/IMotionCertificate";
import type { IMotionMargin } from "../../certificate/IMotionMargin";
import type { IMotionSpan } from "../../certificate/IMotionSpan";
import { certifyMotionMargins } from "../../certificate/certifyMotionMargins";
import type { MovementError } from "../MovementError";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementReader } from "./prepareMovementReader";
import type { IMovementRig } from "./prepareMovementRig";

/** Why a rig cannot play its travels, and how far it can. */
export interface IMovementJointsRefusal {
  /** The last second every joint is proven at; undefined when there is none. */
  readonly until: number | undefined;

  /** What stops the rig there. */
  readonly findings: readonly MovementError[];
}

/** One end of the values a joint must stay within. */
interface IBound {
  /** The bounded link. */
  readonly link: string;

  /** The link that must rest for the bound not to hold; none when it always holds. */
  readonly locks: string | undefined;

  /** Which end. */
  readonly edge: "min" | "max";

  /** Its value, in the joint's unit. */
  readonly limit: number;

  /** Whether the bound reads the driven value, before its coupling holds it. */
  readonly driven: boolean;
}

/**
 * Prove that a rig can play its joints at every film second.
 *
 * The moves' starts, changes and ends divide the film. Over each division every
 * joint has an exact enclosure of its values, followers through their couplings,
 * so a limit that holds the enclosure is proven without reading the motion. An
 * interlock holds its lock to the free range while the locked joint is off its
 * rest. What an enclosure leaves open goes to `certifyMotionMargins` with the
 * farthest the joint can still fall toward the limit. Each violation it finds
 * ends the next search, so the search closes on the first one.
 *
 * @param entity The moved entity.
 * @param rig Its joints.
 * @param lists The moves of each driven link, in film order.
 * @param readers The same moves read as one motion.
 * @param opening The film second the rig opens at.
 * @returns Nothing for a rig proven at every second, or the refusal.
 */
export function proveMovementJoints(
  entity: IAutoMovieEntity<string>,
  rig: IMovementRig,
  lists: ReadonlyMap<string, readonly IMovementMove[]>,
  readers: ReadonlyMap<string, IMovementReader>,
  opening: number,
): IMovementJointsRefusal | undefined {
  const ranges: ReturnType<
    typeof AutoMovieCoreKinematics.prepareArticulatedTravelRanges<string>
  > = AutoMovieCoreKinematics.prepareArticulatedTravelRanges(entity.rig);
  type Driven = ReadonlyMap<string, IAutoMovieAngleRange>;
  interface IState {
    readonly driven: Driven;
    readonly values: Driven;
  }
  const over = (from: number, to: number): IState => {
    const driven: Driven = new Map(
      [...readers].map(([link, { reach }]) => [link, reach(from, to)]),
    );
    return { driven, values: ranges(driven) };
  };
  const pick = (state: IState, { link, driven }: IBound): IAutoMovieAngleRange =>
    (driven ? state.driven : state.values).get(link)!;

  const still: IState = over(-Infinity, Infinity);
  const bounds: IBound[] = [];
  for (const [link, { joint }] of rig.bones) {
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    const { coupling, interlock }: typeof joint = joint;
    if (joint.type !== "continuous") bound(link, undefined, joint.limit);
    if (interlock !== undefined) bound(interlock.by, link, interlock.free);
    if (coupling === undefined || !readers.has(link)) continue;
    if (readers.has(coupling.leader) && !(resting(link) && resting(coupling.leader)))
      return {
        until: undefined,
        findings: refuseMovement(
          {
            kind: "topology",
            path: lists.get(link)![0]!.path,
            value: link,
            expected: "one travel for a joint and the one it follows",
            reason: `Two travels move ${link} and its leader ${coupling.leader}.`,
            fix: "Move the leader or the follower alone.",
            location: rig.location,
          },
          null,
        ).errors,
      };
    // A table holds its end values, and a crank's slider has none past its stroke.
    if (coupling.type === "crankSlider" && coupling.reversible === true)
      bound(
        link,
        undefined,
        ranges(new Map([[coupling.leader, { min: -Infinity, max: Infinity }]])).get(link)!,
        true,
      );
  }

  const seconds: number[] = [
    ...new Set([
      opening,
      ...[...lists.values()].flatMap((list): number[] =>
        list.flatMap(({ start, settled, breaks = [] }): number[] => [
          start,
          settled,
          ...breaks,
        ]),
      ),
    ]),
  ]
    .filter(Number.isFinite)
    .sort((a, b): number => a - b);
  let until: number | undefined;
  for (let i: number = 0; i <= seconds.length; ++i) {
    const span: IMotionSpan = {
      start: seconds[i - 1] ?? -Infinity,
      end: seconds[i] ?? Infinity,
    };
    const held: IState = over(span.start, span.end);
    const open: IBound[] = bounds.filter((own): boolean => {
      if (own.locks !== undefined) {
        const { min, max }: IAutoMovieAngleRange = held.values.get(own.locks)!;
        if (min === 0 && max === 0) return false;
      }
      return !(room(own, pick(held, own)) >= 0);
    });
    if (open.length !== 0) {
      if (span.start === -Infinity || span.end === Infinity)
        return refuse(open[0]!, pick(held, open[0]!)[open[0]!.edge], until, until);
      const refused: IMovementJointsRefusal | undefined = search(open, span);
      if (refused !== undefined) return refused;
    }
    if (i === 0) {
      const read: ReturnType<typeof admit> = admit();
      if (!read.success) return { until, findings: read.errors };
    }
    until = span.end;
  }
  return undefined;

  function bound(
    link: string,
    locks: string | undefined,
    { min, max }: IAutoMovieAngleRange,
    driven: boolean = false,
  ): void {
    if (min !== -Infinity) bounds.push({ link, locks, edge: "min", limit: min, driven });
    if (max !== Infinity) bounds.push({ link, locks, edge: "max", limit: max, driven });
  }

  function resting(link: string): boolean {
    const { min, max }: IAutoMovieAngleRange = still.driven.get(link)!;
    return min === max;
  }

  /** How far a range stays inside a bound; negative past it. */
  function room({ edge, limit }: IBound, range: IAutoMovieAngleRange): number {
    return edge === "min" ? range.min - limit : limit - range.max;
  }

  /** The rig's own refusals, of a pose that names a joint it cannot set. */
  function admit(): IAutoMovieArticulatedRigReader.IScalarResult {
    const reader: IAutoMovieArticulatedRigReader<string> = rig.reader!;
    return locateMovementFindings(
      reader.demand([]).read(
        undefined,
        undefined,
        reader.bones.map((bone): number | undefined => readers.get(bone)?.at(opening)),
        [...readers.keys()].map((link): number => reader.bones.indexOf(link)),
      ),
      "$input",
      { ...rig.location, filmTime: opening },
    );
  }

  /** Close on the first second a bound is left open or crossed. */
  function search(
    open: readonly IBound[],
    span: IMotionSpan,
  ): IMovementJointsRefusal | undefined {
    const margins: readonly IMotionMargin<IState>[] = open.map(
      (own): IMotionMargin<IState> => ({
        type: "travel",
        read: (state: IState): number => room(own, pick(state, own)),
        // Only a fall can cross the bound.
        travel: (state: IState, from: number, to: number): number =>
          room(own, pick(state, own)) - room(own, pick(over(from, to), own)),
        resolution: 0,
      }),
    );
    const certify = (within: IMotionSpan): IMotionCertificate =>
      certifyMotionMargins(within, (t: number): IState => over(t, t), margins);
    let result: IMotionCertificate = certify(span);
    if (result.success) return undefined;
    let first: typeof result = result;
    let end: number = span.end;
    while (first.type === "violated" && first.time > first.span.start && first.time < end) {
      end = first.time;
      result = certify({ start: first.span.start, end });
      if (result.success) break;
      first = result;
    }
    const own: IBound = open[first.index]!;
    const time: number = first.type === "violated" ? first.time : first.span.start;
    return refuse(own, pick(over(time, time), own)[own.edge], first.span.start, time);
  }

  function refuse(
    own: IBound,
    value: number,
    until: number | undefined,
    time: number | undefined,
  ): IMovementJointsRefusal {
    const { link, locks, edge, limit }: IBound = own;
    const other: number | undefined = bounds.find(
      (bound): boolean =>
        bound.link === link &&
        bound.locks === locks &&
        bound.driven === own.driven &&
        bound.edge !== edge,
    )?.limit;
    const joint: IAutoMovieJoint = rig.bones.get(link)!.joint;
    const feasible: NonNullable<IAutoMovieConstraintError["feasible"]> = {
      kind: "range",
      minimum: (edge === "min" ? limit : other) ?? null,
      maximum: (edge === "max" ? limit : other) ?? null,
      unit: joint.type === "prismatic" ? "m" : "deg",
    };
    return {
      until,
      findings: refuseMovement(
        {
          kind: "rom",
          path: place(locks ?? link, time),
          value,
          feasible,
          expected:
            locks === undefined
              ? "values within the joint's limit"
              : `${link} within the range that frees ${locks}`,
          reason:
            locks === undefined
              ? `The travel leaves the range of ${link}.`
              : `${locks} moves while ${link} locks it.`,
          fix:
            locks === undefined
              ? "Keep the travel within the joint's limit."
              : `Move ${link} into its free range first.`,
          location:
            time === undefined ? rig.location : { ...rig.location, filmTime: time },
        },
        null,
      ).errors,
    };
  }

  /** The travel that moves a link, itself or through its coupling. */
  function place(link: string, time: number | undefined): string {
    const driver: string | undefined = [link, ...chain(link)].find((own): boolean =>
      lists.has(own),
    );
    const list: readonly IMovementMove[] = lists.get(driver ?? "") ?? [];
    return (
      list.filter(({ start }): boolean => time !== undefined && start <= time).at(-1) ??
      list[0]
    )?.path ?? "$input.entity";
  }

  /** The joints a link follows and those that follow it. */
  function chain(link: string): string[] {
    const leaders: string[] = [];
    for (let at: string | undefined = link; at !== undefined; ) {
      const joint: IAutoMovieJoint = rig.bones.get(at)!.joint;
      at =
        joint.type === "fixed" || joint.type === "spherical"
          ? undefined
          : joint.coupling?.leader;
      if (at !== undefined) leaders.push(at);
    }
    const root: string = leaders[leaders.length - 1] ?? link;
    const followers: string[] = [...rig.bones]
      .filter(
        ([, { joint }]): boolean =>
          joint.type !== "fixed" &&
          joint.type !== "spherical" &&
          joint.coupling?.leader === root,
      )
      .map(([own]): string => own);
    return [...leaders, ...followers];
  }
}
