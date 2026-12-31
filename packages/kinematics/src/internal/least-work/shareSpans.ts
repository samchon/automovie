import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IProblemImage } from "./IProblemImage";
import type { IProblemNames } from "./IProblemNames";
import type { ISpanProblem } from "./ISpanProblem";
import type { IWrittenProblem } from "./IWrittenProblem";
import { REFLECTION } from "./REFLECTION";
import { chooseProblemFrame } from "./chooseProblemFrame";
import { findSpanProblem } from "./findSpanProblem";
import type { imageBody } from "./imageBody";
import { imageProblem } from "./imageProblem";
import { mapDirection } from "./mapDirection";
import { movementIndex } from "./movementIndex";
import { numberProblemRigs } from "./numberProblemRigs";
import { prepareImages } from "./prepareImages";
import { prepareSpanIndex } from "./prepareSpanIndex";
import { prepareProblemContent } from "./prepareProblemContent";

/**
 * Write every span that can have a partner without its time, place, names and side, and let equal
 * texts share one answer.
 *
 * A span that has to be solved is also written through each symmetry of its rig, so a later
 * one on the other side meets the text of its own. The first of several equal spans is
 * solved.
 *
 * @reference [DuckDB](https://github.com/duckdb/duckdb): two-pass common-subexpression counting and sharing.
 */
export function shareSpans(
  props: AutoMovieKinematicsWorkSharing.IProps,
): readonly ISource[] {
  const { staging, spans } = props;
  // One span alone has nothing to share.
  if (spans.length < 2) return spans.map((): ISource => ({ type: "own" }));
  const { roots } = props.reads;
  const opened: readonly (readonly number[])[] = spans.map(
    ({ unknowns }): readonly number[] =>
      unknowns.flatMap((unknown) => unknownNumbers(roots, unknown)),
  );
  const index = prepareSpanIndex(props);
  const problems = spans.map(
    (span, number) => findSpanProblem(props, index, span, opened[number]!),
  );
  excludeWaiting(spans, opened, problems);
  // Only problems of one form can have one text, so what has no partner is not written at all.
  const forms: readonly (string | null)[] = problems.map((problem) =>
    (problem === null ? null : formOf(staging, problem)),
  );
  const last: Map<string, number> = new Map();
  const repeated: Set<string> = new Set();
  forms.forEach((form, index) => {
    if (form === null) return;
    if (last.has(form)) repeated.add(form);
    last.set(form, index);
  });
  const imageOf: typeof imageBody = prepareImages();
  let movement: ReturnType<typeof movementIndex> | undefined;
  const known: Map<string, IKnown> = new Map();
  const rigNumber: ReturnType<typeof numberProblemRigs> = numberProblemRigs();
  return problems.map((problem, number): ISource => {
    const form: string | null = forms[number]!;
    if (problem === null || form === null || !repeated.has(form))
      return { type: "own" };
    movement ??= movementIndex(props);
    const frame: IAutoMovieRigidTransform | null = chooseProblemFrame(
      props,
      problem,
      movement,
    );
    if (frame === null) return { type: "own" };
    const { byBody } = movement;
    const pieces = problem.bodies.flatMap(({ body }) => byBody.get(body) ?? []);
    const write = prepareProblemContent({ ...props, pieces }, problem, frame, index.bases, rigNumber);
    const written: IWrittenProblem | null = write(imageProblem(staging, problem, -1, imageOf)!);
    if (written === null) return { type: "own" };
    const found: IKnown | undefined = known.get(written.text);
    if (found !== undefined) return copyOf(found, written);

    known.set(written.text, { span: number, written });
    // The images are for those that come later.
    if (last.get(form) === number) return { type: "own" };
    const { body } = problem.bodies.find(({ free, open }): boolean => free || open.length > 0)!;
    for (const symmetry of staging.bodies[body]!.rig.symmetries.keys()) {
      const image: IProblemImage | null = imageProblem(staging, problem, symmetry, imageOf);
      const shown: IWrittenProblem | null = image === null ? null : write(image);
      if (shown !== null && !known.has(shown.text))
        known.set(shown.text, { span: number, written: shown });
    }
    return { type: "own" };
  });

  /** The motion of space goes from the frame of the first problem to that of this one. */
  function copyOf(
    { span, written: { view: first } }: IKnown,
    { view }: IWrittenProblem,
  ): ISource {
    const { inverse, multiply } = AutoMovieGeometryQuaternion;
    const { hand, side } = first.image;
    const turn: IAutoMovieQuaternion = multiply(
      multiply(view.frame.rotation, side),
      inverse(first.frame.rotation),
    );
    const [before, after] = [
      first.problem.span.interval,
      view.problem.span.interval,
    ];
    const later = after.start - before.start;
    const pace = (after.end - after.start) / (before.end - before.start);
    // Equality of normalized phase fractions is only a candidate. Carrying
    // the solution uses the actual affine clock in both directions.
    const matches = (a: number, b: number): boolean =>
      Object.is(after.start + pace * (a - before.start), b) &&
      Object.is(before.start + (b - after.start) / pace, a);
    const source = first.problem.span;
    const target = view.problem.span;
    // The ratio of two spans can overflow.
    const reversible: boolean = pace > 0 && pace < Infinity &&
      Object.is(before.start + later, after.start) && Object.is(after.start - later, before.start) &&
      matches(before.end, after.end) &&
      matches(source.violated.start, target.violated.start) &&
      matches(source.violated.end, target.violated.end) &&
      source.seconds.length === target.seconds.length &&
      source.seconds.every((second, i) => matches(second, target.seconds[i]!));
    if (!reversible) return { type: "own" };
    return {
      type: "copy",
      span,
      later,
      pace,
      reflected: hand < 0,
      by: {
        position: AutoMovieGeometryVector3.subtract(
          view.frame.position,
          mapDirection(hand, turn, first.frame.position),
        ),
        rotation: hand > 0 ? turn : multiply(turn, inverse(REFLECTION)),
      },
      bodies: first.problem.bodies.map(
        ({ body }, place: number): AutoMovieKinematicsWorkSharing.IImage => {
          const here: number = view.problem.bodies[place]!.body;
          const from: readonly number[] = [
            ...first.names.get(body)!.coordinates.keys(),
          ];
          const names: IProblemNames = view.names.get(here)!;
          const own: ReadonlyMap<number, number> = new Map(
            [...names.coordinates].map(([coordinate, at]): [number, number] => [
              at,
              coordinate,
            ]),
          );
          return {
            of: body,
            body: here,
            symmetry: first.image.bodies.get(body)!.symmetry,
            from: Int32Array.from(from),
            to: Int32Array.from(
              from,
              (coordinate: number): number => own.get(first.names.get(body)!.coordinates.get(coordinate)!)!,
            ),
          };
        },
      ),
    };
  }
}

