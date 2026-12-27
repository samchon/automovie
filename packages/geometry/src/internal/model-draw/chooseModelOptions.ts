import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelBand,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { modelBand } from "./modelBand";
import { sourceText } from "./sourceText";
import { wrongSide } from "./wrongSide";

// Prove eligibility using only declared intervals, owners and authored values.
// A future axis may replace a band. Stop at the first compatible completion
// of a candidate, without drawing a dimension or weighting it by child count.
/**
 * Choose an option of each axis. An axis without a usable choice takes its first option
 * that fits the others, and its first option of all where none fits. An option whose bands
 * or figures a stated size leaves comes into question only where no other one fits. The
 * sizes of an axis where none fits go to `unavailable`, since the finding of the axis already explains them.
 */
export function chooseModelOptions(
  draw: Draw, random: (kind: string, name: string) => number,
  errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[],
  unavailable: Set<string>,
): Map<string, { name: string; option: Option }> {
  type Axis = [string, Choice];
  const chosen: Map<string, { name: string; option: Option }> = new Map();
  /** The chosen options that later axes have to fit, and the candidate under trial. */
  const selected: Map<string, { name: string; option: Option }> = new Map();
  const pending: Axis[] = axes(draw.choices);
  const local: Set<string> = new Set();
  const variable: Set<string> = new Set();
  const conflicts: Set<string | undefined> = new Set();
  /** Whether a stated size may leave the bands and figures of the options under trial. */
  let loose: boolean = false;
  collect(pending);
  // Only dimensions a pending choice can change affect eligibility.
  // Validate invariant measurements once at their source in drawModel.
  const keys: string[] = Object.keys(draw.units).filter((key: string) => variable.has(key)).sort(
    compareCodeUnits,
  );
  while (pending.length) {
    const [axis, choice] = pending.shift()!;
    const names: string[] = Object.keys(choice.options).sort(compareCodeUnits);
    if (chosen.has(axis) || !names.length) {
      // Two axes of one name leave the first, and one without options has none to draw.
      block(choice);
      errors.push(
        familyFinding(
          "model.draw",
          "range",
          ["choices", axis],
          null,
          "A draw needs unique axes with at least one option.",
          "Give each axis its own name and options.",
        ),
      );
      continue;
    }
    if (
      choice.value === undefined &&
      draw.seed === undefined &&
      draw.unseeded !== "midpoint"
    )
      errors.push(familyFinding("model.draw", "range", ["choices", axis], null,
        "The axis has no selection policy.", "Supply a choice, a seed or the unseeded midpoint policy."));
    let name: string | undefined = choice.value;
    if (name !== undefined && !Object.hasOwn(choice.options, name)) {
      errors.push({ ...familyFinding("model.draw", "range", ["choices", axis, "value"], name,
        `Unknown option on ${axis}`, `Choose one of ${names.join(", ")}.`),
        feasible: { kind: "alternatives", values: names } });
      name = undefined;
    }
    let fits: boolean = true;
    if (name === undefined) {
      // Only an axis left open to the seed is drawn by it.
      const seeded: boolean = choice.value === undefined &&
        draw.seed !== undefined;
      const reasons: string[] = [];
      const eligible: string[] = [];
      // An invalid sibling has its own finding. It cannot disqualify every
      // option of this axis merely because it follows in sorted order.
      const rest = pending.filter(([, sibling]) =>
        sibling.value === undefined
          ? Object.keys(sibling.options).length > 0
          : Object.hasOwn(sibling.options, sibling.value),
      );
      for (loose of [false, true]) {
        if (eligible.length) break;
        reasons.length = 0;
        conflicts.clear();
        for (const candidate of names) {
          const reason = check(
            axis,
            candidate,
            choice.options[candidate]!,
            rest,
          );
          if (reason) reasons.push(`${candidate}: ${reason}`);
          else {
            eligible.push(candidate);
            if (!seeded) break;
          }
        }
      }
      fits = eligible.length > 0;
      if (!fits) {
        block(choice);
        const key = conflicts.size === 1 ? [...conflicts][0] : undefined;
        const value = key === undefined ? undefined : draw.fixed?.[key];
        errors.push(
          familyFinding(
            "model.draw",
            "range",
            key !== undefined && value !== undefined
              ? ["fixed", key]
              : ["choices", axis],
            value ?? null,
            reasons.join(". "),
            "Supply measurements compatible with an available option.",
          ),
        );
      }
      name =
        fits ? eligible[seeded ? Math.floor(random("axis", axis) * eligible.length) : 0]! : names[0]!;
    }
    const option = choice.options[name]!;
    chosen.set(axis, { name, option });
    // The conflict of an option that fits nothing is told, and does not disqualify others.
    if (fits) selected.set(axis, { name, option });
    pending.unshift(...axes(option.choices));
  }
  return chosen;

  function block(choice: Choice): void {
    for (const option of Object.values(choice.options)) {
      for (
        const group of
        [option.limits, option.figures, option.bands, option.laws, option.fixed, option.narrows]
      )
        for (const key of Object.keys(group ?? {})) unavailable.add(key);
      for (const child of Object.values(option.choices ?? {})) block(child);
    }
  }

  function axes(choices: Option["choices"]): Axis[] {
    return Object.entries(choices ?? {}).sort(([a], [b]) =>
      a < b ? -1 : a === b ? 0 : 1,
    );
  }

  function collect(rows: Axis[], conditional: boolean = false): void {
    for (const [, choice] of rows) for (
      const [name, option] of
      Object.entries(choice.options)
    ) {
      const varies: boolean = conditional ||
        choice.value === undefined ||
        !Object.hasOwn(choice.options, choice.value);
      const possible: boolean = varies || choice.value === name;
      for (
        const group of
        [option.limits, option.figures, option.bands, option.laws, option.fixed]
      )
        for (const key of Object.keys(group ?? {})) {
          local.add(key);
          if (varies) variable.add(key);
        }
      if (varies)
        for (const key of Object.keys(option.narrows ?? {})) variable.add(key);
      if (possible) collect(axes(option.choices), varies);
    }
  }

  // Attribute a failed search to a fixed input only if all leaf refusals
  // identify the same measurement, including nested choices.
  function reject(reason: string, key?: string): string {
    conflicts.add(key);
    return reason;
  }

  function check(
    axis: string,
    name: string,
    option: Option,
    rest: Axis[],
  ): string | null {
    if (selected.has(axis)) return reject(`repeated choice ${axis}`);
    selected.set(axis, { name, option });
    try {
      const [head, ...tail] = [...axes(option.choices), ...rest];
      if (!head) return conflict();
      const [next, choice] = head;
      const keys: string[] = choice.value === undefined
        ? Object.keys(choice.options).sort(compareCodeUnits)
        : [choice.value];
      const reasons: Set<string> = new Set();
      if (!keys.length) return reject(`empty choice ${next}`);
      for (const key of keys) {
        if (!Object.hasOwn(choice.options, key))
          return reject(`unknown ${next} option ${key}`);
        const reason = check(next, key, choice.options[key]!, tail);
        if (!reason) return null;
        reasons.add(reason);
      }
      return `${next} has no eligible options (${[...reasons].join(", ")})`;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return reject(error.message);
    } finally {
      selected.delete(axis);
    }
  }

  function conflict(): string | null {
    for (const key of keys) {
      let fixed: number | undefined = Object.hasOwn(draw.fixed ?? {}, key)
        ? draw.fixed?.[key]
        : undefined;
      let spec = Object.hasOwn(draw.bands ?? {}, key)
        ? draw.bands?.[key]
        : undefined;
      let limit = Object.hasOwn(draw.limits ?? {}, key)
        ? draw.limits?.[key]
        : undefined;
      let law = Object.hasOwn(draw.laws ?? {}, key);
      let figure: number | undefined;
      let supplied: boolean = false;
      const narrows: IAutoMovieModelBand[] = [];
      for (const { option } of selected.values()) {
        const value = Object.hasOwn(option.fixed ?? {}, key)
          ? option.fixed?.[key]
          : undefined;
        if (value !== undefined) {
          if (fixed !== undefined && fixed !== value)
            return reject(`conflicting values for ${key}`);
          fixed = value;
          supplied = true;
        }
        if (Object.hasOwn(option.figures ?? {}, key)) {
          if (figure !== undefined)
            return reject(`multiple figures for ${key}`);
          figure = option.figures?.[key];
        }
        if (Object.hasOwn(option.limits ?? {}, key)) {
          if (limit) return reject(`multiple measurement limits for ${key}`);
          limit = option.limits?.[key];
        }
        if (Object.hasOwn(option.bands ?? {}, key)) spec = option.bands?.[key];
        if (Object.hasOwn(option.laws ?? {}, key)) law = true;
        if (Object.hasOwn(option.narrows ?? {}, key))
          narrows.push(option.narrows![key]!);
      }
      if (Object.hasOwn(draw.wearer ?? {}, key)) {
        if (supplied || spec || law || figure !== undefined || narrows.length)
          return reject(`conflicting wearer source for ${key}`);
        supplied = true;
      }
      if (
        !loose &&
        fixed !== undefined &&
        figure !== undefined &&
        fixed !== figure
      )
        return reject(`${key} differs from the published figure`, key);
      if (limit) {
        if (
          fixed === undefined &&
          limit.required &&
          !spec &&
          !law &&
          figure === undefined
        )
          return reject(`missing ${key} from ${sourceText(limit.source)}`);
      }
      if (limit && fixed !== undefined) {
        const { minimum, maximum, open, whole } = limit;
        if ((whole &&
          !Number.isSafeInteger(fixed)) || (typeof minimum === "number" && (fixed < minimum ||
            (fixed === minimum && (open === "minimum" || open === "both")))) ||
          (typeof maximum === "number" && (fixed > maximum ||
            (fixed === maximum && (open === "maximum" || open === "both")))))
          return reject(`${key} outside ${sourceText(limit.source)}`, key);
      }
      if (spec && figure === undefined) {
        const band = modelBand(spec);
        let low: number = band.minimum;
        let high: number = band.maximum;
        let whole: boolean = !!band.whole;
        for (const narrow of narrows) {
          modelBand(narrow);
          low = Math.max(low, narrow.minimum);
          high = Math.min(high, narrow.maximum);
          whole ||= !!narrow.whole;
        }
        if (low > high || (fixed !== undefined && ((whole &&
          !Number.isSafeInteger(fixed)) ||
          ((fixed < low ||
            fixed > high) &&
            (!loose ||
            wrongSide(fixed, low)))))) {
          return reject(`${key} outside ${sourceText(band.source)}`, key);
        }
      } else if (
        fixed !== undefined &&
        !supplied &&
        !law &&
        !limit &&
        figure === undefined &&
        local.has(key)
      )
        return reject(`inactive ${key}`);
    }
    return null;
  }
}
type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Choice = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelChoice>;

type Option = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelOption>;
