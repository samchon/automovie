import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieModel,
  IAutoMovieModelDraw,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import { unanswered } from "../family/unanswered";
import { checkFormExpectation } from "../form-check/checkFormExpectation";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { checkModelRelations } from "../model-relation/checkModelRelations";
import { modelTangents } from "../model-tangents/modelTangents";
import { of } from "../rigid-transforms/transform/of";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";
import type { ContentDemand } from "./ContentDemand";
import { DRAWN_PRODUCTS } from "./DRAWN_PRODUCTS";
import { ENVIRONMENT_MODEL } from "./ENVIRONMENT_MODEL";
import { GARMENT_PROVIDER } from "./GARMENT_PROVIDER";
import type { IContentAsk } from "./IContentAsk";
import type { IModelContents } from "./IModelContents";
import type { IModelInput } from "./IModelInput";
import type { IModelMount } from "./IModelMount";
import type { IModelRecord } from "./IModelRecord";
import type { IModelSlot } from "./IModelSlot";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { STRUCTURAL_PRODUCTS } from "./STRUCTURAL_PRODUCTS";
import { admitModelAsset } from "./admitModelAsset";
import { assembleModel } from "./assembleModel";
import { bindModel } from "./bindModel";
import { contentProduct } from "./contentProduct";
import { detachModelData } from "./detachModelData";
import { indexProviders } from "./indexProviders";
import { isContentDemand } from "./isContentDemand";
import { modelAttempt } from "./modelAttempt";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";
import { modelResult } from "./modelResult";
import { modelState } from "./modelState";
import { mountFrame } from "./mountFrame";
import { mountModel } from "./mountModel";
import { planMount } from "./planMount";
import { suppliedModel } from "./suppliedModel";

/**
 * Register the reads of models in one session.
 *
 * @param providers Who calculates the kinds of declaration that are drawn elsewhere, and their own products.
 */
