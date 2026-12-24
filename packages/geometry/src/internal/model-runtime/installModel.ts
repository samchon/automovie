import type {
  IAutoMovieBodyMeasure, IAutoMovieCompilerFinding, IAutoMovieCompilerModel, IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieFormCheck, IAutoMovieFormExpectation, IAutoMovieModel, IAutoMovieModelDraw,
  IAutoMovieModelProducts, IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import { checkFormExpectation } from "../form-check/checkFormExpectation";
import { installCut } from "../garment-cut/installCut";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { checkModelRelations } from "../model-relation/checkModelRelations";
import { modelTangents } from "../model-tangents/modelTangents";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";
import { prepareSkinContact } from "../skinning/prepareSkinContact";
import { ENVIRONMENT_MODEL } from "./ENVIRONMENT_MODEL";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import type { ContentDemand } from "./ContentDemand";
import type { IContentAsk } from "./IContentAsk";
import type { IModelContents } from "./IModelContents";
import type { IModelInput } from "./IModelInput";
import type { IModelMount } from "./IModelMount";
import type { IModelRecord } from "./IModelRecord";
import { admitModelAsset } from "./admitModelAsset";
import { assembleModel } from "./assembleModel";
import { bindModel } from "./bindModel";
import { contentProduct } from "./contentProduct";
import { detachModelData } from "./detachModelData";
import { isContentDemand } from "./isContentDemand";
import { modelAttempt } from "./modelAttempt";
import { modelCut } from "./modelCut";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";
import { modelResult } from "./modelResult";
import { mountFrame } from "./mountFrame";
import { planMount } from "./planMount";
import { modelState } from "./modelState";
import { suppliedModel } from "./suppliedModel";

export function installModel(
  registry: IAutoMovieCompilerRegistry,
  human: (request: IAutoMovieCompilerRequest) =>
    Pick<IAutoMovieCompilerModel, "product" | "encodeSkin" | "rings" | "polygonContacts" | "prepareSites">,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
  type Finding = IAutoMovieModelReader.Finding;
  type Source = IAutoMovieCompilerModel.ISource;
  type Product = IAutoMovieCompilerModel.IProduct;
  type Result<Value> = IAutoMovieResult<Value, IAutoMovieCompilerFinding<Finding | "stale">, null>;
  type Relative<Value> = IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Finding>, Value | null>;
  type Asset = { scene: IAutoMovieModel; runningGear?: IModelRecord["runningGear"]; asset?: boolean };
  type Published = { readonly record: IModelRecord; readonly contents: IModelContents };
  const publications: WeakMap<IAutoMovieModelPublication, Published> = new WeakMap();
  const cut = installCut(registry);
  type Lookup = {
    tag: "model" | "supplied-model"; id: string; scope: readonly IAutoMovieCompilerOwner[];
    fallback: boolean; seed?: number; mount?: IModelMount;
  };
  type Target = Published | { lookup: Lookup } | { supplied: Asset };
  // A computed product takes what it reads as input and nothing else, so models that are
  // alike in that share one answer, whether they are asked by name or by publication.
  const computed = registry.register<IContentAsk, ReturnType<typeof contentProduct>, Finding, "content">({
    name: "model.contentProduct", keying: "content",
    execute: (context, { input }) => modelAttempt("model.product", () =>
      context.service("model." + input.type, contentProduct, input)),
  });
  // Its input holds a kept record, which stands for itself by its digest and is not copied.
  const contents = registry.register<
    { record: IModelRecord; type: ContentDemand["type"] }, IModelContents[ContentDemand["type"]], Finding, "content"
  >({
    name: "model.content", keying: "content",
    execute: (_context, { input: { record, type } }) => ({ success: true, value: MODEL_CONTENTS[type](record) }),
  });
  const projection = registry.register<
    { target: Exclude<Target, Published>; demand: Product[1] }, ReturnType<typeof modelProduct>, Finding, "content",
    ReturnType<typeof modelProduct> | null
  >({
    name: "model.product", keying: "content",
    execute(context, { input: { target, demand } }) {
      const result: Relative<IModelRecord> = load(context, target);
      if (result.value === null) return unbuilt(result);
      if (isContentDemand(demand)) {
        const content = contents(context, { type: "content", input: { record: result.value, type: demand.type } });
        return content.success ? beside(result, compute(context, content.value, demand)) : content;
      }
      return beside(result, modelAttempt("model.product", () =>
        context.service("model." + demand.type, (record: IModelRecord) => modelProduct(record, demand), result.value!)));
    },
  });
  const formCheck = registry.register<{
    target: Target; expectation: IAutoMovieFormExpectation;
  }, IAutoMovieFormCheck, Finding, "content", IAutoMovieFormCheck | null>({
    name: "model.formCheck", keying: "content",
    execute(context, { input: { target, expectation } }) {
      const result: Relative<IModelRecord> = load(context, target);
      if (result.value === null) return unbuilt(result);
      return beside(result, modelAttempt("model.formCheck", () =>
        context.service("model.formCheck", (record: IModelRecord) =>
          checkFormExpectation(record.scene, expectation), result.value!)));
    },
  });
  const draw = registry.register<{
    draw: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>; measured?: IModelMount["measured"];
  }, IModelDraw, Finding, "content", IModelDraw | null>({
    name: "model.draw", keying: "content",
    execute: (context, key) => context.service("model.draw",
      ({ draw, measured }: typeof key.input) => drawModel(draw, measured), key.input),
  });
  const form = registry.register<
    Parameters<typeof modelForms>[0], readonly IModelForm[], Finding, "content", readonly IModelForm[] | null
  >({
    name: "model.form", keying: "content",
    execute: (context, key) => context.service("model.form", modelForms, key.input),
  });
  const tangents = registry.register<IAutoMovieCompilerModel.ITangents, Float32Array, Finding, "content">({
    name: "model.tangents", keying: "content",
    execute: (context, key) => context.service("model.tangents", modelTangents, key.input),
  });
  const supplied = registry.register<Asset, IModelRecord, Finding, "content", IModelRecord | null>({
    name: "model.supplied", keying: "content",
    execute: (context, { input }) => modelResult("model.supplied", (issues) => {
      if (input.asset) admitModelAsset(input.scene, issues);
      return suppliedModel(input.scene, input.runningGear, (value: unknown): string => context.digest(value), !input.asset);
    }),
  });
  const assembly = registry.register<IModelInput, IModelRecord, Finding, "content", IModelRecord | null>({
    name: "model.assembly", keying: "content",
    execute(context, { input }): Relative<IModelRecord> {
      return modelResult("model.assembly", (issues): IModelRecord => {
        for (const { part, cause } of input.left ?? []) issues.blocked.set(part, cause);
        const record: IModelRecord = assembleModel(input, (shape, physical, index) =>
          issues.take(form(context, { type: "content", input: { shape, physical } }),
            ["parts", index, "shape"]), (value: unknown): string => context.digest(value), issues);
        // A relation is measured over the states of the joints, so the rest has to be one of them.
        const rests = issues.attempt("model.assembly", ["joints"], () => modelState(record)({}));
        // A repeat whose parts are all left out has no copies to name.
        const repeats = (input.repeats ?? []).filter(({ parts }) =>
          !parts?.length || parts.some((part) => !issues.blocked.has(part)));
        if (rests) issues.attempt("model.relation", ["relations"], () =>
          checkModelRelations(record, input.relations ?? [], repeats, issues, input.indices?.relations));
        return record;
      });
    },
  });
  // Keep the selector small. The fields and referenced members read while binding
  // determine invalidation. The answer is the declaration with its references
  // resolved, so the built meshes are stored once, as the assembly's own answer.
  const binding = registry.register<Lookup, IModelInput | Asset, Finding, "content", IModelInput | Asset | null>({
    name: "model.bind", keying: "content",
    execute(context, { input }): Relative<IModelInput | Asset> {
      const { tag, id, scope, fallback, mount, seed } = input;
      /** The declarations being bound, by family, id and scope. */
      const active: IPathTree<string, boolean> = { next: new Map() };
      return bindAt(context, tag, id, scope, fallback, mount);

      function bindAt(
        context: IAutoMovieCompilerQueryContext, tag: "model" | "supplied-model", id: string,
        scope: readonly IAutoMovieCompilerOwner[], fallback: boolean = false, mount?: IModelMount,
      ): Relative<IModelInput | Asset> {
        const current = pathNode(active, [tag, id, ...ownerPath(scope)]);
        if (current.value) return { success: false, value: null, errors: [
          familyFinding("model.assembly", "cycle", [], id, "Cyclic nested assembly.", "Remove the recursive member."),
        ] };
        const member = tag === "model" && context.member("model", id, scope);
        if (member) {
          const raw = member.field("draw")!.value;
          const selected = draw(context, { type: "content",
            input: { draw: raw.seed === undefined && seed !== undefined ? { ...raw, seed } : raw,
              ...(mount && { measured: mount.measured }) } });
          return modelResult("model.bind", (issues): IModelInput => {
            const own: IModelDraw = issues.attempt("model.draw", ["draw"], () => issues.take(selected, ["draw"]))
              ?? { dimensions: {}, provenance: { models: {}, units: {}, bands: {}, figures: {} } };
            const bound: IModelInput = bindModel(context, member, scope, own,
              (input, path, dependency) => issues.take(draw(context, { type: "content", input: { draw: input } }), path, dependency),
              issues, mount?.frame);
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
                else while (chain.length && !context.member(target, use.id, chain)) chain = chain.slice(0, -1);
              }
              current.value = true;
              const from: number = issues.errors.length;
              try {
                children[ordinal] = issues.take(build(context, bindAt(context, target, use.id, chain)),
                  ["parts", ordinal, "shape", "model"]);
              } catch (error) {
                issues.collect(error, "model.assembly", ["parts", ordinal, "shape", "model"]);
                issues.block(part.id, from);
              } finally {
                current.value = false;
              }
            }
            const broken = finiteInputs("model.bind", {
              materials: bound.materials, images: bound.images, correction: bound.correction,
            });
            issues.errors.push(...broken);
            const finite = (field: string, i?: number): boolean => !broken.some(({ segments }) =>
              segments[0] === field && (i === undefined || segments[1] === i));
            const { correction, ...rest } = bound;
            return { ...rest,
              ...(Object.keys(children).length ? { assemblies: children } : {}),
              ...(broken.length ? { materials: bound.materials.filter((_, i) => finite("materials", i)),
                images: bound.images.filter((_, i) => finite("images", i)) } : {}),
              ...(correction && finite("correction") ? { correction } : {}),
              ...(issues.blocked.size ? { left: [...issues.blocked].map(([part, cause]) =>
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
        const runningGear = detachModelData<IAutoMovieSuppliedModel["runningGear"]>(asset.field("runningGear")?.value);
        const scene: IAutoMovieModel = input.type === "asset" ? { ...input.model, id } : {
          id, name: id, origin: "generated", parts: [], materials: [], skeleton: null, body: null, asset: null,
          entity: { ...input.entity, id },
        };
        return { success: true, value: { scene, runningGear, asset: input.type === "asset" } };
      }
    },
  });
  /** Assemble a bound declaration, or admit the model it supplies. */
  function build(context: IAutoMovieCompilerQueryContext, bound: Relative<IModelInput | Asset>): Relative<IModelRecord> {
    return modelResult("model.bind", (issues): IModelRecord => {
      const input: IModelInput | Asset = issues.take(bound);
      return issues.take("scene" in input ? supplied(context, { type: "content", input })
        : assembly(context, { type: "content", input }));
    });
  }
  function load(context: IAutoMovieCompilerQueryContext, target: Target): Relative<IModelRecord> {
    if ("record" in target) return { success: true, value: target.record };
    return build(context, "supplied" in target ? { success: true, value: target.supplied }
      : binding(context, { type: "content", input: target.lookup }));
  }
  /** The answer to a question about a model of which nothing could be built. */
  function unbuilt(
    model: Relative<IModelRecord>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<Finding>> {
    return { success: false, value: null, errors: model.success ? [] : model.errors,
      ...(model.warnings && { warnings: model.warnings }) };
  }
  /** An answer about a model, with what is wrong in that model before what the question met. */
  function beside<Value>(model: Relative<IModelRecord>, answer: Relative<Value>): Relative<Value> {
    if (model.success) return answer;
    const warnings = [...(model.warnings ?? []), ...(answer.warnings ?? [])];
    return { success: false, value: answer.value,
      errors: [...model.errors, ...(answer.success ? [] : answer.errors)], ...(warnings.length ? { warnings } : {}) };
  }
  /** The public answer has no value beside an error yet, so it ends here. */
  function edge<Value>(result: Relative<Value>): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Finding>, null> {
    return result.success ? result : { ...result, value: null };
  }
  function compute(
    context: IAutoMovieCompilerQueryContext, content: IModelContents[ContentDemand["type"]], demand: ContentDemand,
  ): Relative<ReturnType<typeof contentProduct>> {
    // The table of contents pairs each type with what it reads.
    return computed(context, { type: "content", input: { type: demand.type, content, demand } as IContentAsk });
  }
  // A publication holds the kept record and contents themselves, so a product that names
  // them copies nothing. None is ever changed or handed out.
  const published = registry.register<Target, Published, Finding, "content", Published | null>({
    name: "model.publication", keying: "content", opaque: true,
    execute(context, { input }) {
      const result: Relative<IModelRecord> = load(context, input);
      if (result.value === null) return unbuilt(result);
      const taken: Partial<Record<ContentDemand["type"], IModelContents[ContentDemand["type"]]>> = {};
      for (const type of Object.keys(MODEL_CONTENTS) as ContentDemand["type"][]) {
        const content = contents(context, { type: "content", input: { record: result.value, type } });
        if (!content.success) return content;
        taken[type] = content.value;
      }
      const value: Published = { record: result.value, contents: taken as IModelContents };
      return result.success ? { ...result, value } : { ...result, value };
    },
  });
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModel => {
    const people = (): ReturnType<typeof human> => human(request);
    const view: IAutoMovieCompilerModel & {
      [ENVIRONMENT_MODEL]: (source: Source, seed?: number) => Result<IAutoMovieModelPublication>;
    } = {
      compile: (source) => view[ENVIRONMENT_MODEL](source),
      [ENVIRONMENT_MODEL](source: Source, seed?: number): Result<IAutoMovieModelPublication> {
        const result = read(source, (context, target) => published(context, { type: "content", input: target }), seed);
        // An opaque answer comes back uncopied, its findings too.
        if (!result.success) return structuredClone(result);
        const { value, ...rest } = result;
        const { record }: Published = value;
        const publication: IAutoMovieModelPublication = { key: record.key, model: structuredClone(record.model) };
        publications.set(publication, value);
        return { ...structuredClone(rest), value: publication };
      },
      prepare(source, preparation): Result<IAutoMovieModelReader> {
        const result = resolve(source);
        if (!result.success) return result;
        return modelAttempt("model.prepare", () => modelReader(result.value, preparation));
      },
      product,
      checkForm(source, expectation) {
        return read(source, (context, target) => formCheck(context, { type: "content", input: { target, expectation } }));
      },
      prepareSites: (source, sites) => people().prepareSites(source, sites),
      rings: (bones) => people().rings(bones),
      polygonContacts: (profile, partIds) => people().polygonContacts(profile, partIds),
      tangents: (input) => request.run({}, (context) => tangents(context, { type: "content", input })),
      encodeSkin: (input) => people().encodeSkin(input),
      prepareSkinContact,
    };
    return view;

    function product<const T extends Product>(...args: T): Result<IAutoMovieModelProducts[T[1]["type"]]>;
    function product(...args: Product): Result<IAutoMovieModelProducts[keyof IAutoMovieModelProducts]> {
      const [source, demand] = args;
      if (typeof source === "object" && !("key" in source)) {
        if (("target" in source && source.target === "garment") || ("type" in source && source.type === "garment")) {
          if (demand.type !== "cut") throw new RangeError("A garment requires a cut demand");
          return modelCut(request, cut, source, demand);
        }
        const tag = "target" in source ? source.target : source.type;
        if (tag === "human" && demand.type === "solids") return people().product(...args);
        if ((tag === "human" || tag === "skin" || tag === "dressing") &&
          ["scene", "anthropometry", "tailorMeasurements", "bodySections", "measure", "bodyMeasure", "skeleton", "jointTable", "kinematics", "control",
            "profile", "humanSegments", "polygon", "humanoid", "humanoidSite", "polygonBind", "polygonModules", "skin", "skinPreparation", "wearer", "wearerSkin",
            "garmentMeasurements", "section", "layers", "fit", "dressed", "appearance", "rig"]
            .includes(demand.type)) return people().product(...args);
      }
      return read(source, (context, target) => {
        // Project a live selector before crossing the database's copy boundary.
        // A publication already names its record, so copy its plain tables directly and
        // keep only what is computed.
        if (!("record" in target)) return projection(context, { type: "content", input: { target, demand } });
        if (isContentDemand(demand)) return compute(context, target.contents[demand.type], demand);
        return modelAttempt("model.product", () => structuredClone(modelProduct(target.record, demand)));
      });
    }

    function resolve(
      source: Source | IAutoMovieModelPublication, seed?: number, mounts: readonly (readonly string[])[] = [],
    ): Result<IModelRecord> {
      return read(source, load, seed, mounts);
    }

    function read<Value>(
      source: Source | IAutoMovieModelPublication,
      select: (context: IAutoMovieCompilerQueryContext, target: Target) => Relative<Value>,
      seed?: number, mounts: readonly (readonly string[])[] = [],
    ): Result<Value> {
      if (typeof source !== "string" && "key" in source) {
        const published = publications.get(source);
        if (!published || published.record.key !== source.key) return { success: false, value: null, errors: [
          familyFinding("model.publication", "reference", [], source.key,
            "Unknown model publication.", "Use the publication returned by this compiler."),
        ] };
        return request.run({}, (context) => edge(select(context, published)));
      }
      const id: string = typeof source === "string" ? source : source.id;
      const site: IAutoMovieCompilerRequest.ISite = typeof source === "string" ? { selection: { target: "model", id } }
        : "target" in source ? { selection: source } : { local: source };
      const scope = site.selection?.scope ?? [];
      const tag = site.selection?.target ?? site.local?.type;
      if (tag === "human" || tag === "skin" || tag === "dressing") {
        const scene = people().product(source, { type: "scene" });
        if (!scene.success) return scene;
        return request.run(site, (context) => edge(select(context, { supplied: { scene: scene.value } })));
      }
      const lookup: Lookup = {
        tag: tag === "supplied-model" ? tag : "model", id, scope, fallback: typeof source === "string", seed,
      };
      const initial = request.run<{ output: Value } | IModelMount.IPlan, Finding>(site, (context) => {
        if (tag === "model") {
          const member = context.member("model", id, scope);
          const attachment = member?.field("attachment")?.value;
          if (member && attachment) return modelAttempt("model.attachment", () =>
            planMount(context, member, scope, attachment));
        }
        const result = edge(select(context, { lookup }));
        return result.success ? { ...result, value: { output: result.value } } : result;
      });
      if (!initial.success) return initial;
      if ("output" in initial.value) return { ...initial, value: initial.value.output };
      const plan = initial.value;
      const own: readonly string[] = [id, ...ownerPath(scope)];
      if (mounts.some((mount) => mount.length === own.length && mount.every((step, i) => step === own[i]))) return request.run<Value, Finding>(site, () => ({
        success: false, value: null, errors: [familyFinding("model.attachment", "cycle", ["attachment"], id,
          "Cyclic wearer reference.", "Remove the recursive attachment.")],
      }));
      const mounted = resolveMount(plan);
      if (!mounted.success) return mounted;
      return request.run<Value, Finding>(site, (context) =>
        edge(select(context, { lookup: { ...lookup, fallback: false, mount: mounted.value } })));

      function resolveMount(plan: IModelMount.IPlan): Result<IModelMount> {
        const { wearer } = plan;
        const measured: Partial<IAutoMovieBodyMeasure> = {};
        if (wearer.target !== "human") {
          const carrier = resolve(wearer, seed, [...mounts, own]);
          if (!carrier.success) return carrier;
          const { scene, joints, model } = carrier.value;
          const bones = scene.skeleton?.bones ?? scene.entity?.rig.bones ?? joints;
          return request.run(site, () => modelAttempt("model.attachment", () => ({
            frame: mountFrame(plan, bones, model.affordances), measured,
          })));
        }
        const humanSource = { target: "human", id: wearer.id, scope: wearer.scope } as const;
        const errors: IAutoMovieCompilerFinding<Finding | "stale">[] = [];
        for (const name of plan.names) {
          const value = people().product(humanSource, { type: "bodyMeasure", name });
          if (value.success) measured[name] = value.value;
          else errors.push(...value.errors);
        }
        if (errors.length) return { success: false, value: null, errors };
        let surface: IAutoMovieModelProducts.IHumanoidSite | undefined;
        if (plan.target === "site") {
          if (!oriented(plan.id)) return request.run<IModelMount, Finding>(site, () => ({
            success: false, value: null, errors: [familyFinding("model.attachment", "reference",
              ["attachment", "id"], plan.id, "Unknown oriented Human site.", "Select a measured contact frame.")],
          }));
          const contact = people().product(humanSource, { type: "humanoidSite", site: plan.id });
          if (!contact.success) return contact;
          surface = contact.value;
        }
        const rig = people().product(humanSource, { type: "humanoid" });
        if (!rig.success) return rig;
        return request.run(site, () => modelAttempt("model.attachment", () => ({
          frame: mountFrame(plan, rig.value.skeleton.bones, [], surface), measured,
        })));

        function oriented(id: string): id is IAutoMovieCompilerModel.IHumanoidSite["site"] {
          return id === "sternum" || /^(palm|grip|handBack|heel|ball|toe|sole|instep|(thumb|index|middle|ring|little)(Pad|Tip))(Right|Left)$/.test(id);
        }
      }
    }
  };
}
