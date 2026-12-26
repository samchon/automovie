import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanAppearanceModel } from "../appearance-model/IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "../appearance-model/IHumanAppearanceSource";
import { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import { prepareHumanAppearanceModel } from "../appearance-model/prepareHumanAppearanceModel";
import { prepareHumanTexturedSkin } from "../skin-appearance/prepareHumanTexturedSkin";
import { humanFinding } from "./humanFinding";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;
type IAuthor = Parameters<typeof dressHumanSkin>[1];
type IFinding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type IResult<T> = IAutoMovieResult<T, IFinding, null>;
type IQuery<T> = (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IInput>) => IResult<T>;

interface IInput {
  readonly preparation: IPreparation;
  readonly author: IAuthor;
  readonly size: number;
  readonly installed?: readonly (readonly [string, string] | null)[];
}

type IModel = Pick<IAutoMovieModel, "parts" | "materials" | "images">;
interface ILayer extends IModel, Pick<IHumanAppearanceModel, "losses" | "findings"> {
  readonly id: string;
  readonly colors?: number[] | Float32Array;
}

interface IBase extends IHumanAppearanceModel {
  readonly finish: IHumanAppearanceModel["findings"];
}

/**
 * The paint and the hair before the first selected group depend only on the
 * bound person and their own inputs. Retain the remaining parts and any
 * changed scalp colours separately, without another copy of the body, its
 * physical rows or the paint charts per attachment revision.
 */
export function installHumanAppearance(
  registry: IAutoMovieCompilerRegistry,
  read: (context: IAutoMovieCompilerQueryContext, input: IPreparation) => IResult<IAutoMovieHumanPreparedSkin>,
  factories?: IAutoMovieHumanPartFactories,
): (
  context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IInput>,
) => IResult<IAutoMovieModelProducts.IAppearance> {
  const base: IQuery<IBase> = registry.register<IInput, IBase, IAutoMovieModelReader.Finding>({
    name: "human.appearanceSurface",
    execute: (context: IAutoMovieCompilerQueryContext, { input: { preparation, author, size } }: IAutoMovieCompilerContentKey<IInput>): IResult<IBase> => {
      const result: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
      if (!result.success) return result;
      const skin: IAutoMovieHumanPreparedSkin = result.value;
      try {
        const painted: Pick<IHumanAppearanceModel, "model" | "findings"> = !author.pigmentation && !author.appearance?.skin
          ? { model: skin.model, findings: [] }
          : prepareHumanTexturedSkin(skin, { ...author, head: preparation.parameters.head }, size);
        const hair: IHumanAppearanceSource | undefined = author.appearance;
        const drawn: IHumanAppearanceModel = hair?.hair || hair?.browPair || hair?.lashPair
          ? prepareHumanAppearanceModel(skin, painted)(hair)
          : { model: painted.model, losses: [], findings: [] };
        return { success: true, value: { ...drawn, finish: painted.findings } };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return {
          success: true, value: { model: skin.model, losses: [], finish: [], findings: [] },
          warnings: [fallback(error)],
        };
      }
    },
  });
  const bake: IQuery<ILayer | IAutoMovieModelProducts.IAppearance> = registry.register<IInput, ILayer | IAutoMovieModelProducts.IAppearance, IAutoMovieModelReader.Finding>({
    name: "human.appearance",
    execute: (context: IAutoMovieCompilerQueryContext, { input }: IAutoMovieCompilerContentKey<IInput>): IResult<ILayer | IAutoMovieModelProducts.IAppearance> => {
      const { preparation, author, size, installed } = input;
      const { prior, rest } = layers(input);
      const id: string = context.digest({ bind: preparation.identity, author, size, ...(installed && { installed }) });
      if (!rest) {
        const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
        if (!skin.success) return skin;
        try {
          const { model, losses, findings } = dressHumanSkin(skin.value, { ...author, head: preparation.parameters.head }, size);
          return { success: true, value: { model: { ...model, id }, losses }, warnings: findings.map(diagnostic) };
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          return { success: true, value: { model: skin.value.model, losses: [] }, warnings: [fallback(error)] };
        }
      }
      const before: IResult<IBase> = base(context, { input: prior });
      if (!before.success) return before;
      if (before.warnings?.length) return { success: true, value: { model: before.value.model, losses: [] }, warnings: before.warnings };
      const result: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
      if (!result.success) return result;
      const { model } = before.value;
      try {
        const changed: IHumanAppearanceModel = prepareHumanAppearanceModel(result.value, before.value, factories)(rest);
        const body: IAutoMovieModel["parts"][number] | undefined = changed.model.parts.find((part: IAutoMovieModel["parts"][number]): boolean => part.id === "body");
        const colors: ILayer["colors"] = rest.hair && body?.geometry.type === "mesh" && !model.parts.includes(body)
          ? body.geometry.mesh.colors : undefined;
        return {
          success: true,
          value: {
            id, losses: changed.losses, findings: changed.findings,
            parts: changed.model.parts.slice(model.parts.length),
            materials: changed.model.materials.slice(model.materials.length),
            ...(changed.model.images && { images: changed.model.images.slice(model.images?.length ?? 0) }),
            ...(colors && { colors }),
          },
        };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return { success: true, value: { model: result.value.model, losses: [] }, warnings: [fallback(error)] };
      }
    },
  });

  return (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IInput>): IResult<IAutoMovieModelProducts.IAppearance> => {
    const result: ReturnType<typeof bake> = bake(context, key);
    if (!result.success) return result;
    if ("model" in result.value) return { ...result, value: result.value };
    const before: IResult<IBase> = base(context, { input: layers(key.input).prior });
    if (!before.success) return before;
    const { model, finish, findings, losses } = before.value;
    if (before.warnings?.length)
      return { success: true, value: { model, losses }, warnings: before.warnings };
    const layer: ILayer = result.value;
    const { colors } = layer;
    const parts: IAutoMovieModel["parts"] = colors ? model.parts.map((part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] =>
      part.id === "body" && part.geometry.type === "mesh"
        ? { ...part, geometry: { ...part.geometry, mesh: { ...part.geometry.mesh, colors } } }
        : part) : model.parts;
    const problems: ILayer["findings"] = layer.findings.filter(({ path }: ILayer["findings"][number]): boolean => path.startsWith("$.appearance.attachments."));
    const notices: ILayer["findings"] = layer.findings.filter(({ path }: ILayer["findings"][number]): boolean => !path.startsWith("$.appearance.attachments."));
    return {
      success: true,
      value: {
        model: {
          ...model, id: layer.id,
          parts: [...parts, ...layer.parts], materials: [...model.materials, ...layer.materials],
          ...(layer.images && { images: [...model.images ?? [], ...layer.images] }),
        },
        losses: [...losses, ...layer.losses],
      },
      warnings: [...finish, ...problems, ...findings, ...notices].map(diagnostic),
    };
  };
}

/** Preserve the drawing order of the scalp, brows and lashes. */
function layers(input: IInput): { prior: IInput; rest?: IHumanAppearanceSource } {
  const { author, preparation, size } = input;
  const source: IHumanAppearanceSource | undefined = author.appearance;
  if (!source?.attachments?.length) return { prior: input };
  const scalp: boolean = source.attachments.some(({ region }: typeof source.attachments[number]): boolean => region === "scalp");
  const brows: boolean = scalp || source.attachments.some(({ region }: typeof source.attachments[number]): boolean => region === "brow");
  const { skin, hair, browPair, lashPair, attachments } = source;
  return {
    prior: { preparation, size, author: { ...author, appearance: { skin, ...!scalp && { hair }, ...!brows && { browPair } } } },
    rest: { attachments, skin, ...scalp && { hair }, ...brows && { browPair }, lashPair },
  };
}

function diagnostic({ path, reason }: IHumanAppearanceModel["findings"][number]): IFinding {
  return notice(path.startsWith("$.appearance.attachments.")
    ? ["human", "parameters", ...path.split(".").slice(1).map((key: string): string | number => /^\d+$/u.test(key) ? Number(key) : key)]
    : ["human", "parameters"], "an appearance that can be drawn as it is", `${path}: ${reason}`, path);
}

function fallback(error: RangeError): IFinding {
  return notice(["human", "parameters"], "a skin and hair configuration that can be drawn",
    `${error.message}. The person is drawn without any authored appearance.`, error.message);
}

function notice(
  segments: readonly (string | number)[], expected: string, reason: string, value: number | string,
): IFinding {
  return { ...humanFinding("human.appearance", "range", segments, expected, reason, value), severity: "warning" };
}
