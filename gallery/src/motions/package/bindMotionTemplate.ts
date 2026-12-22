import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieMotionHumanPlay,
  IAutoMovieResult,
} from "@automovie/interface";
import * as Motions from "@automovie/motions";

import type { MotionInventory } from "./MotionInventory";

/**
 * Bind one gallery name to a public template, and to the inputs the name fixes.
 *
 * @param family The presentation family, in camel case.
 * @param name The gallery name, unique in the inventory.
 * @param template The template, or `undefined` when the package lacks it.
 * @param expression The template's public expression, `<owner>.<member>`.
 * @param fixed The inputs the name fixes over the caller's.
 * @param required The inputs a serialized caller must have written.
 * @returns The binding.
 */
export function bindMotionTemplate<P extends object, const N extends string = string>(
  family: string,
  name: N,
  template: MotionInventory.Builder<P> | undefined,
  expression: string,
  fixed?: undefined,
  required?: readonly MotionInventory.IRequiredParameter[],
): MotionInventory.IBinding<N, P>;
// `const F` keeps a fixed literal's values, such as `{ kind: "dig" }`: a
// widened `{ kind: string }` fails `Partial<P>`, and inference then falls
// back to the constraint, which leaves every input optional.
export function bindMotionTemplate<
  P extends object,
  const F extends Partial<P>,
  const N extends string = string,
>(
  family: string,
  name: N,
  template: MotionInventory.Builder<P> | undefined,
  expression: string,
  fixed: F,
): MotionInventory.IBinding<N, FixedParams<P, F>>;
export function bindMotionTemplate<P extends object>(
  family: string,
  name: string,
  template: MotionInventory.Builder<P> | undefined,
  expression: string,
  fixed?: Partial<P>,
  required: readonly MotionInventory.IRequiredParameter[] = [],
): MotionInventory.IBinding {
  return {
    name,
    family,
    source: {
      expression,
      public: expression.split(".")[0]! in Motions,
      ...(fixed === undefined ? {} : { fixed }),
    },
    bind(params: object): IAutoMovieResult<IAutoMovieMotionHumanPlay, IAutoMovieError, null> {
      const input: Record<string, unknown> = (
        fixed === undefined ? params : { ...params, ...fixed }
      ) as Record<string, unknown>;
      const errors: IAutoMovieConstraintError[] = [];
      for (const { field, accepts, when } of required) {
        if (when && !when(input)) continue;
        if (accepts(input[field])) continue;
        const fix = `Provide the ${field} input declared by the ${name} law.`;
        errors.push({
          domain: "constraint",
          kind: "type",
          severity: "error",
          path: `params.${field}`,
          value: input[field],
          expected: fix,
          reason: `The ${name} action needs a valid ${field} parameter.`,
          fix,
        });
      }
      if (errors.length > 0) return { success: false, value: null, errors };
      if (template === undefined) {
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "constraint",
              kind: "type",
              severity: "error",
              path: "template",
              value: name,
              expected: expression,
              reason: `The ${name} action template ${expression} is not exported.`,
              fix: `Export ${expression} from @automovie/motions.`,
            },
          ],
        };
      }
      const bound: P = input as P;
      const built = template(bound);
      if ("success" in built) return built;
      // An agreement names each member's program. Renaming one member
      // would leave its partners looking for a program nobody plays.
      return { success: true, value: built.law.timing.type === "agreed" ? built : { ...built, name } };
    },
  };
}

/**
 * A template's inputs with the ones a variant fixes made optional, so a
 * scene still owes every other input the template requires.
 *
 * Of a union of inputs, only the members the fixed values match remain, so
 * a fixed kind owes that kind's inputs.
 *
 * @template P The template's inputs.
 * @template F The fixed inputs.
 */
type FixedParams<P, F> = P extends object
  ? F extends Partial<P>
    ? Omit<P, keyof F> & Partial<Pick<P, Extract<keyof F, keyof P>>>
    : never
  : never;
