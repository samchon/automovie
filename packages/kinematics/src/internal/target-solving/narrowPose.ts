import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isSameFrame } from "../frame-moving/isSameFrame";
import { orderSeconds } from "../schedule-setting/orderSeconds";
import { hasCurve } from "../staging-opening/hasCurve";
import { bodiesOfPose } from "./bodiesOfPose";

type IProps = AutoMovieKinematicsPoseSolve.IProps;

/** A question about one pose without everything that has nothing to do with it. */
interface INarrowed {
  readonly props: IProps;

  /** Write an answer with the numbers of the whole staging. */
  readonly widen: (
    solved: AutoMovieKinematicsPoseSolve.ISolved,
  ) => AutoMovieKinematicsPoseSolve.ISolved;
}

/** Stands for a body that a question does not read, so that the others keep their numbers until it is asked. */
const UNREAD: IAutoMovieResolvedBody = {
  id: "",
  fixed: true,
  start: null,
  from: 0,
  to: 0,
  rig: {
    rig: { type: "rig", id: "", links: [], joints: [] },
    digest: "",
    links: [],
    coordinates: [],
    sites: [],
    shares: [],
    couplings: [],
    ends: [],
    carriers: [],
    symmetries: [],
    mass: 0,
  },
};

/**
 * Leave out of a solve what it does not read.
 *
 * An answer is found again only when its whole question is the same. So a question holds the
 * statements of its part, the bodies that these read and the moments that they name. Statements
 * and moments are numbered among themselves here, and the bodies by `numberBodies` when it is
 * asked. Another statement, body or moment then changes nothing in it.
 * Ranks count by their order alone, so they are numbered as well.
 *
 * Seconds count so too unless something in the question changes over time: a solve then asks only
 * which moments lie before, at and behind its own. So another tempo of the same movement finds the
 * poses that are there. Rates in `near` are what they are, so a pose with rates is asked anew.
 *
 * A frame that is made of others can also be moved by what the bodies carry. Only then do the
 * other relations of the moment belong to the question.
 */
