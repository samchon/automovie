import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionScalarKey,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanCurveResult } from "../../prepared-tracks/prepareHumanCurveResult";
import { prepareHumanDriveCurve } from "../../prepared-tracks/prepareHumanDriveCurve";

/** Admit one live scalar channel and retain its full turns when encoding travel. */
export function prepareHumanDriveKeys(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
  props: IAutoMovieMotionHumanDriveKeys,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  // The reader and polynomial encoder must see identical seconds, values and rates.
  const keys: IAutoMovieMotionScalarKey[] = props.keys.map(
    (
      key: IAutoMovieMotionScalarKey,
      index: number,
    ): IAutoMovieMotionScalarKey => {
      // Infer the discriminant from the typed key to narrow it with a single live read.
      const { type, time, value } = key;
      check(index, "time", time);
      check(index, "value", value);
      if (type !== "velocity") return { type, time, value };
      const { velocity, after }: typeof key = key;
      check(index, "velocity", velocity);
      if (after !== undefined) check(index, "after", after);
      return { type, time, value, velocity, after };
    },
  );
  if (errors.length !== 0) return { success: false, errors, value: null };
  const curve: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult(
    { type: "scalar", keys },
    context,
  );
  if (!curve.success) return curve;
  return {
    ...curve,
    value: prepareHumanPart({
      drives: [
        {
          prop: props.prop,
          articulation: props.articulation,
          travel: prepareHumanDriveCurve(keys, curve.value),
        },
      ],
    }),
  };

  function check(index: number, field: string, value: number): void {
    if (!Number.isFinite(value))
      errors.push(toHumanMotionError({
        kind: "parameter",
        axis: `keys[${index}].${field}`,
        value,
        reason: "the drive needs finite scalar keys",
        fix: "supply a finite value for this field",
      }, context.offset));
  }
}
