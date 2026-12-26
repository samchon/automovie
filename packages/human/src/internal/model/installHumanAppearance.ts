import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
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
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import { prepareHumanTexturedSkin } from "../skin-appearance/prepareHumanTexturedSkin";
import { splitHumanSkinMesh } from "../skin-charts/splitHumanSkinMesh";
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

/** What is worn over a model: the parts it adds, and the scalp colours it changes. */
interface ILayer extends Pick<IAutoMovieModel, "parts" | "materials" | "images">, Pick<IHumanAppearanceModel, "losses" | "findings"> {
  readonly colors?: number[] | Float32Array;
}

/**
 * What the paint changes on a bound model. The body keeps its form, its shapes and its
 * joints, so only what each vertex has of the paint stands here.
 */
interface IPaint extends Pick<IAutoMovieModel, "materials" | "images"> {
  /** The changed parts beside the body, which are the eyeballs. */
  readonly parts: IAutoMovieModel["parts"];
  readonly colors?: IAutoMovieMesh["colors"];

  /** The layout of a finished skin: its charts, and the bound vertex behind each of its own. */
  readonly layout?: Pick<IAutoMovieMesh, "normals" | "uvs" | "indices"> & Pick<IHumanTexturedSkin, "sources">;
  readonly findings: IHumanAppearanceModel["findings"];
}

/** The painted body with the hair under the selected groups. */
interface IBase extends IHumanAppearanceModel {
  /** Findings of the paint alone. */
  readonly finish: IPaint["findings"];
}

const EMPTY: ILayer = { parts: [], materials: [], losses: [], findings: [] };

/**
 * The paint depends on pigment, finish and size, and the hair before the first
 * selected group on its own inputs as well. Retain of the paint and of everything
 * worn over it only what it changes or adds. Another cut or dye then paints no
 * skin again, and no answer keeps another copy of the body, its shapes or its
 * physical rows.
 *
 * What cannot be drawn says so in a warning and changes nothing.
 */
export function installHumanAppearance(
  registry: IAutoMovieCompilerRegistry,
  read: (context: IAutoMovieCompilerQueryContext, input: IPreparation) => IResult<IAutoMovieHumanPreparedSkin>,
  factories?: IAutoMovieHumanPartFactories,
): (
  context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IInput>,
) => IResult<IAutoMovieModelProducts.IAppearance> {
  const paint: IQuery<IPaint> = registry.register<IInput, IPaint, IAutoMovieModelReader.Finding>({
    name: "human.skinPaint",
    execute: (context: IAutoMovieCompilerQueryContext, { input: { preparation, author, size } }: IAutoMovieCompilerContentKey<IInput>): IResult<IPaint> => {
      const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
      if (!skin.success) return skin;
      return draw({ parts: [], materials: skin.value.model.materials, findings: [] }, (): IPaint =>
        lift(skin.value, prepareHumanTexturedSkin(skin.value, { ...author, head: preparation.parameters.head }, size)));
    },
  });
  const before: IQuery<ILayer> = registry.register<IInput, ILayer, IAutoMovieModelReader.Finding>({
    name: "human.appearanceSurface",
    execute: (context: IAutoMovieCompilerQueryContext, { input }: IAutoMovieCompilerContentKey<IInput>): IResult<ILayer> => {
      const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, input.preparation);
      if (!skin.success) return skin;
      const base: IResult<IBase> = readBase(context, input, undefined, skin.value);
      if (!base.success) return base;
      if (base.warnings?.length) return { success: true, value: EMPTY, warnings: base.warnings };
      return draw(EMPTY, (): ILayer => wear(skin.value, base.value.model, input.author.appearance));
    },
  });
  const bake: IQuery<ILayer> = registry.register<IInput, ILayer, IAutoMovieModelReader.Finding>({
    name: "human.appearance",
    execute: (context: IAutoMovieCompilerQueryContext, { input }: IAutoMovieCompilerContentKey<IInput>): IResult<ILayer> => {
      const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, input.preparation);
      if (!skin.success) return skin;
      const { prior, rest } = layers(input);
      const base: IResult<IBase> = readBase(context, input, prior, skin.value);
      if (!base.success) return base;
      if (base.warnings?.length) return { success: true, value: EMPTY, warnings: base.warnings };
      return draw(EMPTY, (): ILayer => wear(skin.value, base.value.model, rest));
    },
  });

  return (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IInput>): IResult<IAutoMovieModelProducts.IAppearance> => {
    const { preparation, author, size, installed } = key.input;
    const top: IResult<ILayer> = bake(context, key);
    if (!top.success) return top;
    const skin: IResult<IAutoMovieHumanPreparedSkin> = read(context, preparation);
    if (!skin.success) return skin;
    if (top.warnings?.length) return { success: true, value: { model: skin.value.model, losses: [] }, warnings: top.warnings };
    const base: IResult<IBase> = readBase(context, key.input, layers(key.input).prior, skin.value);
    if (!base.success) return base;
    const { finish, findings } = base.value;
    const { model, losses } = put(base.value, top.value);
    const attached = ({ path }: ILayer["findings"][number]): boolean => path.startsWith("$.appearance.attachments.");
    const problems: ILayer["findings"] = top.value.findings.filter(attached);
    const notices: ILayer["findings"] = top.value.findings.filter((finding): boolean => !attached(finding));
    const id: string = context.digest({ bind: preparation.identity, author, size, ...(installed && { installed }) });
    return {
      success: true,
      value: { model: { ...model, id }, losses },
      warnings: [...finish, ...problems, ...findings, ...notices].map(diagnostic),
    };
  };

  /** The bound skin in its paint, with the hair that lies under the selected groups. */
  function readBase(
    context: IAutoMovieCompilerQueryContext, { preparation, author: { pigmentation, appearance }, size }: IInput,
    prior: IInput | undefined, skin: IAutoMovieHumanPreparedSkin,
  ): IResult<IBase> {
    let bare: IBase = { model: skin.model, finish: [], losses: [], findings: [] };
    const finish: IHumanAppearanceSource["skin"] = appearance?.skin;
    if (pigmentation || finish) {
      const painted: IResult<IPaint> = paint(context, {
        input: { preparation, size, author: { ...(pigmentation && { pigmentation }), ...(finish && { appearance: { skin: finish } }) } },
      });
      if (!painted.success) return painted;
      if (painted.warnings?.length) return { success: true, value: bare, warnings: painted.warnings };
      bare = { ...bare, model: coat(skin, painted.value), finish: painted.value.findings };
    }
    if (!prior) return { success: true, value: bare };
    const layer: IResult<ILayer> = before(context, { input: prior });
    if (!layer.success) return layer;
    return { success: true, value: { ...put(bare, layer.value), finish: bare.finish }, ...(layer.warnings && { warnings: layer.warnings }) };
  }

  /** Dress a model and keep only what that adds to it. */
  function wear(skin: IAutoMovieHumanPreparedSkin, model: IAutoMovieModel, source: IHumanAppearanceSource | undefined): ILayer {
    if (!source?.hair && !source?.browPair && !source?.lashPair && !source?.attachments?.length) return EMPTY;
    const { model: worn, losses, findings }: IHumanAppearanceModel = prepareHumanAppearanceModel(skin, { model }, factories)(source);
    const body: IAutoMovieModel["parts"][number] | undefined = worn.parts.find(({ id }: IAutoMovieModel["parts"][number]): boolean => id === "body");
    const colors: ILayer["colors"] = source.hair && body?.geometry.type === "mesh" && !model.parts.includes(body)
      ? body.geometry.mesh.colors : undefined;
    return {
      losses, findings,
      parts: worn.parts.slice(model.parts.length),
      materials: worn.materials.slice(model.materials.length),
      ...(worn.images && { images: worn.images.slice(model.images?.length ?? 0) }),
      ...(colors && { colors }),
    };
  }
}

