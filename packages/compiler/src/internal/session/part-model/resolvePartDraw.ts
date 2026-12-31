import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompiledModel,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Decide the sizes and options of one draw under what its occurrence states.
 *
 * What is free without a seed takes the middle of its band or the first option that fits. Unless
 * the draw asks for that, each is told as a warning, because the part still has a size.
 *
 * @param seed Seed of the occurrence, or undefined where nothing around it has one.
 * @param stated The sizes that are stated, each of which is the size.
 * @param explicitChoices Optional explicit option overrides by choice axis name, taking
 *   precedence over seeded or unseeded selection while leaving unrelated axes and bands intact.
 */
export function resolvePartDraw(
  draw: IAutoMovieModelDraw,
  seed: number | undefined,
  stated: Readonly<Record<string, number>>,
  explicitChoices?: Readonly<Record<string, string>>,
  measured?: IAutoMovieCompilerModelProvider.ICarrier["measured"],
): IResolvedPartDraw {
  const mergedChoices =
    explicitChoices !== undefined && Object.keys(explicitChoices).length > 0 && draw.choices !== undefined
      ? applyChoiceOverrides(draw.choices, explicitChoices)
      : draw.choices;
  const effectiveDraw: IAutoMovieModelDraw =
    mergedChoices === draw.choices ? draw : { ...draw, choices: mergedChoices };
  const drawn = AutoMovieGeometryModel.resolveDraw({ ...effectiveDraw, seed, fixed: stated }, measured, "axis");
  const errors: Finding[] = [];
  const warnings: Finding[] = [...(drawn.warnings ?? [])];
  if (!drawn.success)
    for (const error of drawn.errors)
      if (error.kind === "missing" && seed === undefined && draw.unseeded === undefined)
        warnings.push({ ...error, severity: "warning" });
      else errors.push(error);
  const values: Record<string, number> = {};
  for (const [name, value] of Object.entries(drawn.value?.dimensions ?? {}))
    if (value !== undefined) setOwnProperty(values, name, value);
  return {
    values,
    provenance: drawn.value?.provenance ?? { units: draw.units, models: {}, bands: {}, figures: {} },
    choices: drawn.value?.provenance.models ?? {},
    errors,
    warnings,
  };
}

function applyChoiceOverrides(
  choices: Readonly<Record<string, IAutoMovieModelChoice<string, string>>>,
  overrides: Readonly<Record<string, string>>,
): Readonly<Record<string, IAutoMovieModelChoice<string, string>>> {
  let changed: boolean = false;
  const out: Record<string, IAutoMovieModelChoice<string, string>> = {};
  for (const [axis, choice] of Object.entries(choices)) {
    const hasOverride: boolean = Object.hasOwn(overrides, axis);
    let optionsChanged: boolean = false;
    const nextOptions: Record<string, IAutoMovieModelOption<string>> = {};
    for (const [optName, opt] of Object.entries(choice.options)) {
      if (opt.choices !== undefined) {
        const sub = applyChoiceOverrides(opt.choices, overrides);
        if (sub !== opt.choices) {
          optionsChanged = true;
          setOwnProperty(nextOptions, optName, { ...opt, choices: sub });
          continue;
        }
      }
      setOwnProperty(nextOptions, optName, opt);
    }
    if (hasOverride || optionsChanged) {
      changed = true;
      setOwnProperty(out, axis, {
        ...choice,
        ...(hasOverride ? { value: overrides[axis] } : {}),
        ...(optionsChanged ? { options: nextOptions } : {}),
      });
    } else {
      setOwnProperty(out, axis, choice);
    }
  }
  return changed ? out : choices;
}

interface IResolvedPartDraw {
  readonly provenance: IAutoMovieCompiledModel.IProvenance;

  /** Every size that has a value, by name. */
  readonly values: Readonly<Record<string, number>>;

  /** The chosen option of each axis. */
  readonly choices: Readonly<Record<string, string>>;

  /** What is wrong, at its place in the draw. */
  readonly errors: readonly Finding[];
  readonly warnings: readonly Finding[];
}