export function installModel(
  registry: IAutoMovieCompilerRegistry, providers: readonly IAutoMovieCompilerModelProvider[],
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
  type Finding = IAutoMovieModelReader.Finding;
  type Source = IAutoMovieCompilerModel.ISource;
  type Product = IAutoMovieCompilerModel.IProduct;
  type Told = IAutoMovieCompilerFinding<Finding | "stale">;
  type Result<Value> = IAutoMovieResult<Value, Told, Value | null>;
  type Relative<Value> = IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Finding>, Value | null>;
  type Asset = { scene: IAutoMovieModel; asset?: boolean };
  type Published = { readonly record: IModelRecord };
  const publications: WeakMap<IAutoMovieModelPublication, Published> = new WeakMap();
  const { kinds, archives } = indexProviders(registry, [
    GARMENT_PROVIDER,
    ...providers,
  ]);
  type Lookup = {
    tag: "model" | "supplied-model"; id: string; scope: readonly IAutoMovieCompilerOwner[];
    fallback: boolean; seed?: number; mount?: IModelMount;
  };
  type Target = Published | { lookup: Lookup } | { supplied: Asset };
  // A computed product takes what it reads as input and nothing else, so models that are
  // alike in that share one answer, whether they are asked by name or by publication.
  const computed = registry.register<IContentAsk, ReturnType<typeof contentProduct>, Finding>(
    {
      name: "model.contentProduct",
      execute: (context, { input }) =>
        modelAttempt("model.product", (issues) =>
          context.service("model." + input.type, (ask: IContentAsk) => contentProduct(ask, issues), input),
        ),
    },
  );
  // Its input holds a kept record, which stands for itself by its digest and is not copied.
  const contents = registry.register<
    { record: IModelRecord; type: ContentDemand["type"] }, IModelContents[ContentDemand["type"]], Finding
  >({
    name: "model.content",
    execute: (_context, { input: { record, type } }) => ({
      success: true,
      value: MODEL_CONTENTS[type](record),
    }),
  });
  const projection = registry.register<
    { target: Exclude<Target, Published>; demand: Product[1] }, ReturnType<typeof modelProduct>, Finding,
    ReturnType<typeof modelProduct> | null
  >({
    name: "model.product",
    execute(context, { input: { target, demand } }) {
      const result: Relative<IModelRecord> = STRUCTURAL_PRODUCTS.has(demand.type)
        ? loadStructure(context, target)
        : load(context, target);
      if (result.value === null) return unanswered(result);
      if (isContentDemand(demand)) {
        const content = contents(context, {
          input: { record: result.value, type: demand.type },
        });
        return content.success
          ? beside(result, compute(context, content.value, demand))
          : content;
      }
      return beside(
        result,
        modelAttempt("model.product", (issues) =>
          context.service(
            "model." + demand.type,
            (record: IModelRecord) => modelProduct(record, demand, issues),
            result.value!,
          ),
        ),
      );
    },
  });
  const formCheck = registry.register<{
    target: Target; expectation: IAutoMovieFormExpectation;
  }, IAutoMovieFormCheck, Finding, IAutoMovieFormCheck | null>({
    name: "model.formCheck",
    execute(context, { input: { target, expectation } }) {
      const result: Relative<IModelRecord> = load(context, target);
      if (result.value === null) return unanswered(result);
      return beside(
        result,
        modelAttempt("model.formCheck", () =>
          context.service(
            "model.formCheck",
            (record: IModelRecord) =>
              checkFormExpectation(record.scene, expectation),
            result.value!,
          ),
        ),
      );
    },
  });
  const draw = registry.register<{
    draw: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>; measured?: IModelMount["measured"];
  }, IModelDraw, Finding, IModelDraw | null>({
    name: "model.draw",
    execute: (context, key) =>
      context.service(
        "model.draw",
        ({ draw, measured }: typeof key.input) => drawModel(draw, measured),
        key.input,
      ),
  });
  const form = registry.register<
    Parameters<typeof modelForms>[0], readonly IModelForm[], Finding, readonly IModelForm[] | null
  >({
    name: "model.form",
    execute: (context, key) =>
      context.service("model.form", modelForms, key.input),
  });
  const tangents = registry.register<IAutoMovieCompilerModel.ITangents, Float32Array, Finding>(
    {
      name: "model.tangents",
      execute: (context, key) =>
        context.service("model.tangents", modelTangents, key.input),
    },
  );
  const supplied = registry.register<Asset, IModelRecord, Finding, IModelRecord | null>(
    {
      name: "model.supplied",
      execute: (context, { input }) =>
        modelResult("model.supplied", (issues) => {
          if (input.asset) admitModelAsset(input.scene, issues);
          return suppliedModel(
            input.scene,
            (value: unknown): string => context.digest(value),
            !input.asset,
            issues,
          );
        }),
    },
  );
  const structure = registry.register<IModelInput, IModelRecord, Finding, IModelRecord | null>({
    name: "model.structure",
    execute(context, { input }): Relative<IModelRecord> {
      return modelResult("model.assembly", (issues): IModelRecord => {
        for (const { part, cause } of input.left ?? [])
          issues.blocked.set(part, cause);
        return assembleModel(input, (
          shape,
          physical,
          index,
        ) =>
          issues.take(form(context, { input: { shape, physical } }),
            ["parts", index, "shape"]), (value: unknown): string => context.digest(value), issues, { structural: true });
      });
    },
  });
  const assembly = registry.register<IModelInput, IModelRecord, Finding, IModelRecord | null>({
    name: "model.assembly",
    execute(context, { input }): Relative<IModelRecord> {
      return modelResult("model.assembly", (issues): IModelRecord => {
        for (const { part, cause } of input.left ?? [])
          issues.blocked.set(part, cause);
        const record: IModelRecord = assembleModel(input, (
          shape,
          physical,
          index,
        ) =>
          issues.take(form(context, { input: { shape, physical } }),
            ["parts", index, "shape"]), (value: unknown): string => context.digest(value), issues);
        const hasRelations: boolean = (input.relations?.length ?? 0) > 0;
        if (record.joints.length > 0 || hasRelations) {
          // A relation is measured over the states of the joints, so the rest has to be one of them.
          const rests = issues.attempt("model.assembly", ["joints"], () => modelState(record)({}));
          if (rests && hasRelations) {
            // A repeat whose parts are all left out has no copies to name.
            const repeats = (input.repeats ?? []).filter(({ parts }) =>
              !parts?.length || parts.some((part) => !issues.blocked.has(part)));
            issues.attempt("model.relation", ["relations"], () =>
              checkModelRelations(record, input.relations ?? [], repeats, issues, input.indices?.relations));
          }
        }
        return record;
      });
    },
  });
  // Keep the selector small. The fields and referenced members read while binding
  // determine invalidation. The answer is the declaration with its references
  // resolved, so the built meshes are stored once, as the assembly's own answer.
  const binding = registry.register<Lookup, IModelInput | Asset, Finding, IModelInput | Asset | null>({
    name: "model.bind",
    execute(context, { input }): Relative<IModelInput | Asset> {
      const { tag, id, scope, fallback, mount, seed } = input;
      /** The place in `route` of each declaration being bound, by family, id and scope. */
      const active: IPathTree<string, number> = { next: new Map() };
      /** Ids of the declarations being bound, the outermost first. */
      const route: string[] = [];
      return bindAt(context, tag, id, scope, fallback, mount);

      function bindAt(
        context: IAutoMovieCompilerQueryContext, tag: "model" | "supplied-model", id: string,
        scope: readonly IAutoMovieCompilerOwner[], fallback: boolean = false, mount?: IModelMount,
      ): Relative<IModelInput | Asset> {
        const current = pathNode(active, [tag, id, ...ownerPath(scope)]);
        if (current.value !== undefined) return { success: false, value: null, errors: [
          familyFinding("model.assembly", "cycle", [], id,
            `Cyclic nested assembly through ${[...route.slice(current.value), id].join(", ")}.`, "Remove the recursive member."),
        ] };
        const member = tag === "model" && context.member("model", id, scope);
        if (member) {
          const raw = member.field("draw")!.value;
          const selected = draw(context, { input: { draw: raw.seed === undefined && seed !== undefined ? { ...raw, seed } : raw,
              ...(mount && { measured: mount.measured }) } });
          return modelResult("model.bind", (issues): IModelInput => {
            const own: IModelDraw = issues.attempt("model.draw", ["draw"], () => issues.take(selected, ["draw"]))
              ?? { dimensions: {}, provenance: { models: {}, units: {}, bands: {}, figures: {} } };
            const bound: IModelInput = bindModel(context, member, scope, own,
              (input, path, dependency) => issues.take(draw(context, { input: { draw: input } }), path, dependency),
              issues, mount && (mount.frame ?? null));
            const children: Record<number, IModelRecord> = {};
            for (const [i, part] of bound.parts.entries()) {
              if (part.shape.type !== "assembly") continue;
              const use = part.shape.model;
              const ordinal = bound.partIndices?.[i] ?? i;
              const target = use.type === "reference" ? use.target : use.type;
              let chain: readonly IAutoMovieCompilerOwner[] = [...scope,
                { type: "model", id }, { type: "part", id: part.id }];
              if (use.type === "reference") {
                if (use.scope) chain = use.scope;
                else while (
                  chain.length && !context.member(target, use.id, chain)
                )
                  chain = chain.slice(0, -1);
              }
              current.value = route.push(id) - 1;
              const from: number = issues.errors.length;
              try {
                children[ordinal] = issues.take(build(context, bindAt(context, target, use.id, chain)),
                  ["parts", ordinal, "shape", "model"]);
              } catch (error) {
                issues.collect(error, "model.assembly", ["parts", ordinal, "shape", "model"]);
                issues.block(part.id, from);
              } finally {
                route.pop();
                delete current.value;
              }
            }
            const broken = finiteInputs("model.bind", {
              materials: bound.materials, images: bound.images, correction: bound.correction,
            });
            issues.errors.push(...broken);
            const finite = (field: string, i?: number): boolean => !broken.some((
              { segments },
            ) =>
              segments[0] === field && (i === undefined || segments[1] === i));
            const { correction, ...rest } = bound;
            return { ...rest,
              ...(mount?.clear && { clear: mount.clear }),
              ...(Object.keys(children).length ? { assemblies: children } : {}),
              ...(broken.length ? { materials: bound.materials.filter((_, i) => finite("materials", i)),
                images: bound.images.filter((_, i) => finite("images", i)) } : {}),
              ...(correction && finite("correction") ? { correction } : {}),
              ...(issues.blocked.size ? { left: [...issues.blocked].map((
                [part, cause],
              ) =>
                ({ part, ...(cause && { cause }) })) } : {}),
            };
          });
        }
        const asset = (tag === "supplied-model" || fallback) &&
          context.member("supplied-model", id, scope);
        if (!asset) return { success: false, value: null, errors: [
          familyFinding("model.source", "reference", [], id, "Missing model.", "Select a model in this scope."),
        ] };
        const input = detachModelData<IAutoMovieSuppliedModel["source"]>(asset.field("source")!.value);
        const scene: IAutoMovieModel = input.type === "asset" ? { ...input.model, id } : {
          id, name: id, origin: "generated", parts: [], materials: [], body: null, asset: null,
          entity: { ...input.entity, id },
        };
        return { success: true, value: { scene, asset: input.type === "asset" } };
      }
    },
  });
  /** Assemble a bound declaration, or admit the model it supplies. */
  function build(
    context: IAutoMovieCompilerQueryContext,
    bound: Relative<IModelInput | Asset>,
    structural: boolean = false,
  ): Relative<IModelRecord> {
    return modelResult("model.bind", (issues): IModelRecord => {
      const input: IModelInput | Asset = issues.take(bound);
      return issues.take(
        "scene" in input
          ? supplied(context, { input })
          : structural
            ? structure(context, { input })
            : assembly(context, { input }),
      );
    });
  }
  function load(
    context: IAutoMovieCompilerQueryContext,
    target: Target,
  ): Relative<IModelRecord> {
    if ("record" in target) return { success: true, value: target.record };
    return build(
      context,
      "supplied" in target
        ? { success: true, value: target.supplied }
        : binding(context, { input: target.lookup }),
    );
  }
  function loadStructure(
    context: IAutoMovieCompilerQueryContext,
    target: Target,
  ): Relative<IModelRecord> {
    if ("record" in target) return { success: true, value: target.record };
    return build(
      context,
      "supplied" in target
        ? { success: true, value: target.supplied }
        : binding(context, { input: target.lookup }),
      true,
    );
  }
  function compute(
    context: IAutoMovieCompilerQueryContext, content: IModelContents[ContentDemand["type"]], demand: ContentDemand,
  ): Relative<ReturnType<typeof contentProduct>> {
    // The table of contents pairs each type with what it reads.
    return computed(context, {
      input: { type: demand.type, content, demand } as IContentAsk,
    });
  }
  // A publication holds the kept record itself, so neither publication creation nor
  // product reads copy large geometry arrays. Content projections compute on demand.
  const published = registry.register<{ readonly target: Target; readonly structural?: boolean }, Published, Finding, Published | null>({
    name: "model.publication", opaque: true,
    // The database keeps the object of an equal record.
    equals: (before, after) => before.record === after.record,
    execute(context, { input: { target, structural } }) {
      const result: Relative<IModelRecord> = structural
        ? loadStructure(context, target)
        : load(context, target);
      if (result.value === null) return unanswered(result);
      const value: Published = { record: result.value };
      return result.success ? { ...result, value } : { ...result, value };
    },
  });
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModel => {
    const view: IAutoMovieCompilerModel & {
      [ENVIRONMENT_MODEL]: (
        source: Source,
        seed?: number,
        structural?: boolean,
      ) => Result<IAutoMovieModelPublication>;
    } = {
      compile: (source) => view[ENVIRONMENT_MODEL](source),
      [ENVIRONMENT_MODEL](
        source: Source,
        seed?: number,
        structural?: boolean,
      ): Result<IAutoMovieModelPublication> {
        const result = read(source, (context, target) => published(context, { input: { target, ...(structural ? { structural: true } : {}) } }), seed);
        // An opaque answer comes back uncopied; share immutable compiled model buffers directly.
        if (result.value === null) return unanswered(result);
        const { record }: Published = result.value;
        const publication: IAutoMovieModelPublication = { key: record.key, model: record.model };
        publications.set(publication, result.value);
        const warnings = result.warnings && { warnings: [...result.warnings] };
        return result.success ? { success: true, value: publication, ...warnings }
          : { success: false, value: publication, errors: [...result.errors], ...warnings };
      },
      prepare(source, preparation): Result<IAutoMovieModelReader> {
        const result = resolve(source);
        if (result.value === null) return unanswered(result);
        const record: IModelRecord = result.value;
        return beside<IAutoMovieModelReader, Told>(result, modelResult("model.prepare",
          (issues) => modelReader(record, preparation, issues)));
      },
      product,
      checkForm(source, expectation) {
        return read(source, (context, target) => formCheck(context, { input: { target, expectation } }));
      },
      tangents: (input) => request.run({}, (context) => tangents(context, { input })),
      archive(kind, preparation) {
        const writer: IAutoMovieCompilerModelProvider.IView["archive"] = archives.get(kind)?.(request).archive;
        return writer ? writer(kind, preparation) : request.run({}, () => ({ success: false, value: null, errors: [
          familyFinding("model.archive", "unsupported", [], kind, `Nobody writes an archive of a ${kind} here.`,
            "Give the session a provider that lists this archive."),
        ] }));
      },
    };
    return view;

    function product<const T extends Product>(
      ...args: T
    ): Result<IAutoMovieModelProducts[T[1]["type"]]>;
    function product(
      ...args: Product
    ): Result<IAutoMovieModelProducts[keyof IAutoMovieModelProducts]> {
      const [source, demand] = args;
      const slot: IModelSlot | undefined = typeof source === "object" && !("key" in source)
        ? kinds.get("target" in source ? source.target : source.type)
        : undefined;
      if (slot?.products.includes(demand.type))
        return slot.view(request).product(...args);
      const offers: readonly string[] = [...(slot?.products ?? []), ...DRAWN_PRODUCTS];
      // Tier 1 draw-only fast-path: return `dimensions` or `provenance` without geometry
      // when the model has no wearer attachment and no physics-derived mass override.
      if (
        (demand.type === "dimensions" || demand.type === "provenance") &&
        (typeof source === "string" || (!("key" in source) && slot === undefined))
      ) {
        const site: IAutoMovieCompilerRequest.ISite = typeof source === "string"
          ? { selection: { target: "model", id: source } }
          : "target" in source
            ? { selection: source }
            : { local: source };
        const tag = site.selection?.target ?? site.local?.type;
        if (tag === "model") {
          const fast = request.run<
            { readonly hit: true; readonly value: IAutoMovieModelProducts["dimensions"] | IAutoMovieModelProducts["provenance"] } | { readonly hit: false },
            Finding
          >(site, (context) => {
            const member = context.member("model", site.selection?.id ?? site.local!.id, site.selection?.scope ?? []);
            if (!member || member.field("attachment")?.value !== undefined)
              return { success: true, value: { hit: false } };
            const hasPhysics: boolean = member.field("physics")?.value !== undefined;
            if (hasPhysics && demand.type === "provenance")
              return { success: true, value: { hit: false } };
            const drawn = draw(context, { input: { draw: member.field("draw")!.value } });
            if (drawn.value === null) return unanswered(drawn);
            if (hasPhysics && drawn.value.dimensions["mass"] === undefined)
              return { success: true, value: { hit: false } };
            const picked = demand.type === "dimensions" ? drawn.value.dimensions : drawn.value.provenance;
            return drawn.success
              ? { success: true, value: { hit: true, value: picked }, ...(drawn.warnings && { warnings: drawn.warnings }) }
              : { success: false, value: { hit: true, value: picked }, errors: drawn.errors, ...(drawn.warnings && { warnings: drawn.warnings }) };
          });
          if (fast.value !== null && fast.value.hit)
            return fast.success
              ? { success: true, value: fast.value.value, ...(fast.warnings && { warnings: fast.warnings }) }
              : { success: false, value: fast.value.value, errors: fast.errors, ...(fast.warnings && { warnings: fast.warnings }) };
        }
      }
      return read(source, (context, target) => {
        if (!offers.includes(demand.type)) return { success: false, value: null, errors: [
          familyFinding("model.product", "unsupported", [], demand.type, `This model has no product ${demand.type}.`,
            `Ask it for ${offers.join(", ")}.`),
        ] };
        // Project a live selector before crossing the database's copy boundary.
        // A publication already names its record, so read its immutable tables directly and
        // compute content projections on demand.
        if (!("record" in target))
          return projection(context, { input: { target, demand } });
        if (isContentDemand(demand)) {
          const content = contents(context, {
            input: { record: target.record, type: demand.type },
          });
          return content.success
            ? compute(context, content.value, demand)
            : content;
        }
        return modelAttempt("model.product", (issues) => modelProduct(target.record, demand, issues));
      });
    }

    function resolve(
      source: Source | IAutoMovieModelPublication, seed?: number, mounts: readonly (readonly string[])[] = [],
    ): Result<IModelRecord> {
      return read(source, load, seed, mounts);
    }

    function read<Value>(
      source: Product[0],
      select: (
        context: IAutoMovieCompilerQueryContext,
        target: Target,
      ) => Relative<Value>,
      seed?: number, mounts: readonly (readonly string[])[] = [],
    ): Result<Value> {
      if (typeof source !== "string" && "key" in source) {
        const published = publications.get(source);
        if (!published || published.record.key !== source.key) return { success: false, value: null, errors: [
          familyFinding("model.publication", "reference", [], source.key,
            "Unknown model publication.", "Use the publication returned by this compiler."),
        ] };
        return request.run<Value, Finding, Value | null>({}, (context) =>
          select(context, published),
        );
      }
      const id: string = typeof source === "string" ? source : source.id;
      const site: IAutoMovieCompilerRequest.ISite = typeof source === "string"
        ? { selection: { target: "model", id } }
        : "target" in source
          ? { selection: source }
          : { local: source };
      const scope = site.selection?.scope ?? [];
      const tag = site.selection?.target ?? site.local?.type;
      const slot: IModelSlot | undefined = kinds.get(tag!);
      if (slot) {
        if (!slot.products.includes("scene")) return request.run<Value, Finding>(site, () => ({ success: false, value: null, errors: [
          familyFinding("model.source", "unsupported", [], id, `A ${tag} has no drawing of its own.`,
            `Ask it for ${slot.products.join(" or ")}.`),
        ] }));
        const scene = slot.view(request).product(source as Source, {
          type: "scene",
        });
        if (scene.value === null) return unanswered(scene);
        const supplied: Asset = { scene: scene.value };
        return beside<Value, Told>(
          scene,
          request.run<Value, Finding, Value | null>(site, (context) =>
            select(context, { supplied }),
          ),
        );
      }
      const lookup: Lookup = {
        tag: tag === "supplied-model" ? tag : "model",
        id,
        scope,
        fallback: typeof source === "string",
        seed,
      };
      type Initial = { output: Value } | IModelMount.IPlan;
      const initial = request.run<Initial, Finding, Initial | null>(site, (
        context,
      ) => {
        const member = tag === "model" ? context.member("model", id, scope) : undefined;
        const attachment = member?.field("attachment")?.value;
        const plan = member && attachment && modelAttempt("model.attachment", () =>
          planMount(context, member, scope, attachment));
        if (plan?.success) return plan;
        // A model whose wearer gives it no place stands in its own frame.
        const answer: Relative<Value> = select(context,
          { lookup: plan ? { ...lookup, fallback: false, mount: { measured: {} } } : lookup });
        const result: Relative<Value> = plan ? beside(plan, answer) : answer;
        return result.success ? { ...result, value: { output: result.value } }
          : { ...result, value: result.value === null ? null : { output: result.value } };
      });
      if (initial.value === null) return unanswered(initial);
      if ("output" in initial.value) {
        const { output } = initial.value;
        return initial.success
          ? { ...initial, value: output }
          : { ...initial, value: output };
      }
      const plan = initial.value;
      const own: readonly string[] = [id, ...ownerPath(scope)];
      const cycleAt: number = mounts.findIndex(
        (mount) => mount.length === own.length && mount.every((step, i) => step === own[i]),
      );
      const mounted: Result<IModelMount> = cycleAt !== -1
        ? request.run<IModelMount, Finding>(site, () => ({
            success: false,
            value: null,
            errors: [
              familyFinding(
                "model.attachment",
                "cycle",
                ["attachment"],
                id,
                `Cyclic wearer reference through ${[...mounts.slice(cycleAt).map((mount) => mount[0]!), id].join(", ")}.`,
                "Remove the recursive attachment.",
              ),
            ],
          }))
        : resolveMount(plan);
      const mount: IModelMount = mounted.value ?? { measured: {} };
      return beside<Value, Told>(
        mounted,
        request.run<Value, Finding, Value | null>(site, (context) =>
          select(context, { lookup: { ...lookup, fallback: false, mount } }),
        ),
      );

      function resolveMount(plan: IModelMount.IPlan): Result<IModelMount> {
        const { wearer, names } = plan;
        const asked: string | null = plan.target === "site" ? plan.id : null;
        const carry: IAutoMovieCompilerModelProvider.IView["carry"] = kinds.get(wearer.target)?.view(
          request,
        ).carry;
        if (carry) {
          const carried = carry(wearer, { names, site: asked, solids: plan.clear !== undefined });
          const { measured, bones, site: surface, solids, unknown }: IAutoMovieCompilerModelProvider.ICarrier = carried.value;
          return beside<IModelMount, Told>(carried, request.run<IModelMount, Finding, IModelMount>(site, () => {
            if (unknown) return { success: false, value: { measured }, errors: [familyFinding("model.attachment", "reference",
              ["attachment", "id"], plan.id, `The ${wearer.target} ${wearer.id} has no site of this name with a direction.`, "Select a site that it measures.")] };
            // What could not be read has been told, and the model stands in its own frame.
            if (bones === null || (asked !== null && surface === null))
              return { success: true, value: { measured } };
            return stand(measured, (frame) => mountFrame({ ...plan, frame }, bones, [], surface ?? undefined),
              // The solids of a joint are given in its own frame.
              solids && ((id) => (solids[id] ?? []).map((shape) => {
                const { translation: position, rotation } = mountFrame(
                  { id, target: "joint", frame: of(shape.transform.position, shape.transform.rotation) }, bones, []);
                return { ...shape, transform: { position, rotation } };
              })));
          }));
        }
        const carrier = resolve(wearer, seed, [...mounts, own]);
        if (carrier.value === null) return unanswered(carrier);
        const { joints, model, features, solids } = carrier.value;
        const root = model.entity?.root;
        const bones = [
          ...(root ? [{ id: root.id, parent: null, rest: of(root.frame.position, root.frame.rotation) }] : []),
          ...joints,
        ];
        return beside<IModelMount, Told>(carrier, request.run<IModelMount, Finding, IModelMount>(site, () => {
          const { dimensions, provenance: { units } } = model;
          const measured: Record<string, IAutoMovieCompilerModelProvider.IMeasure> = {};
          for (const name of names) {
            if (!Object.hasOwn(dimensions, name) || !Object.hasOwn(units, name)) continue;
            const [value, unit] = [dimensions[name], units[name]];
            if (value !== undefined && unit !== undefined) measured[name] = { value, unit };
          }
          return stand(measured, (frame) => mountFrame({ ...plan, frame }, bones, model.affordances), (part) => {
            const ids: ReadonlySet<string> = new Set([part, ...features.flatMap(({ partId, source }) =>
              source.path[0] === part ? [partId] : [])]);
            return [...ids].flatMap((id) => Object.hasOwn(solids, id) ? solids[id]! : []);
          });
        }));

        function stand(
          measured: IModelMount["measured"], place: Parameters<typeof mountModel>[1], solidsOf: Parameters<typeof mountModel>[2],
        ): IAutoMovieResult<IModelMount, IAutoMovieCompilerRegistry.IRelative<Finding>, IModelMount> {
          const placed = modelResult("model.attachment", (issues): IModelMount =>
            ({ measured, ...mountModel(plan, place, solidsOf, issues) }));
          return placed.success ? placed : { ...placed, value: placed.value ?? { measured } };
        }
      }
    }
  };
}