/** Take from a painted model what the paint changed on the bound skin. */
function lift({ bodyMesh, model }: IAutoMovieHumanPreparedSkin, { model: { parts, materials, images }, sources, findings }: IHumanTexturedSkin): IPaint {
  const body: IAutoMovieModel["parts"][number]["geometry"] = parts.find(({ id }: IAutoMovieModel["parts"][number]): boolean => id === "body")!.geometry;
  if (body.type !== "mesh") throw new Error("A painted skin needs a meshed body.");
  const { positions, normals, uvs, indices, colors }: IAutoMovieMesh = body.mesh;
  return {
    parts: parts.filter((part: IAutoMovieModel["parts"][number], i: number): boolean => part.id !== "body" && part !== model.parts[i]),
    materials, images, colors, findings,
    // A skin without a finish keeps the vertices of the bound one.
    ...(positions !== bodyMesh.positions && { layout: { normals, uvs, indices, sources } }),
  };
}

/** Lay the paint on the bound skin again. */
function coat({ bodyMesh, model }: IAutoMovieHumanPreparedSkin, { parts, materials, images, colors, layout }: IPaint): IAutoMovieModel {
  const mesh: IAutoMovieMesh = layout
    ? { ...splitHumanSkinMesh(bodyMesh, layout, colors), normals: layout.normals }
    : { ...bodyMesh, colors };
  const changed: ReadonlyMap<string, IAutoMovieModel["parts"][number]> = new Map(parts.map((part) => [part.id, part]));
  return {
    ...model, materials, images,
    parts: model.parts.map((part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] =>
      part.id === "body" ? { ...part, geometry: { type: "mesh", mesh } } : changed.get(part.id) ?? part),
  };
}

/** Lay a layer over a model that shares everything else. */
function put({ model, losses, findings }: IHumanAppearanceModel, layer: ILayer): IHumanAppearanceModel {
  const { colors } = layer;
  const parts: IAutoMovieModel["parts"] = colors ? model.parts.map((part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] =>
    part.id === "body" && part.geometry.type === "mesh"
      ? { ...part, geometry: { ...part.geometry, mesh: { ...part.geometry.mesh, colors } } }
      : part) : model.parts;
  return {
    model: {
      ...model,
      parts: [...parts, ...layer.parts], materials: [...model.materials, ...layer.materials],
      ...(layer.images && { images: [...model.images ?? [], ...layer.images] }),
    },
    losses: [...losses, ...layer.losses],
    findings: [...findings, ...layer.findings],
  };
}

/** Draw, or say why the person is drawn without any authored appearance. */
function draw<T>(empty: T, make: () => T): IResult<T> {
  try {
    return { success: true, value: make() };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { success: true, value: empty, warnings: [fallback(error)] };
  }
}

/** Preserve the drawing order of the scalp, brows and lashes. */
function layers(input: IInput): { readonly prior?: IInput; readonly rest?: IHumanAppearanceSource } {
  const { author, preparation, size } = input;
  const source: IHumanAppearanceSource | undefined = author.appearance;
  if (!source?.attachments?.length) return { rest: source };
  const scalp: boolean = source.attachments.some(({ region }: typeof source.attachments[number]): boolean => region === "scalp");
  const brows: boolean = scalp || source.attachments.some(({ region }: typeof source.attachments[number]): boolean => region === "brow");
  const { skin, hair, browPair, lashPair, attachments } = source;
  return {
    ...(!scalp && hair || !brows && browPair) && {
      prior: { preparation, size, author: { ...author, appearance: { skin, ...!scalp && { hair }, ...!brows && { browPair } } } },
    },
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
