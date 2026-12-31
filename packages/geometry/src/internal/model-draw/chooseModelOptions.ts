import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { familyFinding } from "../family/familyFinding";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelMeasure } from "./IModelMeasure";
import { modelBand } from "./modelBand";
import { modelBound } from "./modelBound";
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
  constants?: Map<object, IModelMeasure>,
): Map<string, ISelection> {
  type Axis = [string, Choice];
  type Spec = NonNullable<Draw["bands"]>[string];
  type Limit = NonNullable<Draw["limits"]>[string];
  interface IKeyDelta {
    readonly keyIndex: number;
    readonly hasFixed: boolean;
    readonly fixed: number | undefined;
    readonly hasFigure: boolean;
    readonly figure: number | undefined;
    readonly hasLimit: boolean;
    readonly limit: Limit | undefined;
    readonly hasBand: boolean;
    readonly band: Spec | undefined;
    readonly hasLaw: boolean;
    readonly narrow: Narrow | undefined;
  }
  interface IPreparedOption {
    readonly childAxes: readonly Axis[];
    readonly deltas: readonly IKeyDelta[];
    readonly figures: ReadonlyMap<string, number> | undefined;
    readonly invalidFigures: readonly [string, string][];
  }
  const chosen: Map<string, ISelection> = new Map();
  /** The chosen options that later axes have to fit, and the candidate under trial. */
  const selectedAxes: Set<string> = new Set();
  const pending: Axis[] = axes(draw.choices);
  const local: Set<string> = new Set();
  const variable: Set<string> = new Set();
  const conflicts: Set<string | undefined> = new Set();
  const choiceOptionNames: Map<Choice, readonly string[]> = new Map();
  const optionsByChoice = new Map<Choice, ReadonlyMap<string, Option>>();
  const rawOptionAxes: Map<Option, readonly Axis[]> = new Map();
  const seenOptions: Map<Option, number> = new Map();
  const choiceTouchedCache: Map<Choice, ReadonlySet<number>> = new Map();
  /** Whether a stated size may leave the bands and figures of the options under trial. */
  let loose: boolean = false;
  collect(pending);
  // Only dimensions a pending choice can change affect eligibility.
  // Validate invariant measurements once at their source in drawModel.
  const keys: string[] = Object.keys(draw.units).filter((key: string) => variable.has(key)).sort(
    compareCodeUnits,
  );
  const keyIndexByName: Map<string, number> = new Map(
    keys.map((key, index) => [key, index]),
  );
  const baseFixed: (number | undefined)[] = keys.map((key) =>
    Object.hasOwn(draw.fixed ?? {}, key) ? draw.fixed?.[key] : undefined,
  );
  const baseSpec: (Spec | undefined)[] = keys.map((key) =>
    Object.hasOwn(draw.bands ?? {}, key) ? draw.bands?.[key] : undefined,
  );
  const baseLimit: (Limit | undefined)[] = keys.map((key) =>
    Object.hasOwn(draw.limits ?? {}, key) ? draw.limits?.[key] : undefined,
  );
  const baseLaw: boolean[] = keys.map((key) =>
    Object.hasOwn(draw.laws ?? {}, key),
  );
  const baseWearer: boolean[] = keys.map((key) =>
    Object.hasOwn(draw.wearer ?? {}, key),
  );
  const keyLocal: boolean[] = keys.map((key) => local.has(key));
  const preparedOptions: Map<Option, IPreparedOption> = new Map();
  const keyOps: IKeyDelta[][] = keys.map(() => []);
  const emptyDeferred: ReadonlySet<number> = new Set();
  /** Keys that an omitted unknown sibling may supply on its own turn. */
  let deferredKeys: ReadonlySet<number> = emptyDeferred;
  while (pending.length) {
    const [axis, choice] = pending.shift()!;
    const names: readonly string[] = optionNamesOf(choice);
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
      errors.push(familyFinding("model.draw", "missing", ["choices", axis], null,
        "The axis has no selection policy.", "Supply a choice, a seed or the unseeded midpoint policy."));
    let name: string | undefined = choice.value;
    if (name !== undefined && !Object.hasOwn(choice.options, name)) {
      errors.push({ ...familyFinding("model.draw", "range", ["choices", axis, "value"], name,
        `Unknown option on ${axis}`, `Choose one of ${names.join(", ")}.`),
        feasible: { kind: "alternatives", values: [...names] } });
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
      // option of this axis merely because it follows in sorted order, nor
      // treat a size that only that sibling can supply as inactive here.
      const rest: Axis[] = [];
      const deferred: Set<number> = new Set();
      for (const entry of pending) {
        const [, sibling] = entry;
        const valid: boolean =
          sibling.value === undefined
            ? optionNamesOf(sibling).length > 0
            : Object.hasOwn(sibling.options, sibling.value);
        if (valid) rest.push(entry);
        else collectDeferredKeys(sibling, deferred);
      }
      deferredKeys = deferred;
      try {
        for (loose of [false, true]) {
          if (eligible.length) break;
          reasons.length = 0;
          conflicts.clear();
          for (const candidate of names) {
            const failure = check(
              axis,
              optionOf(choice, candidate),
              rest,
            );
            if (failure) reasons.push(`${candidate}: ${failure.reason}`);
            else {
              eligible.push(candidate);
              if (!seeded) break;
            }
          }
        }
      } finally {
        deferredKeys = emptyDeferred;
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
    const option = optionOf(choice, name);
    const prepared: IPreparedOption = prepareOption(option);
    chosen.set(axis, { name, option, figures: prepared.figures });
    if (fits)
      for (const [key, reason] of prepared.invalidFigures) {
        unavailable.add(key);
        errors.push(familyFinding(
          "model.draw", "range", ["choices", axis, "options", name, "figures", key],
          null, reason, "Supply a closed figure in the declared unit.",
        ));
      }
    // The conflict of an option that fits nothing is told, and does not disqualify others.
    if (fits) {
      selectedAxes.add(axis);
      for (const delta of prepared.deltas) keyOps[delta.keyIndex]!.push(delta);
    }
    pending.unshift(...prepared.childAxes);
  }
  return chosen;

  function optionNamesOf(choice: Choice): readonly string[] {
    let names: readonly string[] | undefined = choiceOptionNames.get(choice);
    if (names === undefined) {
      names = Object.keys(choice.options).sort(compareCodeUnits);
      choiceOptionNames.set(choice, names);
    }
    return names;
  }

  // Eligibility, backtracking and the final choice must read the same declaration.
  function optionOf(choice: Choice, name: string): Option {
    let options = optionsByChoice.get(choice);
    if (options === undefined) {
      options = new Map(Object.entries(choice.options));
      optionsByChoice.set(choice, options);
    }
    return options.get(name)!;
  }

  function childAxesOf(option: Option): readonly Axis[] {
    let list: readonly Axis[] | undefined = rawOptionAxes.get(option);
    if (list === undefined) {
      list = axes(option.choices);
      rawOptionAxes.set(option, list);
    }
    return list;
  }

  function prepareOption(option: Option): IPreparedOption {
    const existing: IPreparedOption | undefined = preparedOptions.get(option);
    if (existing !== undefined) return existing;
    const childAxes: readonly Axis[] = childAxesOf(option);
    const fixedRec = option.fixed;
    const figureRec = option.figures;
    const figures = figureRec && new Map<string, number>();
    const invalidFigures: [string, string][] = [];
    if (figureRec && figures)
      for (const key of Object.keys(figureRec).sort(compareCodeUnits)) {
        const expression = figureRec[key];
        if (expression === undefined) continue;
        try {
          const unit = draw.units[key];
          if (unit === undefined || !Object.hasOwn(draw.units, key))
            throw new RangeError(`Unknown figure ${key}.`);
          const value: number = typeof expression === "number"
            ? expression
            : modelBound(expression, unit, constants).value;
          // The arithmetic of a figure can overflow.
          if (overflowsBinary64(value)) throw new RangeError("A figure must be finite.");
          figures.set(key, value);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          invalidFigures.push([key, error.message]);
        }
      }
    const limitRec = option.limits;
    const bandRec = option.bands;
    const lawRec = option.laws;
    const narrowRec = option.narrows;
    const touched: Set<number> = new Set();
    for (const group of [fixedRec, figureRec, limitRec, bandRec, lawRec, narrowRec]) {
      if (!group) continue;
      for (const key of Object.keys(group)) {
        const idx: number | undefined = keyIndexByName.get(key);
        if (idx !== undefined) touched.add(idx);
      }
    }
    const deltas: IKeyDelta[] = [];
    for (const idx of touched) {
      const key: string = keys[idx]!;
      const hasFixed: boolean = fixedRec !== undefined && Object.hasOwn(fixedRec, key);
      const hasFigure: boolean = figures?.has(key) ?? false;
      const hasLimit: boolean = limitRec !== undefined && Object.hasOwn(limitRec, key);
      const hasBand: boolean = bandRec !== undefined && Object.hasOwn(bandRec, key);
      const hasLaw: boolean = lawRec !== undefined && Object.hasOwn(lawRec, key);
      const narrow: Narrow | undefined =
        narrowRec !== undefined && Object.hasOwn(narrowRec, key) ? narrowRec[key] : undefined;
      deltas.push({
        keyIndex: idx,
        hasFixed,
        fixed: hasFixed ? fixedRec![key] : undefined,
        hasFigure,
        figure: figures?.get(key),
        hasLimit,
        limit: hasLimit ? limitRec![key] : undefined,
        hasBand,
        band: hasBand ? bandRec![key] : undefined,
        hasLaw,
        narrow,
      });
    }
    const prepared: IPreparedOption = { childAxes, deltas, figures, invalidFigures };
    preparedOptions.set(option, prepared);
    return prepared;
  }

  function collectDeferredKeys(choice: Choice, out: Set<number>): void {
    for (const option of Object.values(choice.options)) {
      for (
        const group of
        [option.limits, option.figures, option.bands, option.laws, option.fixed]
      ) {
        for (const key of Object.keys(group ?? {})) {
          const idx: number | undefined = keyIndexByName.get(key);
          if (idx !== undefined) out.add(idx);
        }
      }
      for (const [, child] of childAxesOf(option)) collectDeferredKeys(child, out);
    }
  }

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

  function choiceTouchedKeys(choice: Choice): ReadonlySet<number> {
    const existing: ReadonlySet<number> | undefined = choiceTouchedCache.get(choice);
    if (existing !== undefined) return existing;
    const touched: Set<number> = new Set();
    const visitChoice = (target: Choice): void => {
      for (const name of optionNamesOf(target)) {
        const opt: Option = optionOf(target, name);
        const prepared: IPreparedOption = prepareOption(opt);
        for (const delta of prepared.deltas) touched.add(delta.keyIndex);
        for (const [, child] of prepared.childAxes) visitChoice(child);
      }
    };
    visitChoice(choice);
    choiceTouchedCache.set(choice, touched);
    return touched;
  }

  function collect(rows: readonly Axis[], conditional: boolean = false): void {
    for (const [, choice] of rows) {
      const names: readonly string[] = optionNamesOf(choice);
      const varies: boolean = conditional ||
        choice.value === undefined ||
        !Object.hasOwn(choice.options, choice.value);
      for (const name of names) {
        const option: Option = optionOf(choice, name);
        const possible: boolean = varies || choice.value === name;
        const need: number = 1 | (possible ? 2 : 0) | (varies ? 4 : 0);
        const prev: number = seenOptions.get(option) ?? 0;
        if ((prev & need) === need) continue;
        seenOptions.set(option, prev | need);
        const needLocal: boolean = (prev & 1) === 0;
        const needVariable: boolean = varies && (prev & 4) === 0;
        if (needLocal || needVariable) {
          for (
            const group of
            [option.limits, option.figures, option.bands, option.laws, option.fixed]
          )
            for (const key of Object.keys(group ?? {})) {
              if (needLocal) local.add(key);
              if (needVariable) variable.add(key);
            }
        }
        if (needVariable)
          for (const key of Object.keys(option.narrows ?? {})) variable.add(key);
        if (possible && (varies ? (prev & 4) === 0 : (prev & 2) === 0))
          collect(childAxesOf(option), varies);
      }
    }
  }

  interface IFailure {
    readonly reason: string;
    readonly keyIndex: number | undefined;
  }

  // Attribute a failed search to a fixed input only if all leaf refusals
  // identify the same measurement, including nested choices.
  function reject(reason: string, key?: string, keyIndex?: number): IFailure {
    conflicts.add(key);
    return { reason, keyIndex };
  }

  /**
   * Check only irrevocable conflicts on keys touched by the newly added option
   * (conflicts that no descendant or later sibling choice can undo).
   */
  function earlyConflict(deltas: readonly IKeyDelta[]): IFailure | null {
    for (let d: number = 0; d < deltas.length; ++d) {
      const k: number = deltas[d]!.keyIndex;
      const key: string = keys[k]!;
      let fixed: number | undefined = baseFixed[k];
      let spec: Spec | undefined = baseSpec[k];
      let limit: Limit | undefined = baseLimit[k];
      let law: boolean = baseLaw[k]!;
      let figure: number | undefined;
      let supplied: boolean = false;
      let hasNarrow: boolean = false;
      const ops: readonly IKeyDelta[] = keyOps[k]!;
      for (let i: number = 0; i < ops.length; ++i) {
        const op: IKeyDelta = ops[i]!;
        if (op.hasFixed && op.fixed !== undefined) {
          if (fixed !== undefined && fixed !== op.fixed)
            return reject(`conflicting values for ${key}`, undefined, k);
          fixed = op.fixed;
          supplied = true;
        }
        if (op.hasFigure) {
          if (figure !== undefined)
            return reject(`multiple figures for ${key}`, undefined, k);
          figure = op.figure;
        }
        if (op.hasLimit) {
          if (limit) return reject(`multiple measurement limits for ${key}`, undefined, k);
          limit = op.limit;
        }
        if (op.hasBand) spec = op.band;
        if (op.hasLaw) law = true;
        if (op.narrow !== undefined) hasNarrow = true;
      }
      if (baseWearer[k]) {
        if (supplied || spec || law || figure !== undefined || hasNarrow)
          return reject(`conflicting wearer source for ${key}`, undefined, k);
      }
      if (
        !loose &&
        fixed !== undefined &&
        figure !== undefined &&
        fixed !== figure
      )
        return reject(`${key} differs from the published figure`, key, k);
      if (limit && fixed !== undefined && outside(fixed, limit))
        return reject(`${key} outside ${sourceText(limit.source)}`, key, k);
    }
    return null;
  }

  function outside(fixed: number, limit: NonNullable<Limit>): boolean {
    const { maximum, open, whole, unit } = limit;
    const minimum = limit.minimum !== null && typeof limit.minimum === "object"
      ? modelBound(limit.minimum, unit, constants).value
      : limit.minimum;
    return (!!whole && !Number.isSafeInteger(fixed)) ||
      (typeof minimum === "number" && (fixed < minimum ||
        (fixed === minimum && (open === "minimum" || open === "both")))) ||
      (typeof maximum === "number" && (fixed > maximum ||
        (fixed === maximum && (open === "maximum" || open === "both"))));
  }

  function check(
    axis: string,
    option: Option,
    rest: readonly Axis[],
  ): IFailure | null {
    if (selectedAxes.has(axis)) return reject(`repeated choice ${axis}`);
    const prepared: IPreparedOption = prepareOption(option);
    if (prepared.invalidFigures.length)
      return reject(prepared.invalidFigures.map(([key, reason]) => `${key}: ${reason}`).join(". "));
    selectedAxes.add(axis);
    for (const delta of prepared.deltas) keyOps[delta.keyIndex]!.push(delta);
    try {
      const early: IFailure | null = earlyConflict(prepared.deltas);
      if (early !== null) return early;
      const { childAxes } = prepared;
      let head: Axis | undefined;
      let tail: readonly Axis[];
      if (childAxes.length > 0) {
        head = childAxes[0];
        tail = rest.length > 0
          ? [...childAxes.slice(1), ...rest]
          : childAxes.slice(1);
      } else if (rest.length > 0) {
        head = rest[0];
        tail = rest.slice(1);
      } else return conflict();
      const [next, choice] = head!;
      const optionNames: readonly string[] = choice.value === undefined
        ? optionNamesOf(choice)
        : [choice.value];
      const reasons: Set<string> = new Set();
      if (!optionNames.length) return reject(`empty choice ${next}`);
      let commonKey: number | undefined;
      let uniformKey: boolean = true;
      for (let i: number = 0; i < optionNames.length; ++i) {
        const optName: string = optionNames[i]!;
        if (!Object.hasOwn(choice.options, optName))
          return reject(`unknown ${next} option ${optName}`);
        const failure: IFailure | null = check(next, optionOf(choice, optName), tail);
        if (!failure) return null;
        // Conflict-directed backjump: if the failure depends solely on one key that no
        // option of `choice` (nor its descendant choices) ever touches, no remaining option
        // of `choice` can resolve that conflict.
        if (
          i + 1 < optionNames.length &&
          failure.keyIndex !== undefined &&
          !choiceTouchedKeys(choice).has(failure.keyIndex)
        )
          return failure;
        reasons.add(failure.reason);
        if (failure.keyIndex === undefined) {
          uniformKey = false;
        } else if (commonKey === undefined) {
          commonKey = failure.keyIndex;
        } else if (commonKey !== failure.keyIndex) {
          uniformKey = false;
        }
      }
      return {
        reason: `${next} has no eligible options (${[...reasons].join(", ")})`,
        keyIndex: uniformKey ? commonKey : undefined,
      };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return reject(error.message);
    } finally {
      for (let i: number = prepared.deltas.length - 1; i >= 0; --i)
        keyOps[prepared.deltas[i]!.keyIndex]!.pop();
      selectedAxes.delete(axis);
    }
  }

  function conflict(): IFailure | null {
    for (let k: number = 0; k < keys.length; ++k) {
      const key: string = keys[k]!;
      let fixed: number | undefined = baseFixed[k];
      let spec: Spec | undefined = baseSpec[k];
      let limit: Limit | undefined = baseLimit[k];
      let law: boolean = baseLaw[k]!;
      let figure: number | undefined;
      let supplied: boolean = false;
      const narrows: Narrow[] = [];
      const ops: readonly IKeyDelta[] = keyOps[k]!;
      for (let i: number = 0; i < ops.length; ++i) {
        const op: IKeyDelta = ops[i]!;
        if (op.hasFixed && op.fixed !== undefined) {
          if (fixed !== undefined && fixed !== op.fixed)
            return reject(`conflicting values for ${key}`, undefined, k);
          fixed = op.fixed;
          supplied = true;
        }
        if (op.hasFigure) {
          if (figure !== undefined)
            return reject(`multiple figures for ${key}`, undefined, k);
          figure = op.figure;
        }
        if (op.hasLimit) {
          if (limit) return reject(`multiple measurement limits for ${key}`, undefined, k);
          limit = op.limit;
        }
        if (op.hasBand) spec = op.band;
        if (op.hasLaw) law = true;
        if (op.narrow !== undefined) narrows.push(op.narrow);
      }
      if (baseWearer[k]) {
        if (supplied || spec || law || figure !== undefined || narrows.length)
          return reject(`conflicting wearer source for ${key}`, undefined, k);
        supplied = true;
      }
      if (
        !loose &&
        fixed !== undefined &&
        figure !== undefined &&
        fixed !== figure
      )
        return reject(`${key} differs from the published figure`, key, k);
      if (limit) {
        if (
          fixed === undefined &&
          limit.required &&
          !spec &&
          !law &&
          figure === undefined
        )
          return reject(`missing ${key} from ${sourceText(limit.source)}`, undefined, k);
      }
      if (limit && fixed !== undefined && outside(fixed, limit))
        return reject(`${key} outside ${sourceText(limit.source)}`, key, k);
      if (spec && figure === undefined) {
        const band = modelBand(spec, constants);
        let low: number = band.minimum;
        let high: number = band.maximum;
        let whole: boolean = !!band.whole;
        for (const narrow of narrows) {
          const checked = modelBand(narrow, constants);
          low = Math.max(low, checked.minimum);
          high = Math.min(high, checked.maximum);
          whole ||= !!checked.whole;
        }
        if (low > high || (fixed !== undefined && ((whole &&
          !Number.isSafeInteger(fixed)) ||
          ((fixed < low ||
            fixed > high) &&
            (!loose ||
            wrongSide(fixed, low)))))) {
          return reject(`${key} outside ${sourceText(band.source)}`, key, k);
        }
      } else if (
        fixed !== undefined &&
        !supplied &&
        !law &&
        !limit &&
        figure === undefined &&
        keyLocal[k] &&
        !deferredKeys.has(k) &&
        !unavailable.has(key)
      )
        return reject(`inactive ${key}`, undefined, k);
    }
    return null;
  }
}
type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Choice = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelChoice>;

type Option = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelOption>;
interface ISelection {
  readonly name: string;
  readonly option: Option;
  readonly figures: ReadonlyMap<string, number> | undefined;
}
type Narrow = NonNullable<NonNullable<Option["narrows"]>[string]>;
