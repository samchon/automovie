import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelDraw,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
  IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IAutoMovieGeometryModelSweep } from "../../model/IAutoMovieGeometryModelSweep";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { PART_CARRIER } from "../model-compiler/PART_CARRIER";
import { PART_SWEEP } from "../model-compiler/PART_SWEEP";
import { pinModelReader } from "../model-compiler/pinModelReader";
import { prepareCompiledPart } from "../model-compiler/prepareCompiledPart";
import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { unanswered } from "../family/unanswered";
import { checkFormExpectation } from "../form-check/checkFormExpectation";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { checkModelRelations } from "../model-relation/checkModelRelations";
import { modelTangents } from "../model-tangents/modelTangents";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import { of } from "../rigid-transforms/transform/of";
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
import type { IModelTables } from "./IModelTables";
import { LENT_PRODUCT } from "./LENT_PRODUCT";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { MODEL_STRUCTURE } from "./MODEL_STRUCTURE";
import { MODEL_TABLES } from "./MODEL_TABLES";
import { PUBLISH_PART } from "./PUBLISH_PART";
import { admitModelAsset } from "./admitModelAsset";
import { assembleModel } from "./assembleModel";
import { assembledModelInput } from "./assembledModelInput";
import { bindModel } from "./bindModel";
import { bindProviders } from "./bindProviders";
import { contentProduct } from "./contentProduct";
import { detachModelData } from "./detachModelData";
import { detachParts } from "./detachParts";
import { freezeDrawings } from "./freezeDrawings";
import { indexProviders } from "./indexProviders";
import { isContentDemand } from "./isContentDemand";
import { joinFindings } from "./joinFindings";
import { layModelTables } from "./layModelTables";
import { modelAttempt } from "./modelAttempt";
import { modelKey } from "./modelKey";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";
import { modelResult } from "./modelResult";
import { modelState } from "./modelState";
import { modelStructureKey } from "./modelStructureKey";
import { modelSurface } from "./modelSurface";
import { mountModel } from "./mountModel";
import { planMount } from "./planMount";
import { prepareMountFrame } from "./prepareMountFrame";
import { providerTablesForDemand } from "./providerTablesForDemand";
import { resolveModelProperties } from "./resolveModelProperties";
import { suppliedModel } from "./suppliedModel";

/**
 * Register the reads of models in one session.
 *
 * @param providers Who calculates the kinds of declaration that are drawn elsewhere, and their own products.
 */