export function narrowPose(props: IProps): INarrowed {
  const { staging, part, seconds, second, masses, moved, solids } = props;
  const numbers: Set<number> = new Set([
    ...part.statements,
    // A coupling reads the frames of the relations that it names.
    ...Array.from(part.statements).flatMap((number) => {
      const { statement, statements: named } = staging.statements[number]!;
      return statement.type === "coupling" ? [...named] : [];
    }),
    ...moved.map(({ statement }) => statement),
    ...(solids?.pairs ?? []).flatMap(({ statement }) => (statement === null ? [] : [statement])),
  ]);
  const own: readonly IAutoMovieResolvedStatement[] = [...numbers].map(
    (number) => staging.statements[number]!,
  );
  const poses: readonly number[] = [
    second,
    ...props.kept.map(({ moment }) => seconds[moment]!),
  ];
  if (own.some(({ frames }) => frames.some(({ type }) => type === "derived")))
    for (
      const [number, { statement, from, to }] of
      staging.statements.entries()
    )
      if (
        statement.type === "relation" &&
        poses.some((at) => seconds[from]! <= at && at <= seconds[to]!)
      )
        numbers.add(number);

  const statements: readonly number[] = [...numbers].sort((a, b) => a - b);
  const asked: readonly IAutoMovieResolvedStatement[] = statements.map(
    (number) => staging.statements[number]!,
  );
  const moments: readonly number[] = [
    ...new Set(
      asked.flatMap(({ from, to, moments: named, cuts, frames }) => [from, to, ...named, ...cuts, ...frames.flatMap(momentsOf)]),
    ),
  ]
    .filter((moment) => moment !== -1)
    .sort((a, b) => a - b);
  const ranks: readonly number[] = [
    ...new Set([
      ...asked.flatMap(({ rank }) => (rank === null ? [] : [rank])),
      ...masses.map(({ rank }) => rank),
      ...(solids?.pairs ?? []).map(({ rank }) => rank),
    ]),
  ].sort((a, b) => a - b);
  const bodies: ReadonlySet<number> = new Set(bodiesOfPose(props, asked));

  const statementIndex: Map<number, number> = new Map();
  for (let i: number = 0; i < statements.length; ++i)
    statementIndex.set(statements[i]!, i);
  const momentIndex: Map<number, number> = new Map();
  for (let i: number = 0; i < moments.length; ++i)
    momentIndex.set(moments[i]!, i);
  const rankIndex: Map<number, number> = new Map();
  for (let i: number = 0; i < ranks.length; ++i) rankIndex.set(ranks[i]!, i);

  const statementIn = (number: number): number =>
    statementIndex.get(number) ?? -1;
  const momentIn = (moment: number): number =>
    moment === -1 ? -1 : (momentIndex.get(moment) ?? -1);
  const rankIn = (rank: number): number => rankIndex.get(rank) ?? -1;
  const list = (
    values: Int32Array,
    find: (value: number) => number,
  ): Int32Array => {
    const out: number[] = [];
    for (let i: number = 0; i < values.length; ++i) {
      const mapped: number = find(values[i]!);
      if (mapped !== -1) out.push(mapped);
    }
    return Int32Array.from(out);
  };
  const frameIn = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => (frame.type === "derived"
    ? derivedIn(frame)
    : frame);
  const poseIn = (pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose => ({
    bodies: pose.bodies.filter(({ body }) => bodies.has(body)),
  });
  const tracks: NonNullable<IProps["tracks"]> = (props.tracks ?? []).filter(
    ({ frame }) =>
      asked.some(({ frames }) => frames.some((one) => isMadeOf(one, frame))),
  );
  const clock: Pick<IProps, "second" | "seconds"> = {
    second,
    seconds: Float64Array.from(moments, (moment) => seconds[moment]!),
  };
  const isTimed: boolean = tracks.length > 0 ||
    asked.some(({ statement }) => hasCurve(statement));
  return {
    props: {
      ...props,
      ...(isTimed ? clock : orderSeconds(clock)),
      staging: {
        staging: { ...staging.staging, location: undefined, bodies: [], statements: [], end: { type: "instant", id: "" } },
        bodies: Array.from({ length: 1 + Math.max(-1, ...bodies) }, (_, body) =>
          bodies.has(body) ? { ...staging.bodies[body]!, start: null, from: 0, to: 0 } : UNREAD,
        ),
        moments: [],
        durations: [],
        statements: asked.map((one) => ({
          ...one,
          // Where a statement stands changes no pose.
          location: undefined,
          statement: { ...one.statement, location: undefined },
          from: momentIn(one.from),
          to: momentIn(one.to),
          cuts: list(one.cuts, momentIn),
          moments: one.moments.map(momentIn),
          frames: one.frames.map(frameIn),
          statements: list(one.statements, statementIn),
          rank: one.rank === null ? null : rankIn(one.rank),
        })),
        choices: [],
        cycles: [],
      },
      part: { ...part, statements: part.statements.map(statementIn), after: new Int32Array(0) },
      near: poseIn(props.near),
      ...(props.reach === null ? {} : {
        reach: {
          ...props.reach,
          from: poseIn(props.reach.from),
          ...(props.reach.other === undefined ? {} : {
            other: { ...props.reach.other, from: poseIn(props.reach.other.from) },
          }),
        },
      }),
      guess: props.guess === null ? null : poseIn(props.guess),
      ...(props.former === undefined ? {} : { former: poseIn(props.former) }),
      kept: props.kept.flatMap(({ moment, pose }) => (momentIndex.has(moment) ? [{ moment: momentIn(moment), pose: poseIn(pose) }] : [])),
      ways: props.ways.map((way) => ({ ...way, statement: statementIn(way.statement) })),
      rolled: (props.rolled ?? []).map((one) => ({
        ...one, statement: statementIn(one.statement),
        ...(one.kept === undefined ? {} : { kept: one.kept.flatMap((
          { moment, slip },
        ) => (momentIndex.has(moment) ? [{ moment: momentIn(moment), slip }] : [])) }),
      })),
      tied: (props.tied ?? []).map((one) => ({ ...one, statement: statementIn(one.statement) })),
      tracks: tracks.map((one) => ({ ...one, frame: one.frame.type === "derived" ? derivedIn(one.frame) : one.frame })),
      moved: moved.map((one) => ({ ...one, statement: statementIn(one.statement) })),
      solids:
        solids === null
          ? null
          : {
              ...solids,
              pairs: solids.pairs.map((one) => ({
                ...one,
                statement: one.statement === null ? null : statementIn(one.statement),
                rank: rankIn(one.rank),
              })),
            },
      bases: props.bases === null ? null : poseIn(props.bases),
      masses: masses.map((mass) => ({ ...mass, rank: rankIn(mass.rank) })),
    },
    widen: (solved) => ({
      ...solved,
      answers: solved.answers.map((answer) => (answer.statement < 0 ? answer : { ...answer, statement: statements[answer.statement]! })),
      ...(solved.yields === undefined ? {} : { yields: solved.yields.map((
        statement,
      ) => statements[statement]!) }),
    }),
  };

  function derivedIn(
    frame: IAutoMovieResolvedFrameDerived,
  ): IAutoMovieResolvedFrameDerived {
    return {
      ...frame,
      of: frame.of.map(frameIn),
      statements: list(frame.statements, statementIn),
      moment: momentIn(frame.moment),
    };
  }
}

/** Whether a frame is another one or is made of it. */
function isMadeOf(
  frame: IAutoMovieResolvedFrame,
  part: IAutoMovieResolvedFrame,
): boolean {
  return isSameFrame(frame, part) ||
    (frame.type === "derived" &&
    frame.of.some((
    one,
  ) => isMadeOf(one, part)));
}

/** Numbers of the moments that a frame reads. */
function momentsOf(frame: IAutoMovieResolvedFrame): readonly number[] {
  return frame.type === "derived"
    ? [frame.moment, ...frame.of.flatMap(momentsOf)]
    : [];
}
