import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedSpan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import type { IProblemImage } from "./IProblemImage";
import type { IProblemNames } from "./IProblemNames";
import type { ISpanProblem } from "./ISpanProblem";
import type { IWrittenProblem } from "./IWrittenProblem";
import { REFLECTION } from "./REFLECTION";
import { chooseProblemFrame } from "./chooseProblemFrame";
import { findSpanProblem } from "./findSpanProblem";
import { imageProblem } from "./imageProblem";
import { mapDirection } from "./mapDirection";
import { writeProblemContent } from "./writeProblemContent";

/**
 * Write every span without its time, place, names and side, and let equal texts share one
 * answer.
 *
 * A span that has to be solved is also written through each symmetry of its rig, so a later
 * one on the other side meets the text of its own. The first of several equal spans is
 * solved.
 *
 * @reference DuckDB 1.1.0 `src/optimizer/cse_optimizer.cpp`, `CountExpressions` and
 *   `PerformCSEReplacement`: count what is equal by its content first, then compute each
 *   once, and leave out what has an effect of its own.
 */
export function shareSpans(
  props: AutoMovieKinematicsWorkSharing.IProps,
): readonly ISource[] {
  const { staging, spans } = props;
  const roots: Int32Array = numberUnknowns(staging);
  const opened: readonly (readonly number[])[] = spans.map(
    ({ unknowns }): readonly number[] =>
      unknowns.flatMap((unknown) => unknownNumbers(roots, unknown)),
  );
  const known: Map<string, IKnown> = new Map();
  return spans.map((span: IAutoMovieResolvedSpan, number: number): ISource => {
    const problem: ISpanProblem | null = findSpanProblem(props, roots, span);
    if (problem === null || waits(problem, number)) return { type: "own" };
    const frame: IAutoMovieRigidTransform | null = chooseProblemFrame(
      props,
      problem,
    );
    const written: IWrittenProblem | null = frame === null
      ? null
      : write(problem, frame, -1);
    if (frame === null || written === null) return { type: "own" };
    const found: IKnown | undefined = known.get(written.text);
    if (found !== undefined) return copyOf(found, written);

    known.set(written.text, { span: number, written });
    const { body } = problem.bodies.find(({ free, open }): boolean => free || open.length > 0)!;
    for (const symmetry of staging.bodies[body]!.rig.symmetries.keys()) {
      const shown: IWrittenProblem | null = write(problem, frame, symmetry);
      if (shown !== null && !known.has(shown.text))
        known.set(shown.text, { span: number, written: shown });
    }
    return { type: "own" };
  });

  function write(
    problem: ISpanProblem,
    frame: IAutoMovieRigidTransform,
    symmetry: number,
  ): IWrittenProblem | null {
    const image: IProblemImage | null = imageProblem(
      staging,
      problem,
      symmetry,
    );
    return image === null
      ? null
      : writeProblemContent(props, problem, frame, image);
  }

  /** What another span is about to change is not known yet, so nothing can be equal to it. */
  function waits(
    { read, span: { interval } }: ISpanProblem,
    number: number,
  ): boolean {
    return spans.some((other: IAutoMovieResolvedSpan, index: number): boolean =>
      index !== number && other.interval.start < interval.end && other.interval.end > interval.start && opened[index]!.some((
        one: number,
      ): boolean => read.has(one)) && opened[index]!.join() !== opened[number]!.join());
  }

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
    return {
      type: "copy",
      span,
      later: after.start - before.start,
      pace: (after.end - after.start) / (before.end - before.start),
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

type ISource = AutoMovieKinematicsWorkSharing.ISource;

/** A problem that has to be solved, as it is or through one symmetry. */
interface IKnown {
  readonly span: number;
  readonly written: IWrittenProblem;
}
