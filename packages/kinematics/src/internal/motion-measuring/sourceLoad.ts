import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureSource } from "./IMeasureSource";
import { curveKnots } from "./curveKnots";
import { cutCurve } from "./cutCurve";
import { findRelation } from "./findRelation";
import { instantRange } from "./instantRange";
import { lengthRange } from "./lengthRange";
import { missingRelation } from "./missingRelation";
import { monomialControls } from "./monomialControls";
import { nameStatement } from "./nameStatement";
import { rangeOf } from "./rangeOf";
import { sourceCubics } from "./sourceCubics";
import { sourceOpen } from "./sourceOpen";

/**
 * The force of a relation along its normal, which is `+Y` of its first frame, or across it.
 *
 * The first one is one cubic between two knots and exact. The second one is the length of
 * two cubics.
 */
export function sourceLoad(
  context: IMeasureContext,
  statement: number,
  part: "normal" | "across",
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { curves } = context.motion;
  const name: string = nameStatement(
    context.staging.statements[statement]!.address,
  );
  const relation: IAutoMovieStagedRelation | null = findRelation(
    context,
    statement,
  );
  if (!relation) return sourceOpen("N", `relation ${name}`);
  if (relation.force < 0) return sourceOpen("N", `force of relation ${name}`);
  const force: IAutoMovieStagedCurve = curves[relation.force]!;
  const cuts: readonly number[] = [
    relation.interval.start,
    relation.interval.end,
    ...curveKnots(force, interval),
  ];
  const at = (second: number, side: AutoMovieCompilerSide): Float64Array => {
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      force,
      second,
      side,
      values,
    );
    return values;
  };
  if (part === "normal")
    return sourceCubics(
      "N", cuts, 0,
      (second) => missingRelation(relation, second, "right") ?? cutCurve(force, 1, second),
      (second) => {
        const normal: number = at(second, "left")[1]!;
        return missingRelation(relation, second, "left") ?? normal;
      },
    );
  const across = (second: number, side: AutoMovieCompilerSide): number => {
    const [x, , z] = at(second, side);
    return Math.sqrt(x! ** 2 + z! ** 2);
  };
  return {
    unit: "N",
    cuts,
    enclose: (start, end) => {
      const absent = missingRelation(relation, start, "right");
      if (absent) return absent;
      const [least, most] = lengthRange(
        [0, 2].map((axis) =>
          monomialControls(cutCurve(force, axis, start), end - start),
        ),
        0,
      );
      return rangeOf(
        {
          least,
          most,
          first: across(start, "right"),
          last: across(end, "left"),
        },
        "proof",
      );
    },
    read: (second, side) => missingRelation(relation, second, side) ?? instantRange(across(second, side)),
  };
}
