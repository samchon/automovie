import type {
  IAutoMovieCompilerLocation,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import { bodiesOfFrame } from "./bodiesOfFrame";
import { hasCurve } from "./hasCurve";
import { isSameFrame } from "./isSameFrame";
import { orderSeconds } from "./orderSeconds";

type IProps = AutoMovieKinematicsPoseSolve.IProps;

/** A question about one pose without everything that has nothing to do with it. */
interface INarrowed {
  readonly props: IProps;

  /** Write an answer with the numbers of the whole staging. */
  readonly widen: (
    solved: AutoMovieKinematicsPoseSolve.ISolved,
  ) => AutoMovieKinematicsPoseSolve.ISolved;
}

/** A place in no file. Where a statement stands changes no pose. */
const NOWHERE: IAutoMovieCompilerLocation = { file: "", line: 1, column: 1 };

/** Stands for a body that a question does not read, so that the others keep their numbers. */
const UNREAD: IAutoMovieResolvedBody = {
  id: "",
  fixed: true,
  start: null,
  from: 0,
  to: 0,
  rig: {
    rig: { type: "rig", id: "", location: NOWHERE, links: [], joints: [] },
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
 * statements of its part, the bodies that these read and the moments that they name, each
 * numbered among themselves. Another statement, body or moment then changes nothing in it.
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
  if (
    masses.length > 0 ||
    own.some(({ frames }) => frames.some(({ type }) => type === "derived"))
  )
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
  const bodies: ReadonlySet<number> = new Set([
    ...part.unknowns.map(({ body }) => body),
    ...masses.flatMap((mass) => [...mass.bodies]),
    ...Array.from(solids?.first ?? [], (first, body) => (first === -1 ? -1 : body)).filter((
      body,
    ) => body !== -1),
    ...asked.flatMap((one) => [
      ...one.frames.flatMap(bodiesOfFrame),
      ...one.bodies,
      ...one.coordinates.map(({ body }) => body),
      ...one.sets.flatMap(({ parts }) => parts.map(({ body }) => body)),
    ]),
  ]);

  const momentIn = (moment: number): number => (moment === -1
    ? -1
    : moments.indexOf(moment));
  const list = (
    values: Int32Array,
    find: (value: number) => number,
  ): Int32Array => values.map(find).filter((value) => value !== -1);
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
        staging: { ...staging.staging, location: NOWHERE, bodies: [], statements: [], end: { type: "instant", id: "" } },
        bodies: Array.from({ length: 1 + Math.max(-1, ...bodies) }, (_, body) =>
          bodies.has(body) ? { ...staging.bodies[body]!, start: null, from: 0, to: 0 } : UNREAD,
        ),
        moments: [],
        durations: [],
        statements: asked.map((one) => ({
          ...one,
          location: NOWHERE,
          statement: { ...one.statement, location: NOWHERE },
          from: momentIn(one.from),
          to: momentIn(one.to),
          cuts: list(one.cuts, momentIn),
          moments: one.moments.map(momentIn),
          frames: one.frames.map(frameIn),
          statements: list(one.statements, (number) => statements.indexOf(number)),
          rank: one.rank === null ? null : ranks.indexOf(one.rank),
        })),
        choices: [],
        cycles: [],
      },
      part: { ...part, statements: part.statements.map((number) => statements.indexOf(number)), after: new Int32Array(0) },
      near: poseIn(props.near),
      guess: props.guess === null ? null : poseIn(props.guess),
      kept: props.kept.flatMap(({ moment, pose }) => (moments.includes(moment) ? [{ moment: momentIn(moment), pose: poseIn(pose) }] : [])),
      ways: props.ways.map((way) => ({ ...way, statement: statements.indexOf(way.statement) })),
      rolled: (props.rolled ?? []).map((one) => ({
        ...one, statement: statements.indexOf(one.statement),
        ...(one.kept === undefined ? {} : { kept: one.kept.flatMap((
          { moment, slip },
        ) => (moments.includes(moment) ? [{ moment: momentIn(moment), slip }] : [])) }),
      })),
      tied: (props.tied ?? []).map((one) => ({ ...one, statement: statements.indexOf(one.statement) })),
      tracks: tracks.map((one) => ({ ...one, frame: one.frame.type === "derived" ? derivedIn(one.frame) : one.frame })),
      moved: moved.map((one) => ({ ...one, statement: statements.indexOf(one.statement) })),
      solids:
        solids === null
          ? null
          : {
              ...solids,
              pairs: solids.pairs.map((one) => ({
                ...one,
                statement: one.statement === null ? null : statements.indexOf(one.statement),
                rank: ranks.indexOf(one.rank),
              })),
            },
      bases: props.bases === null ? null : poseIn(props.bases),
      masses: masses.map((mass) => ({ ...mass, rank: ranks.indexOf(mass.rank) })),
    },
    widen: (solved) => ({
      ...solved,
      answers: solved.answers.map((answer) => (answer.statement < 0 ? answer : { ...answer, statement: statements[answer.statement]! })),
    }),
  };

  function derivedIn(
    frame: IAutoMovieResolvedFrameDerived,
  ): IAutoMovieResolvedFrameDerived {
    return {
      ...frame,
      of: frame.of.map(frameIn),
      statements: list(frame.statements, (number) => statements.indexOf(number)),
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