export function installModel(
  registry: IAutoMovieCompilerRegistry, providers: readonly IAutoMovieCompilerModelProvider[],
  sweep?: IAutoMovieGeometryModelSweep.Read,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
  type Finding = IAutoMovieModelReader.Finding;
  type Source = IAutoMovieCompilerModel.ISource;
  type Product = IAutoMovieCompilerModel.IProduct;
  type Told = IAutoMovieCompilerFinding<Finding | "stale">;
  type Result<Value> = IAutoMovieResult<Value, Told, Value | null>;
  type Relative<Value> = IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Finding>, Value | null>;
  type Asset = { scene: IAutoMovieModel; asset?: boolean; tables?: IModelTables };
  type Bound = IModelInput | Asset;
  // Only the request can ask another family to place a model. The tracked
  // query returns that plan instead of building a model without its wearer.
  type Initial<Value> = { output: Value } | IModelMount.IPlan;
  type Published = {
    readonly parts?: IAutoMovieGeometryPartCompiled;
    readonly revision?: number;
    readonly record: IModelRecord;
    /** The frozen drawings and solids of the record, behind a function since the record is charged for them. */
    readonly frozen: () => ReturnType<typeof freezeDrawings>;
    /** Resolved aggregate mass properties, computed once on first demand when deferred. */
    readonly properties: () => IAutoMovieCompiledModel["properties"];
    /** The content key of the record, made at its first read and kept with the publication. */
    readonly key: () => string;
    /** The key of the record without its look, which the content key is made of. */
    readonly structure: () => string;
  };
  /** Private slot bound only to publications exposed by this install; uncopyable by descriptors. */
  class RetainedPublication implements IAutoMovieModelPublication {
    readonly #published: Published;
    public declare readonly key: string;
    public readonly model: IAutoMovieCompiledModel;
    public constructor(model: IAutoMovieCompiledModel, value: Published) {
      this.#published = value;
      Object.defineProperty(this, "key", {
        enumerable: true,
        configurable: true,
        get: (): string => value.key(),
      });
      this.model = model;
      Object.setPrototypeOf(this, Object.prototype);
    }
    public static read(source: object): Published | undefined {
      return #published in source ? (source as RetainedPublication).#published : undefined;
    }
  }
  const providerHost: IAutoMovieCompilerModelProvider.IHost = {
    assemble(context, input) {
      const result: Relative<IModelRecord> = assembly(context, {
        input: assembledModelInput(input),
      });
      const scene: IAutoMovieModel | null =
        result.value !== null && result.value.scene.parts.length > 0
          ? result.value.scene
          : null;
      const warnings = result.warnings && { warnings: result.warnings };
      if (result.success && scene !== null)
        return { success: true, value: scene, ...warnings };
      const errors = result.success
        ? [
            familyFinding(
              "model.assembly",
              "range",
              ["parts"],
              null,
              "A model needs at least one part.",
              "Supply at least one readable part.",
            ),
          ]
        : result.errors;
      return { success: false, value: scene, errors, ...warnings };
    },
  };
  const { kinds, archives } = indexProviders(
    registry,
    [GARMENT_PROVIDER, ...providers],
    providerHost,
  );
  type Lookup = {
    tag: "model" | "supplied-model"; id: string; scope: readonly IAutoMovieCompilerOwner[];
    fallback: boolean; seed?: number; mount?: IModelMount;
  };
  type Target = Published | { lookup: Lookup } | { supplied: Asset };
  // A computed product takes what it reads as input and nothing else, so models that are
  // alike in that share one answer, whether they are asked by name or by publication.
  type Computation = IContentAsk & { readonly digest: string };
  const computed = registry.register<Computation, ReturnType<typeof contentProduct>, Finding>(
    {
      name: "model.contentProduct",
      key: ({ digest, demand }) => ({ digest, demand }),
      execute: (context, { input }) =>
        modelAttempt("model.product", (issues) =>
          context.service(
            "model." + input.type,
            (ask: IContentAsk) => contentProduct(ask, issues),
            input,
          ),
        ),
    },
  );
  // Its input holds a kept record, which stands for itself by its digest and is not copied.
  const contents = registry.register<
    { record: IModelRecord; type: ContentDemand["type"] }, IModelContents[ContentDemand["type"]], Finding
  >({
    name: "model.content",
    settled: true,
    execute: (_context, { input: { record, type } }) => ({
      success: true,
      value: MODEL_CONTENTS[type](record),
    }),
  });
  type Projection = ReturnType<typeof modelProduct>;
  const projection = registry.register<
    { target: Exclude<Target, Published>; demand: Product[1] }, Initial<Projection>, Finding,
    Initial<Projection> | null
  >({
    name: "model.product",
    settled: true,
    execute: (context, { input: { target, demand } }) =>
      load<Projection>(context, target, (result) => {
        if (result.value === null) return unanswered(result);
        if (isContentDemand(demand)) {
          const content = contents(context, {
            input: { record: result.value, type: demand.type },
          });
          const answer: Relative<Projection> = content.success
            ? beside(content, compute(context, content.value, demand))
            : content;
          return beside(result, answer);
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
      }),
  });
  const formCheck = registry.register<{
    target: Exclude<Target, Published> | Pick<Published, "record">; expectation: IAutoMovieFormExpectation;
  }, Initial<IAutoMovieFormCheck>, Finding, Initial<IAutoMovieFormCheck> | null>(
    {
      name: "model.formCheck",
      execute: (context, { input: { target, expectation } }) =>
        load<IAutoMovieFormCheck>(context, target, (result) => {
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
        }),
    },
  );
  const draw = registry.register<{
    draw: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>; measured?: IModelMount["measured"];
  }, IModelDraw, Finding, IModelDraw | null>({
    name: "model.draw",
    settled: true,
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
    settled: true,
    execute: (context, key) =>
      context.service("model.form", modelForms, key.input),
  });
  const surface = registry.register<
    Parameters<typeof modelSurface>[0], IAutoMovieMesh, Finding, null
  >({
    name: "model.surface",
    execute: (context, key) => context.service("model.surface", modelSurface, key.input),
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
      settled: true,
      execute: (_context, { input }) =>
        modelResult("model.supplied", (issues) => {
          if (input.asset) admitModelAsset(input.scene, issues);
          const record: IModelRecord = suppliedModel(input.scene, !input.asset, issues);
          return input.tables ? layModelTables(record, input.tables) : record;
        }),
    },
  );
  const assembly = registry.register<IModelInput, IModelRecord, Finding, IModelRecord | null>({
    name: "model.assembly",
    settled: true,
    execute(context, { input }): Relative<IModelRecord> {
      return modelResult("model.assembly", (issues): IModelRecord => {
        for (const { part, cause } of input.left ?? [])
          issues.blocked.set(part, cause);
        const needsMoments: boolean =
          input.physics !== null ||
          (input.bends?.length ?? 0) > 0 ||
          input.joints.some((joint) => "beam" in joint && joint.beam !== undefined);
        const record: IModelRecord = assembleModel({ ...input, deferProperties: true }, (
          shape,
          physical,
          index,
        ) => {
          const usesPhysical: boolean =
            physical &&
            (shape.type === "mesh" ||
              shape.type === "sheet" ||
              shape.type === "revolution" ||
              shape.type === "pattern");
          return issues.take(
            form(context, {
              input: {
                shape,
                physical: usesPhysical,
                ...(needsMoments ? {} : { moments: false }),
              },
            }),
            ["parts", index, "shape"],
          );
        }, issues, (drawing) => surface(context, { input: drawing }));
        const hasRelations: boolean = (input.relations?.length ?? 0) > 0;
        if (record.joints.length > 0 || hasRelations) {
          // A relation is measured over the states of the joints, so the rest has to be one of them.
          const rests = issues.attempt("model.assembly", ["joints"], () => modelState(record)({}));
          if (rests && hasRelations) {
            // A repeat whose parts are all left out has no copies to name.
            const repeats = (input.repeats ?? []).filter(({ parts }) =>
              !parts?.length || parts.some((part) => !issues.blocked.has(part)));
            issues.attempt("model.relation", ["relations"], () =>
              checkModelRelations(record, input.relations ?? [], repeats, issues, input.indices?.relations, input.mirrors));
          }
        }
        const props = record.model.properties;
        const deferred: boolean =
          props !== null &&
          props.inertia.xx === 0 &&
          props.inertia.yy === 0 &&
          props.inertia.zz === 0 &&
          props.inertia.xy === 0 &&
          props.inertia.xz === 0 &&
          props.inertia.yz === 0 &&
          Object.keys(record.moments).length > 0;
        return deferred ? { ...record, deferredProperties: true } : record;
      });
    },
  });
  // Keep the selector small. The fields and referenced members read while binding
  // determine invalidation. The answer is the declaration with its references
  // resolved, so the built meshes are stored once, as the assembly's own answer.
  const binding = registry.register<Lookup, Bound | IModelMount.IPlan, Finding, Bound | null>({
    name: "model.bind",
    settled: true,
    execute(context, { input }) {
      const { tag, id, scope, fallback, mount, seed } = input;
      // A nested assembly has neither its own mount nor a fallback. A successful
      // build can serve every route here, but findings still belong to each use.
      type Entry = {
        active?: number;
        member?: ReturnType<typeof context.member<"model">> | null;
        asset?: ReturnType<typeof context.member<"supplied-model">> | null;
        built?: Relative<IModelRecord>;
      };
      const entries: IPathTree<string, Entry> = { next: new Map() };
      const dimensions = new Map<IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>, Relative<IModelDraw>>();
      function entry(
        tag: Lookup["tag"],
        id: string,
        scope: readonly IAutoMovieCompilerOwner[],
      ): Entry {
        const node = pathNode(entries, [tag, id, ...ownerPath(scope)]);
        node.value ??= {};
        return node.value;
      }
      function declared(
        row: Entry,
        id: string,
        scope: readonly IAutoMovieCompilerOwner[],
      ): Entry["member"] {
        if (row.member === undefined)
          row.member = context.member("model", id, scope) ?? null;
        return row.member;
      }
      function offered(
        row: Entry,
        id: string,
        scope: readonly IAutoMovieCompilerOwner[],
      ): Entry["asset"] {
        if (row.asset === undefined)
          row.asset = context.member("supplied-model", id, scope) ?? null;
        return row.asset;
      }
      /** Ids of the declarations being bound, the outermost first. */
      const route: string[] = [];
      // Read the attachment under the same dependency as the root binding.
      // Unmounted roots reuse the member below, also on a cycle back to it.
      if (tag === "model" && !mount) {
        const owner = declared(entry(tag, id, scope), id, scope);
        const attachment = owner?.field("attachment")?.value;
        if (owner && attachment) {
          const plan = modelAttempt("model.attachment", () => planMount(context, owner, scope, attachment));
          if (plan.success) return plan;
          return beside(plan, bindAt(context, tag, id, scope, false, { measured: {} }));
        }
      }
      return bindAt(context, tag, id, scope, fallback, mount);

      function bindAt(
        context: IAutoMovieCompilerQueryContext, tag: "model" | "supplied-model", id: string,
        scope: readonly IAutoMovieCompilerOwner[], fallback: boolean = false, mount?: IModelMount,
      ): Relative<Bound> {
        const current = entry(tag, id, scope);
        if (current.active !== undefined) return { success: false, value: null, errors: [
          familyFinding("model.assembly", "cycle", [], id,
            `Cyclic nested assembly through ${[...route.slice(current.active), id].join(", ")}.`, "Remove the recursive member."),
        ] };
        const member = tag === "model" && declared(current, id, scope);
        if (member) {
          const raw = member.field("draw")!.value;
          const selected = draw(context, { input: { draw: raw.seed === undefined && seed !== undefined ? { ...raw, seed } : raw,
              ...(mount && { measured: mount.measured }) } });
          return modelResult("model.bind", (issues): IModelInput => {
            const own: IModelDraw = issues.attempt("model.draw", ["draw"], () => issues.take(selected, ["draw"]))
              ?? { dimensions: {}, provenance: { models: {}, units: {}, bands: {}, figures: {} } };
            const bound: IModelInput = bindModel(context, member, scope, own,
              (input, path, dependency) => {
                let result = dimensions.get(input);
                if (!result) {
                  result = draw(context, { input: { draw: input } });
                  dimensions.set(input, result);
                }
                return issues.take(result, path, dependency);
              },
              issues, route.length === 0 ? (mount?.frame ?? null) : undefined);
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
                else while (chain.length) {
                  const at = entry(target, use.id, chain);
                  if (
                    target === "model" ? declared(at, use.id, chain) : offered(at, use.id, chain)
                  )
                    break;
                  chain = chain.slice(0, -1);
                }
              }
              current.active = route.push(id) - 1;
              const from: number = issues.errors.length;
              try {
                const child = entry(target, use.id, chain);
                const result = child.built ?? build(context, bindAt(context, target, use.id, chain));
                if (result.success) child.built = result;
                children[ordinal] = issues.take(result, ["parts", ordinal, "shape", "model"]);
              } catch (error) {
                issues.collect(error, "model.assembly", ["parts", ordinal, "shape", "model"]);
                issues.block(part.id, from);
              } finally {
                route.pop();
                delete current.active;
              }
            }
            return { ...bound,
              ...(mount?.clear && { clear: mount.clear }),
              ...(Object.keys(children).length ? { assemblies: children } : {}),
              ...(issues.blocked.size ? { left: [...issues.blocked].map((
                [part, cause],
              ) =>
                ({ part, ...(cause && { cause }) })) } : {}),
            };
          });
        }
        const asset = (tag === "supplied-model" || fallback) &&
          offered(tag === "supplied-model" ? current : entry("supplied-model", id, scope), id, scope);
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
    bound: Relative<Bound>,
  ): Relative<IModelRecord> {
    return modelResult("model.bind", (issues): IModelRecord => {
      const input: Bound = issues.take(bound);
      return issues.take(
        "scene" in input
          ? supplied(context, { input })
          : assembly(context, { input }),
      );
    });
  }
  function ready<Value>(answer: Relative<Value>): Relative<Initial<Value>> {
    return answer.success
      ? { ...answer, value: { output: answer.value } }
      : {
          ...answer,
          value: answer.value === null ? null : { output: answer.value },
        };
  }
  function selectBound<Value>(
    context: IAutoMovieCompilerQueryContext,
    target: Exclude<Target, Published>,
    consume: (bound: Relative<Bound>) => Relative<Value>,
  ): Relative<Initial<Value>> {
    if ("supplied" in target)
      return ready(consume({ success: true, value: target.supplied }));
    const result = binding(context, { input: target.lookup });
    if (!result.success) return ready(consume(result));
    const { value } = result;
    if ("wearer" in value) return { ...result, value };
    return ready(consume({ ...result, value }));
  }
  function load<Value>(
    context: IAutoMovieCompilerQueryContext,
    target: Exclude<Target, Published> | Pick<Published, "record">,
    consume: (result: Relative<IModelRecord>) => Relative<Value>,
  ): Relative<Initial<Value>> {
    if ("record" in target)
      return ready(consume({ success: true, value: target.record }));
    return selectBound(context, target, (bound) =>
      consume(build(context, bound)),
    );
  }
  function compute(
    context: IAutoMovieCompilerQueryContext, content: IModelContents[ContentDemand["type"]], demand: ContentDemand,
  ): Relative<ReturnType<typeof contentProduct>> {
    // The table of contents pairs each type with what it reads.
    return computed(context, {
      input: { type: demand.type, content, demand, digest: context.digest(content) } as Computation,
    });
  }
  function keep(record: IModelRecord): Published {
    const frozen = freezeDrawings({
      parts: record.model.parts, cells: record.model.cells, solids: record.solids,
    });
    let key: string | undefined;
    let structure: string | undefined;
    let properties: IAutoMovieCompiledModel["properties"] | undefined;
    const resolvedProperties = (): IAutoMovieCompiledModel["properties"] =>
      properties === undefined
        ? (properties = resolveModelProperties(record))
        : properties;
    // Both keys name the same scene. Snapshot the table references only on first demand.
    let tables: IModelRecord | undefined;
    const content = (): IModelRecord => (tables ??= { ...record });
    const structureOf = (): string =>
      (structure ??= modelStructureKey(content(), resolvedProperties()));
    return {
      record,
      frozen: () => frozen,
      properties: resolvedProperties,
      key: () => (key ??= modelKey(content(), resolvedProperties(), structureOf())),
      structure: structureOf,
    };
  }
  // A publication holds the kept record itself, so content projections compute
  // lazily on demand without duplicating the full record in the cache. It belongs to what
  // was bound, so two seeds that give a model the same sizes share it with its key.
  const drawn = registry.register<IModelInput | Asset, Published, Finding, Published | null>(
    {
      name: "model.drawing",
      opaque: true,
      equals: isSameRecord,
      execute(context, { input }) {
        const result: Relative<IModelRecord> = build(context, {
          success: true,
          value: input,
        });
        if (result.value === null) return unanswered(result);
        const value = keep(result.value);
        return result.success ? { ...result, value } : { ...result, value };
      },
    },
  );
  const published = registry.register<
    { readonly target: Exclude<Target, Published> }, Initial<Published>, Finding, Initial<Published> | null
  >({
    name: "model.publication",
    opaque: true,
    equals: (a, b) => "output" in a && "output" in b && isSameRecord(a.output, b.output),
    execute: (context, { input: { target } }) =>
      selectBound<Published>(context, target, (bound) =>
        modelResult("model.bind", (issues): Published =>
          issues.take(drawn(context, { input: issues.take(bound) })),
        ),
      ),
  });
  /** Load a record together with the drawings of it that can be handed out as they are. */
  function publish(
    context: IAutoMovieCompilerQueryContext,
    target: Target,
  ): Relative<Initial<Published>> {
    return "record" in target
      ? { success: true, value: { output: target } }
      : published(context, { input: { target } });
  }
  /** The database keeps the object of an equal record. */
  function isSameRecord(before: Published, after: Published): boolean {
    return before.record === after.record;
  }
  function expose(published: Published): IAutoMovieModelPublication {
    const { record, frozen, properties } = published;
    const source: IAutoMovieCompiledModel = record.deferredProperties
      ? { ...record.model, properties: properties() }
      : record.model;
    return new RetainedPublication(detachParts(source, frozen()), published);
  }
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModel => {
    const providerFor = bindProviders(request);
    function providerOf(source: Source): IAutoMovieCompilerModelProvider.IView | undefined {
      if (typeof source === "string") return undefined;
      const slot = kinds.get("target" in source ? source.target : source.type);
      return slot && providerFor(slot.view);
    }
    const view: IAutoMovieCompilerModel & {
      [PART_CARRIER]: (target: string) => IAutoMovieCompilerModelProvider.IView["carry"];
      [PART_SWEEP]?: IAutoMovieGeometryModelSweep.Read;
      [PUBLISH_PART]: (
        record: IModelRecord, parts?: IAutoMovieGeometryPartCompiled, revision?: number,
      ) => IAutoMovieModelPublication;
      [ENVIRONMENT_MODEL]: (
        source: Source,
        seed?: number,
      ) => Result<IAutoMovieModelPublication>;
      [LENT_PRODUCT]: typeof product;
      [MODEL_STRUCTURE]: (publication: IAutoMovieModelPublication) => (() => string) | undefined;
    } = {
      compile: (source) => view[ENVIRONMENT_MODEL](source),
      [PART_CARRIER](target) {
        const slot = kinds.get(target);
        return slot && providerFor(slot.view).carry;
      },
      ...(sweep && { [PART_SWEEP]: sweep }),
      [PUBLISH_PART]: (record, parts, revision) => expose({
        ...keep(record), ...(parts && { parts }), revision: revision ?? request.revision ?? 0,
      }),
      [ENVIRONMENT_MODEL](
        source: Source,
        seed?: number,
      ): Result<IAutoMovieModelPublication> {
        const provider = seed === undefined ? providerOf(source) : undefined;
        if (provider?.compile) return provider.compile(source);
        const result = read<Published>(source, publish, seed);
        // An opaque answer comes back uncopied; detach the public model so caller mutations
        // cannot corrupt the cached compiler record.
        if (result.value === null) return unanswered(result);
        const publication = expose({ ...result.value, revision: request.revision ?? 0 });
        const warnings = result.warnings && { warnings: [...result.warnings] };
        return result.success ? { success: true, value: publication, ...warnings }
          : { success: false, value: publication, errors: [...result.errors], ...warnings };
      },
      prepare(source, preparation): Result<IAutoMoviePreparedModelReader> {
        if (typeof source !== "object" || !("key" in source)) {
          const provider = providerOf(source);
          if (provider?.prepare) return provider.prepare(source, preparation);
        }
        const result = read<Published>(source, publish);
        if (result.value === null) return unanswered(result);
        const { record, frozen, properties, parts } = result.value;
        const revision: number = result.value.revision ?? request.revision ?? 0;
        if (parts)
          return beside<IAutoMoviePreparedModelReader, Told>(result, prepareCompiledPart(
            view, parts, { ports: [], controls: [], ...preparation.parts, model: preparation }, revision,
          ));
        return beside<IAutoMoviePreparedModelReader, Told>(result, modelResult("model.prepare", (issues) => {
          for (const field of ["ports", "controls"] as const)
            preparation.parts?.[field].forEach((name, index) =>
              issues.tell("model.prepare", "reference", ["parts", field, index],
                "This model has no occurrence export of that name.", name));
          const reader = modelReader(record, preparation, issues, frozen(), properties, sweep);
          return pinModelReader(revision, reader.joints, reader);
        }));
      },
      product,
      [LENT_PRODUCT]: (...args) => project(args, (value) => value),
      // The reader holds the record alone, so it can outlive this request.
      [MODEL_STRUCTURE]: (publication) => RetainedPublication.read(publication)?.structure,
      checkForm(source, expectation) {
        // The input of a query is told apart by its content, which a function has none of.
        // Form checks read only `record.scene`, so providers need not dispatch unrelated tables.
        return read<IAutoMovieFormCheck>(
          source,
          (context, target) => formCheck(context, { input: {
            target: "record" in target ? { record: target.record } : target, expectation,
          } }),
          undefined,
          [],
          [],
        );
      },
      tangents: (input) => request.run({}, (context) => tangents(context, { input })),
      archive(kind, preparation) {
        const writerOf = archives.get(kind);
        const writer = writerOf && providerFor(writerOf).archive;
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
      return project(args, copyPlainContent);
    }

    /** Complete a public scene while allowing drawing-only readers to skip the body. */
    function providerScene(
      source: Source, slot: IModelSlot, includeBody: boolean,
    ): Result<IAutoMovieModel> {
      const provider = providerFor(slot.view);
      const scene = provider.product(source, { type: "scene" });
      if (!includeBody || scene.value?.body !== null || !slot.products.includes("body"))
        return scene;
      const body = provider.product(source, { type: "body" });
      const result = joinFindings(scene, body);
      return body.value === null ? result : {
        ...result, value: { ...scene.value, body: body.value },
      };
    }

    /** Read one product, which `own` detaches from the record of a publication. */
    function project<const T extends Product>(
      args: T, own: <Value>(
        value: Value,
        frozen: ReturnType<typeof freezeDrawings>,
      ) => Value,
    ): Result<IAutoMovieModelProducts[T[1]["type"]]>;
    function project(
      args: Product, own: <Value>(
        value: Value,
        frozen: ReturnType<typeof freezeDrawings>,
      ) => Value,
    ): Result<IAutoMovieModelProducts[keyof IAutoMovieModelProducts]> {
      const [source, demand] = args;
      const slot: IModelSlot | undefined = typeof source === "object" && !("key" in source)
        ? kinds.get("target" in source ? source.target : source.type)
        : undefined;
      if (slot?.products.includes(demand.type))
        return demand.type === "scene"
          ? providerScene(source as Source, slot, true)
          : providerFor(slot.view).product(...args);
      const offers: readonly string[] = [
        ...(slot?.products ?? []),
        ...DRAWN_PRODUCTS,
      ];
      return read<Projection>(source, (context, target) => {
        if ("record" in target && target.parts) {
          const type = demand.type;
          const parts = target.parts;
          if (type === "acoustic" || type === "frictions" || type === "beams" ||
              type === "relations" || type === "fits")
            return ready<Projection>(modelResult<Projection>("model.product", (issues) =>
              own(issues.take<Projection>(AutoMovieGeometryPartLaws[type](parts)), target.frozen()),
            ));
        }
        if (!offers.includes(demand.type)) return { success: false, value: null, errors: [
          familyFinding("model.product", "unsupported", [], demand.type, `This model has no product ${demand.type}.`,
            `Ask it for ${offers.join(", ")}.`),
        ] };
        // Project a live selector before crossing the database's copy boundary.
        // A publication already names its record, so compute content projections on demand
        // and hand out a detached copy with the frozen drawings, so caller mutation cannot corrupt the cached record.
        if (!("record" in target))
          return projection(context, { input: { target, demand } });
        if (demand.type === "properties")
          return ready<Projection>(modelAttempt("model.product", () =>
            own(target.properties(), target.frozen()),
          ));
        if (isContentDemand(demand))
          return ready<Projection>(compute(context, MODEL_CONTENTS[demand.type](target.record), demand));
        return ready<Projection>(modelAttempt("model.product", (issues) =>
          own(modelProduct(target.record, demand, issues), target.frozen()),
        ));
      }, undefined, [], offers.includes(demand.type) ? providerTablesForDemand(demand.type) : [],
      demand.type === "provenance");
    }

    function resolve(
      source: Source | IAutoMovieModelPublication, seed?: number, mounts: readonly (readonly string[])[] = [],
    ): Result<IModelRecord> {
      return read<IModelRecord>(
        source,
        (context, target) =>
          load<IModelRecord>(context, target, (result) => result),
        seed,
        mounts,
      );
    }

    function read<Value>(
      source: Product[0],
      select: (
        context: IAutoMovieCompilerQueryContext,
        target: Target,
      ) => Relative<Initial<Value>>,
      seed?: number,
      mounts: readonly (readonly string[])[] = [],
      neededTables: readonly (keyof IModelTables)[] = MODEL_TABLES,
      includeBody: boolean = neededTables === MODEL_TABLES,
    ): Result<Value> {
      // Publications, supplied scenes and already placed models need no
      // further request to another family.
      function complete(
        context: IAutoMovieCompilerQueryContext,
        target: Target,
      ): Relative<Value> {
        const answer = select(context, target);
        if (answer.value === null) return unanswered(answer);
        if (!("output" in
          answer.value))
          throw new Error("Unexpected second model attachment.");
        const { output } = answer.value;
        return answer.success
          ? { ...answer, value: output }
          : { ...answer, value: output };
      }
      if (typeof source !== "string" && "key" in source) {
        const published: Published | undefined = RetainedPublication.read(source);
        // A copy does not carry the slot, so nothing but the publication itself is read here.
        if (!published) return { success: false, value: null, errors: [
          familyFinding("model.publication", "reference", [], source.key,
            "Unknown model publication.", "Use the publication returned by this compiler."),
        ] };
        return request.run<Value, Finding, Value | null>({}, (context) =>
          complete(context, published),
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
        const provider = providerFor(slot.view);
        const scene = providerScene(source as Source, slot, includeBody);
        if (scene.value === null) return unanswered(scene);
        // A scene names no joint of its own, so what the provider calculates beside it is laid over its record.
        const tables: { -readonly [Name in keyof IModelTables]: IModelTables[Name] } = {};
        let drawing: Result<unknown> = scene;
        const lay = <Name extends keyof IModelTables>(type: Name): void => {
          const asked = [source, { type }] as unknown as Product;
          const table = provider.product(...asked) as unknown as Result<IModelTables[Name]>;
          if (table.value !== null) tables[type] = table.value;
          drawing = joinFindings(drawing, table);
        };
        for (const type of neededTables) if (slot.products.includes(type)) lay(type);
        const supplied: Asset = { scene: scene.value, ...(Object.keys(tables).length > 0 && { tables }) };
        return beside<Value, Told>(
          drawing,
          request.run<Value, Finding, Value | null>(site, (context) =>
            complete(context, { supplied }),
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
      const initial = request.run<Initial<Value>, Finding, Initial<Value> | null>(
        site,
        (context) => select(context, { lookup }),
      );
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
        beside(initial, mounted),
        request.run<Value, Finding, Value | null>(site, (context) =>
          complete(context, { lookup: { ...lookup, fallback: false, mount } }),
        ),
      );

      function resolveMount(plan: IModelMount.IPlan): Result<IModelMount> {
        const { wearer, names } = plan;
        const asked: string | null = plan.target === "site" ? plan.id : null;
        const carry = view[PART_CARRIER](wearer.target);
        if (carry) {
          const carried = carry(wearer, {
            names,
            site: asked,
            solids: plan.clear !== undefined,
          });
          const { measured, bones, site: surface, solids, unknown }: IAutoMovieCompilerModelProvider.ICarrier = carried.value;
          return beside<IModelMount, Told>(carried, request.run<IModelMount, Finding, IModelMount>(site, () => {
            if (unknown) return { success: false, value: { measured }, errors: [familyFinding("model.attachment", "reference",
              ["attachment", "id"], plan.id, `The ${wearer.target} ${wearer.id} has no site of this name with a direction.`, "Select a site that it measures.")] };
            // What could not be read has been told, and the model stands in its own frame.
            if (bones === null || (asked !== null && surface === null))
              return { success: true, value: { measured } };
            const resolveFrame = prepareMountFrame(bones, []);
            return stand(measured, (frame) => resolveFrame({ ...plan, frame }, surface ?? undefined),
              // The solids of a joint are given in its own frame.
              solids && ((id) => (solids[id] ?? []).map((shape) => {
                const { translation: position, rotation } = resolveFrame(
                  { id, target: "joint", frame: of(shape.transform.position, shape.transform.rotation) });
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
            if (!Object.hasOwn(dimensions, name) || !Object.hasOwn(units, name))
              continue;
            const [value, unit] = [dimensions[name], units[name]];
            if (value !== undefined && unit !== undefined)
              measured[name] = { value, unit };
          }
          const resolveFrame = prepareMountFrame(bones, model.affordances);
          let featurePartsByRoot: Map<string, string[]> | undefined;
          return stand(measured, (frame) => resolveFrame({ ...plan, frame }), (
            part,
          ) => {
            if (featurePartsByRoot === undefined) {
              featurePartsByRoot = new Map();
              for (const { partId, source } of features) {
                const rootId: string | undefined = source.path[0];
                if (rootId === undefined) continue;
                let list: string[] | undefined = featurePartsByRoot.get(rootId);
                if (!list) featurePartsByRoot.set(rootId, list = []);
                list.push(partId);
              }
            }
            const ids: ReadonlySet<string> = new Set([part, ...(featurePartsByRoot.get(part) ?? [])]);
            return [...ids].flatMap((id) => Object.hasOwn(solids, id) ? solids[id]! : []);
          });
        }));

        function stand(
          measured: IModelMount["measured"], place: Parameters<typeof mountModel>[1], solidsOf: Parameters<typeof mountModel>[2],
        ): IAutoMovieResult<IModelMount, IAutoMovieCompilerRegistry.IRelative<Finding>, IModelMount> {
          const placed = modelResult("model.attachment", (
            issues,
          ): IModelMount =>
            ({ measured, ...mountModel(plan, place, solidsOf, issues) }));
          return placed.success
            ? placed
            : { ...placed, value: placed.value ?? { measured } };
        }
      }
    }
  };
}