/**
 * A span must wait for any different opening that overlaps it and changes a number it reads.
 * At each end, consider only starts strictly before it. For each number, the two latest
 * ends with different openings suffice since the reader excludes just its own opening.
 */
function excludeWaiting(
  spans: readonly IAutoMovieResolvedSpan[],
  opened: readonly (readonly number[])[],
  problems: (ISpanProblem | null)[],
): void {
  const order = spans.map(({ interval }, number) => ({
    ...interval, number, opening: opened[number]!.join(),
  }));
  type Entry = (typeof order)[number];
  const starts = order.slice().sort((a, b) => a.start - b.start);
  const latest = new Map<number, { first: Entry; second?: Entry }>();
  let next = 0;
  for (const query of order.sort((a, b) => a.end - b.end)) {
    const problem = problems[query.number];
    if (!problem) continue;
    while (next < starts.length && starts[next]!.start < query.end) {
      const entry = starts[next++]!;
      for (const key of opened[entry.number]!) {
        const pair = latest.get(key);
        if (pair === undefined) latest.set(key, { first: entry });
        else if (entry.end > pair.first.end) {
          if (entry.opening !== pair.first.opening) pair.second = pair.first;
          pair.first = entry;
        } else if (entry.opening !== pair.first.opening &&
          (pair.second === undefined || entry.end > pair.second.end))
          pair.second = entry;
      }
    }
    for (const key of problem.read) {
      const pair = latest.get(key);
      if (pair === undefined) continue;
      const other = pair.first.opening === query.opening ? pair.second : pair.first;
      if (other !== undefined && other.end > query.start) {
        problems[query.number] = null;
        break;
      }
    }
  }
}

/** What a problem has in common with each of its images and with every problem of the same text. */
function formOf(
  { statements }: IAutoMovieResolvedStaging,
  { bodies, span, statements: own }: ISpanProblem,
): string {
  return [
    span.seconds.length,
    ...bodies.map(({ coordinates, free, links, open, root }) => [root, free, links.length, coordinates.length, open.length].join()),
    ...own.map((number) => statements[number]!.statement.type),
  ].join("/");
}

type ISource = AutoMovieKinematicsWorkSharing.ISource;

/** A problem that has to be solved, as it is or through one symmetry. */
interface IKnown {
  readonly span: number;
  readonly written: IWrittenProblem;
}
