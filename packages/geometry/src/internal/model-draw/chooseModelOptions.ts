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
import type { IModelRange } from "./IModelRange";
import { leavesModelRange } from "./leavesModelRange";
import { limitMinimum } from "./limitMinimum";
import { modelBound } from "./modelBound";
import { narrowModelRange } from "./narrowModelRange";
import { prepareModelBands } from "./prepareModelBands";
import { sourceText } from "./sourceText";
import { wrongSide } from "./wrongSide";

// Prove eligibility using only declared intervals, owners and authored values.
// A future axis may replace a band. Stop at the first compatible completion
// of a candidate, without drawing a dimension or weighting it by child count.
/**
 * Choose an option of each axis. An axis without a usable choice takes its first option
 * that fits the others, and its first option of all where none fits. An option whose bands
 * or figures a stated size leaves comes into question only where no other one fits. The
 * sizes of the option and of the open axes coupled to it decide that. A size that an
 * earlier axis has settled so, or that an independent axis cannot meet, does not. A seed
 * counts every size, so where one is left it draws from all that a relaxed draw admits. The
 * sizes of an axis where none fits go to `unavailable`, since the finding of the axis already explains them.
 */
export function chooseModelOptions(
  draw: Draw, random: (kind: string, name: string) => number,
  errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[],
  unavailable: Set<string>,
  constants: Map<object, IModelMeasure> = new Map(),
  rangeOf: ReturnType<typeof prepareModelBands> = prepareModelBands(constants),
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
  /** Whether a seed draws the axis under trial. */
  let seeded: boolean = false;
  /** The axis under trial, the axes still open beside it and the sizes they share with it. */
  let trial: Choice | undefined;
  let open: readonly Axis[] = [];
  let coupled: ReadonlySet<number> | undefined;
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
  /** Keys of the options under trial, once for each option that touches one. */
  const trialKeys: number[] = [];
  /** Keys whose settled suppliers are not judged yet, and those judged with a fault. */
  const unsettled: Set<number> = new Set(keys.keys());
  const troubled: Map<number, IVerdict> = new Map();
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
      seeded = choice.value === undefined && draw.seed !== undefined;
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
      trial = choice;
      open = rest;
      coupled = undefined;
      settle();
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
      for (const delta of prepared.deltas) {
        keyOps[delta.keyIndex]!.push(delta);
        unsettled.add(delta.keyIndex);
      }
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
      // A stated option leaves the others without a say.
      const names: readonly string[] =
        target.value !== undefined && Object.hasOwn(target.options, target.value)
          ? [target.value]
          : optionNamesOf(target);
      for (const name of names) {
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
  interface IRefusal {
    readonly reason: string;
    readonly key?: string;
    readonly keyIndex?: number;
  }
  interface IGathered {
    /** Two suppliers of one size, which no further option can undo. */
    readonly refusal?: IRefusal;
    readonly fixed?: number;
    readonly spec?: Spec;
    readonly limit?: Limit;
    readonly law: boolean;
    readonly figure?: number;
    readonly supplied: boolean;
    readonly narrows: readonly Narrow[];
  }
  interface IVerdict {
    /** What no trial admits. */
    readonly refusal?: IRefusal;
    /** What only a strict trial refuses, since a stated size leaves its band or figure. */
    readonly strained?: IRefusal;
    /** Whether a stated size has no reader among these options. */
    readonly inactive: boolean;
  }

  // Attribute a failed search to a fixed input only if all leaf refusals
  // identify the same measurement, including nested choices.
  function reject(reason: string, key?: string, keyIndex?: number): IFailure {
    conflicts.add(key);
    return { reason, keyIndex };
  }

  function refuse({ reason, key, keyIndex }: IRefusal): IFailure {
    return reject(reason, key, keyIndex);
  }

  /** Whether this trial keeps a stated size inside the band and figure of this key. */
  function strictOn(k: number): boolean {
    if (loose) return false;
    if (seeded) return true;
    return (coupled ??= coupledKeys()).has(k);
  }

  /** Keys that the axis under trial shares, directly or through other open axes. */
  function coupledKeys(): ReadonlySet<number> {
    const found: Set<number> = new Set(choiceTouchedKeys(trial!));
    let left: readonly ReadonlySet<number>[] = open.map(([, choice]) => choiceTouchedKeys(choice));
    let size: number;
    do {
      size = left.length;
      left = left.filter((touched) => {
        for (const k of touched) if (found.has(k)) {
          for (const other of touched) found.add(other);
          return false;
        }
        return true;
      });
    } while (left.length < size);
    return found;
  }

  /** What the inputs, the settled options and those under trial say of one size. */
  function gather(k: number): IGathered {
    const key: string = keys[k]!;
    let fixed: number | undefined = baseFixed[k];
    let spec: Spec | undefined = baseSpec[k];
    let limit: Limit | undefined = baseLimit[k];
    let law: boolean = baseLaw[k]!;
    let figure: number | undefined;
    let supplied: boolean = false;
    const narrows: Narrow[] = [];
    const twice = (reason: string): IGathered =>
      ({ refusal: { reason: `${reason} for ${key}`, keyIndex: k }, law, supplied, narrows });
    for (const op of keyOps[k]!) {
      if (op.hasFixed && op.fixed !== undefined) {
        if (fixed !== undefined && fixed !== op.fixed) return twice("conflicting values");
        fixed = op.fixed;
        supplied = true;
      }
      if (op.hasFigure) {
        if (figure !== undefined) return twice("multiple figures");
        figure = op.figure;
      }
      if (op.hasLimit) {
        if (limit) return twice("multiple measurement limits");
        limit = op.limit;
      }
      if (op.hasBand) spec = op.band;
      if (op.hasLaw) law = true;
      if (op.narrow !== undefined) narrows.push(op.narrow);
    }
    if (baseWearer[k]) {
      if (supplied || spec || law || figure !== undefined || narrows.length)
        return twice("conflicting wearer source");
      supplied = true;
    }
    return { fixed, spec, limit, law, figure, supplied, narrows };
  }

  /**
   * Check only irrevocable conflicts on keys touched by the newly added option
   * (conflicts that no descendant or later sibling choice can undo).
   */
  function earlyConflict(deltas: readonly IKeyDelta[]): IFailure | null {
    for (const { keyIndex: k } of deltas) {
      const key: string = keys[k]!;
      const { refusal, fixed, figure, limit } = gather(k);
      if (refusal) return refuse(refusal);
      if (fixed === undefined) continue;
      if (figure !== undefined && fixed !== figure && strictOn(k))
        return reject(`${key} differs from the published figure`, key, k);
      if (limit && outside(fixed, limit))
        return reject(`${key} outside ${sourceText(limit.source)}`, key, k);
    }
    return null;
  }

  function outside(fixed: number, limit: NonNullable<Limit>): boolean {
    const { maximum, open, whole } = limit;
    const { minimum, minimumError } = limitMinimum(limit, constants);
    return (!!whole && !Number.isSafeInteger(fixed)) ||
      (typeof minimum === "number" && (open === "minimum" || open === "both"
        ? fixed <= minimum + minimumError
        : fixed < minimum - minimumError)) ||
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
    for (const delta of prepared.deltas) {
      keyOps[delta.keyIndex]!.push(delta);
      trialKeys.push(delta.keyIndex);
    }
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
      for (const delta of prepared.deltas) keyOps[delta.keyIndex]!.pop();
      trialKeys.length -= prepared.deltas.length;
      selectedAxes.delete(axis);
    }
  }

  /** Judge one size by all the options that now supply it. */
  function examine(k: number): IVerdict {
    const key: string = keys[k]!;
    try {
      const { refusal, fixed, spec, limit, law, figure, supplied, narrows } = gather(k);
      if (refusal) return { refusal, inactive: false };
      if (limit && fixed === undefined && limit.required && !spec && !law && figure === undefined)
        return {
          refusal: { reason: `missing ${key} from ${sourceText(limit.source)}`, keyIndex: k },
          inactive: false,
        };
      if (limit && fixed !== undefined && outside(fixed, limit))
        return {
          refusal: { reason: `${key} outside ${sourceText(limit.source)}`, key, keyIndex: k },
          inactive: false,
        };
      if (figure !== undefined)
        return {
          ...(fixed !== undefined && fixed !== figure && {
            strained: { reason: `${key} differs from the published figure`, key, keyIndex: k },
          }),
          inactive: false,
        };
      if (!spec)
        return { inactive: fixed !== undefined && !supplied && !law && !limit && keyLocal[k]! };
      let range: IModelRange = rangeOf(spec);
      for (const narrow of narrows) range = narrowModelRange(range, rangeOf(narrow));
      const { minimum, maximum, whole, source } = range.band;
      const missed: IRefusal = {
        reason: `${key} outside ${sourceText(source)}`, key, keyIndex: k,
      };
      if (minimum > maximum || (fixed !== undefined && whole && !Number.isSafeInteger(fixed)))
        return { refusal: missed, inactive: false };
      if (fixed === undefined || !leavesModelRange(fixed, range)) return { inactive: false };
      return wrongSide(fixed, minimum)
        ? { refusal: missed, inactive: false }
        : { strained: missed, inactive: false };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return { refusal: { reason: error.message }, inactive: false };
    }
  }

  /** Judge again only the sizes whose suppliers have settled since the last axis. */
  function settle(): void {
    for (const k of unsettled) {
      const verdict: IVerdict = examine(k);
      if (verdict.refusal || verdict.strained || verdict.inactive) troubled.set(k, verdict);
      else troubled.delete(k);
    }
    unsettled.clear();
  }

  /** Judge the sizes that this trial touches, beside the kept faults of the others. */
  function conflict(): IFailure | null {
    const touched: ReadonlySet<number> = new Set(trialKeys);
    const visits: number[] = [...new Set([...touched, ...troubled.keys()])].sort((a, b) => a - b);
    for (const k of visits) {
      const { refusal, strained, inactive }: IVerdict =
        touched.has(k) ? examine(k) : troubled.get(k)!;
      if (refusal) return refuse(refusal);
      // What an earlier axis has settled loosely is no fault of this candidate. A seed
      // draws from every option that a relaxed draw admits, so it still counts there.
      if (strained && (touched.has(k) || seeded) && strictOn(k)) return refuse(strained);
      if (inactive && !deferredKeys.has(k) && !unavailable.has(keys[k]!))
        return reject(`inactive ${keys[k]!}`, undefined, k);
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
