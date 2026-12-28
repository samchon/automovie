import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDraw,
  IAutoMovieModelReader,
} from "@automovie/interface";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Decide the sizes and options of one draw under what its occurrence states.
 *
 * What is free without a seed takes the middle of its band or the first option that fits. Unless
 * the draw asks for that, each is told as a warning, because the part still has a size.
 *
 * @param seed Seed of the occurrence, or undefined where nothing around it has one.
 * @param stated The sizes that are stated, each of which is the size.
 */
export function resolvePartDraw(
  draw: IAutoMovieModelDraw,
  seed: number | undefined,
  stated: Readonly<Record<string, number>>,
): IResolvedPartDraw {
  const drawn = AutoMovieGeometryModel.resolveDraw({ ...draw, seed, fixed: stated });
  const errors: Finding[] = [];
  const warnings: Finding[] = [...(drawn.warnings ?? [])];
  if (!drawn.success)
    for (const error of drawn.errors)
      if (error.kind === "missing" && seed === undefined && draw.unseeded === undefined)
        warnings.push({ ...error, severity: "warning" });
      else errors.push(error);
  const values: Record<string, number> = {};
  for (const [name, value] of Object.entries(drawn.value?.dimensions ?? {}))
    if (value !== undefined) values[name] = value;
  return {
    values,
    choices: drawn.value?.provenance.models ?? {},
    errors,
    warnings,
  };
}

interface IResolvedPartDraw {
  /** Every size that has a value, by name. */
  readonly values: Readonly<Record<string, number>>;

  /** The chosen option of each axis. */
  readonly choices: Readonly<Record<string, string>>;

  /** What is wrong, at its place in the draw. */
  readonly errors: readonly Finding[];
  readonly warnings: readonly Finding[];
}
