import { AutoMovieEngineCanonicalJson } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** A shared input name must read the same frame at the same delay. */
export function admitHumanInputs(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  prepareAdmitHumanInputs(earlier)(name, part);
}

/** Retain the first input admitted under each name for the current part sequence. */
export function prepareAdmitHumanInputs(
  earlier: readonly IAutoMovieMotionHumanPreparedPart[] = [],
): (name: string, part: IAutoMovieMotionHumanPreparedPart) => void {
  const named: Map<string, IAutoMovieMotionHumanPreparedInput> = new Map();
  for (const before of earlier)
    for (const input of before.inputs) {
      const key: string = input.name;
      if (!named.has(key)) named.set(key, input);
    }
  return (name: string, part: IAutoMovieMotionHumanPreparedPart): void => {
    part.inputs.forEach(
      (input: IAutoMovieMotionHumanPreparedInput, j: number): void => {
        const key: string = input.name;
        const other: IAutoMovieMotionHumanPreparedInput | undefined =
          named.get(key);
        if (other === undefined) named.set(key, input);
        else if (
          (other.delay ?? 0) !== (input.delay ?? 0) ||
          AutoMovieEngineCanonicalJson.canonicalize(other.target) !==
            AutoMovieEngineCanonicalJson.canonicalize(input.target)
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${name}.inputs[${j}].name`,
            value: key,
            reason: `an earlier input of the motion named "${key}" reads another frame or delay`,
            fix: "name the second input apart",
          });
      },
    );
  };
}
