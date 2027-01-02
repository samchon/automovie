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
import type { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import { prepareHumanAppearanceModel } from "../appearance-model/prepareHumanAppearanceModel";
import type { IHumanPaintRevision } from "../skin-appearance/IHumanPaintRevision";
import type { IHumanTexturePaint } from "../skin-appearance/IHumanTexturePaint";
import { coatHumanSkin } from "../skin-appearance/coatHumanSkin";
import { paintHumanTexture } from "../skin-appearance/paintHumanTexture";
import { drawHumanSkinGrain } from "../skin-relief/drawHumanSkinGrain";
import { humanFinding } from "./humanFinding";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;
type IAuthor = Parameters<typeof dressHumanSkin>[1];
type IFinding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type IResult<T> = IAutoMovieResult<T, IFinding, null>;
type IQuery<T> = (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<IInput>,
) => IResult<T>;

interface IInput {
  readonly preparation: IPreparation;
  readonly author: IAuthor;
  readonly size: number;
  readonly installed?: readonly (readonly [string, string] | null)[];
}

interface IGrainKey {
  readonly seed: number;
  readonly pores: number;
}

/** A session owns the reader for one immutable coat. Its answers remain plain layers. */
type IReader = (source: IHumanAppearanceSource) => ILayer;

interface IReaderInput extends IInput {
  readonly use: "scalp" | "attachments";
}

interface IRegisteredPaint extends IHumanTexturePaint {
  /** Compact fingerprints beside the finished paint layers for incremental reuse. */
  readonly layers?: Readonly<Record<Exclude<keyof IHumanPaintRevision, "paint">, string>>;
}

/** What is worn over a model: the parts it adds, and the scalp colours it changes. */
interface ILayer
  extends
    Pick<IAutoMovieModel, "parts" | "materials" | "images">,
    Pick<IHumanAppearanceModel, "losses" | "findings"> {
  readonly colors?: number[] | Float32Array;
}

/** The painted body with the hair under the selected groups. */
interface IBase extends IHumanAppearanceModel {
  /** Findings of the paint alone. */
  readonly finish: IHumanTexturePaint["findings"];
}

const EMPTY: ILayer = { parts: [], materials: [], losses: [], findings: [] };

/**
 * Install the compiler appearance queries for skin pigmentation, reusable
 * tileable micro-grain, compact iris textures, scalp hair, brows, lashes and
 * custom attachments.
 *
 * Paint depends on pigment, finish and size; hair and attachments layer cleanly
 * over the painted coat without copying the body mesh or repeating skin work.
 */
export function installHumanAppearance(
  registry: IAutoMovieCompilerRegistry,
  read: (
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ) => IResult<IAutoMovieHumanPreparedSkin>,
  factories?: IAutoMovieHumanPartFactories,
): (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<IInput>,
) => IResult<IAutoMovieModelProducts.IAppearance> {
  const grainQuery = registry.register<
    IGrainKey,
    ReturnType<typeof drawHumanSkinGrain>,
    IAutoMovieModelReader.Finding
  >({
    name: "human.skinGrain",
    settled: true,
    execute: (_current, { input }) => ({
      success: true,
      value: drawHumanSkinGrain(input.seed, input.pores),
    }),
  });
  const paint: IQuery<IHumanTexturePaint> = registry.register<
    IInput,
    IRegisteredPaint,
    IAutoMovieModelReader.Finding
  >({
    name: "human.skinPaint",
    identity: ({ preparation, size, author }) =>
      JSON.stringify([preparation.identity, size, author.pigmentation !== undefined]),
    execute: (
      context: IAutoMovieCompilerQueryContext,
      { input: { preparation, author, size } }: IAutoMovieCompilerContentKey<IInput>,
      previous?: IRegisteredPaint | null,
    ): IResult<IRegisteredPaint> => {
      const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
      if (!skin.success) return skin;
      const { pigmentation, appearance } = author;
      const finish = appearance?.skin;
      const seed = finish?.seed ?? null;
      const { iris, eyes, ...pigments }: Partial<NonNullable<typeof pigmentation>> =
        pigmentation ?? {};
      const layers: NonNullable<IRegisteredPaint["layers"]> = {
        eyes: context.digest([seed, iris ?? null, eyes ?? null, size]),
        grain: context.digest([seed, finish?.pores ?? null, finish?.wrinkles ?? null]),
        tone: context.digest([
          seed,
          pigments,
          finish?.oiliness ?? null,
          finish?.flush ?? null,
          finish?.eyeShade ?? null,
          finish?.paint ?? null,
        ]),
      };
      const unchanged: IHumanPaintRevision | undefined = previous?.layers && {
        paint: previous,
        eyes: previous.layers.eyes === layers.eyes,
        grain: previous.layers.grain === layers.grain,
        tone: previous.layers.tone === layers.tone,
      };
      return draw(
        { parts: [], materials: skin.value.model.materials, clipped: 0, findings: [] },
        (): IRegisteredPaint => ({
          ...paintHumanTexture(
            skin.value,
            { ...author, head: preparation.parameters.head },
            size,
            unchanged,
            (tileSeed: number, tilePores: number = 0.5) => {
              const result = grainQuery(context, {
                input: { seed: tileSeed, pores: tilePores },
              });
              if (!result.success)
                throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
              return result.value;
            },
          ),
          layers,
        }),
      );
    },
  });
  const reader = registry.register<IReaderInput, IReader, IAutoMovieModelReader.Finding>({
    name: "human.appearanceReader",
    opaque: true,
    execute: (context, { input }): IResult<IReader> => {
      const skin = read(context, input.preparation);
      if (!skin.success) return skin;
      const base = readBase(context, input, undefined, skin.value, input.use);
      if (!base.success) return base;
      const empty: IReader = () => EMPTY;
      if (base.warnings?.length)
        return { success: true, value: empty, warnings: base.warnings };
      return draw(empty, () => prepareLayer(skin.value, base.value.model));
    },
  });
  const before: IQuery<ILayer> = registry.register<IInput, ILayer, IAutoMovieModelReader.Finding>(
    {
      name: "human.appearanceSurface",
      execute: (
        context: IAutoMovieCompilerQueryContext,
        { input }: IAutoMovieCompilerContentKey<IInput>,
      ): IResult<ILayer> => {
        const skin: IResult<IAutoMovieHumanPreparedSkin> = read(
          context,
          input.preparation,
        );
        if (!skin.success) return skin;
        const base: IResult<IBase> = readBase(
          context,
          input,
          undefined,
          skin.value,
          input.author.appearance?.hair ? "scalp" : "attachments",
        );
        if (!base.success) return base;
        if (base.warnings?.length)
          return { success: true, value: EMPTY, warnings: base.warnings };
        return draw(EMPTY, (): ILayer =>
          prepareLayer(skin.value, base.value.model)(input.author.appearance!),
        );
      },
    },
  );
  const bake: IQuery<ILayer> = registry.register<IInput, ILayer, IAutoMovieModelReader.Finding>({
    name: "human.appearance",
    execute: (
      context: IAutoMovieCompilerQueryContext,
      { input }: IAutoMovieCompilerContentKey<IInput>,
    ): IResult<ILayer> => {
      const { prior, rest } = layers(input);
      if (!rest?.hair && !rest?.browPair && !rest?.lashPair && !rest?.attachments?.length)
        return { success: true, value: EMPTY };
      if (!rest.attachments?.length) {
        const { preparation, size, author: { pigmentation } } = input;
        const ready = reader(context, {
          input: {
            preparation,
            size,
            use: rest.hair ? "scalp" : "attachments",
            author: {
              ...(pigmentation && { pigmentation }),
              ...(rest.skin && { appearance: { skin: rest.skin } }),
            },
          },
        });
        if (!ready.success) return ready;
        if (ready.warnings?.length)
          return { success: true, value: EMPTY, warnings: ready.warnings };
        return draw(EMPTY, () => ready.value(rest));
      }
      const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, input.preparation);
      if (!skin.success) return skin;
      const base: IResult<IBase> = readBase(
        context,
        input,
        prior,
        skin.value,
        rest.hair ? "scalp" : "attachments",
      );
      if (!base.success) return base;
      if (base.warnings?.length)
        return { success: true, value: EMPTY, warnings: base.warnings };
      return draw(EMPTY, (): ILayer => prepareLayer(skin.value, base.value.model)(rest));
    },
  });

  return (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<IInput>,
  ): IResult<IAutoMovieModelProducts.IAppearance> => {
    const { preparation, author, size, installed } = key.input;
    const top: IResult<ILayer> = bake(context, key);
    if (!top.success) return top;
    const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
    if (!skin.success) return skin;
    if (top.warnings?.length)
      return { success: true, value: { model: skin.value.model, losses: [] }, warnings: top.warnings };
    const base: IResult<IBase> = readBase(
      context,
      key.input,
      layers(key.input).prior,
      skin.value,
      "drawing",
    );
    if (!base.success) return base;
    if (base.warnings?.length)
      return { success: true, value: { model: skin.value.model, losses: [] }, warnings: base.warnings };
    const { finish, findings } = base.value;
    const { model, losses } =
      top.value.parts.length ||
      top.value.materials.length ||
      top.value.images ||
      top.value.colors ||
      top.value.losses.length
        ? put(base.value, top.value)
        : base.value;
    const attached = ({ path }: ILayer["findings"][number]): boolean =>
      path.startsWith("$.appearance.attachments.");
    const problems: ILayer["findings"] = top.value.findings.filter(attached);
    const notices: ILayer["findings"] = top.value.findings.filter(
      (finding): boolean => !attached(finding),
    );
    const id: string = context.digest({
      bind: preparation.identity,
      author,
      size,
      ...(installed && { installed }),
    });
    return {
      success: true,
      value: { model: { ...model, id }, losses },
      warnings: [...finish, ...problems, ...findings, ...notices].map(diagnostic),
    };
  };

  function readBase(
    context: IAutoMovieCompilerQueryContext,
    { preparation, author: { pigmentation, appearance }, size }: IInput,
    prior: IInput | undefined,
    skin: IAutoMovieHumanPreparedSkin,
    use: Parameters<typeof coatHumanSkin>[2],
  ): IResult<IBase> {
    let bare: IBase = {
      model: skin.model,
      finish: [],
      losses: [],
      findings: [],
    };
    const finish: IHumanAppearanceSource["skin"] = appearance?.skin;
    if (pigmentation || finish) {
      const painted: IResult<IHumanTexturePaint> = paint(context, {
        input: {
          preparation,
          size,
          author: {
            ...(pigmentation && { pigmentation }),
            ...(finish && { appearance: { skin: finish } }),
          },
        },
      });
      if (!painted.success) return painted;
      if (painted.warnings?.length)
        return { success: true, value: bare, warnings: painted.warnings };
      bare = {
        ...bare,
        model: coatHumanSkin(skin, painted.value, use),
        finish: painted.value.findings,
      };
    }
    if (!prior) return { success: true, value: bare };
    const layer: IResult<ILayer> = before(context, { input: prior });
    if (!layer.success) return layer;
    return {
      success: true,
      value: { ...put(bare, layer.value), finish: bare.finish },
      ...(layer.warnings && { warnings: layer.warnings }),
    };
  }

  function prepareLayer(skin: IAutoMovieHumanPreparedSkin, model: IAutoMovieModel): IReader {
    const wear = prepareHumanAppearanceModel(skin, { model }, factories);
    return (source) => additions(model, wear(source), source);
  }

  function additions(
    model: IAutoMovieModel,
    { model: worn, losses, findings }: IHumanAppearanceModel,
    source: IHumanAppearanceSource,
  ): ILayer {
    const body: IAutoMovieModel["parts"][number] | undefined = worn.parts.find(
      ({ id }: IAutoMovieModel["parts"][number]): boolean => id === "body",
    );
    const colors: ILayer["colors"] =
      source.hair && body?.geometry.type === "mesh" && !model.parts.includes(body)
        ? body.geometry.mesh.colors
        : undefined;
    return {
      losses,
      findings,
      parts: worn.parts.slice(model.parts.length),
      materials: worn.materials.slice(model.materials.length),
      ...(worn.images && { images: worn.images.slice(model.images?.length ?? 0) }),
      ...(colors && { colors }),
    };
  }
}

function put(
  { model, losses, findings }: IHumanAppearanceModel,
  layer: ILayer,
): IHumanAppearanceModel {
  const { colors } = layer;
  const parts: IAutoMovieModel["parts"] = colors
    ? model.parts.map(
        (part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] =>
          part.id === "body" && part.geometry.type === "mesh"
            ? {
                ...part,
                geometry: {
                  ...part.geometry,
                  mesh: { ...part.geometry.mesh, colors },
                },
              }
            : part,
      )
    : model.parts;
  return {
    model: {
      ...model,
      parts: [...parts, ...layer.parts],
      materials: [...model.materials, ...layer.materials],
      ...(layer.images && { images: [...(model.images ?? []), ...layer.images] }),
    },
    losses: [...losses, ...layer.losses],
    findings: [...findings, ...layer.findings],
  };
}

function draw<T>(empty: T, make: () => T): IResult<T> {
  try {
    return { success: true, value: make() };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { success: true, value: empty, warnings: [fallback(error)] };
  }
}

function layers(
  input: IInput,
): { readonly prior?: IInput; readonly rest?: IHumanAppearanceSource } {
  const { author, preparation, size } = input;
  const source: IHumanAppearanceSource | undefined = author.appearance;
  if (!source?.attachments?.length) return { rest: source };
  const scalp: boolean = source.attachments.some(
    ({ region }: (typeof source.attachments)[number]): boolean => region === "scalp",
  );
  const brows: boolean =
    scalp ||
    source.attachments.some(
      ({ region }: (typeof source.attachments)[number]): boolean => region === "brow",
    );
  const { skin, hair, browPair, lashPair, attachments } = source;
  return {
    ...(((!scalp && hair) || (!brows && browPair)) && {
      prior: {
        preparation,
        size,
        author: {
          ...author,
          appearance: { skin, ...(!scalp && { hair }), ...(!brows && { browPair }) },
        },
      },
    }),
    rest: { attachments, skin, ...(scalp && { hair }), ...(brows && { browPair }), lashPair },
  };
}

function diagnostic(
  { path, reason }: IHumanAppearanceModel["findings"][number],
): IFinding {
  return notice(
    path.startsWith("$.appearance.attachments.")
      ? [
          "human",
          "parameters",
          ...path
            .split(".")
            .slice(1)
            .map((key: string): string | number => (/^\d+$/u.test(key) ? Number(key) : key)),
        ]
      : ["human", "parameters"],
    "an appearance that can be drawn as it is",
    `${path}: ${reason}`,
    path,
  );
}

function fallback(error: RangeError): IFinding {
  return notice(
    ["human", "parameters"],
    "a skin and hair configuration that can be drawn",
    `${error.message}. The person is drawn without any authored appearance.`,
    error.message,
  );
}

function notice(
  segments: readonly (string | number)[],
  expected: string,
  reason: string,
  value: number | string,
): IFinding {
  return {
    ...humanFinding("human.appearance", "range", segments, expected, reason, value),
    severity: "warning",
  };
}
