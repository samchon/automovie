import type {
  IAutoMovieBodyMeasure, IAutoMovieCompilerFinding, IAutoMovieCompilerModel, IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieFormCheck, IAutoMovieFormExpectation, IAutoMovieModel, IAutoMovieModelDraw,
  IAutoMovieModelProducts, IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import { unanswered } from "../family/unanswered";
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
  type Told = IAutoMovieCompilerFinding<Finding | "stale">;
  type Result<Value> = IAutoMovieResult<Value, Told, Value | null>;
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
      if (result.value === null) return unanswered(result);
      if (isContentDemand(demand)) {
        const content = contents(context, { type: "content", input: { record: result.value, type: demand.type } });
        return content.success ? beside(result, compute(context, content.value, demand)) : content;
      }
      return beside(result, modelAttempt("model.product", (issues) =>
        context.service("model." + demand.type, (record: IModelRecord) => modelProduct(record, demand, issues), result.value!)));
    },
  });
  const formCheck = registry.register<{
    target: Target; expectation: IAutoMovieFormExpectation;
  }, IAutoMovieFormCheck, Finding, "content", IAutoMovieFormCheck | null>({
    name: "model.formCheck", keying: "content",
    execute(context, { input: { target, expectation } }) {
      const result: Relative<IModelRecord> = load(context, target);
      if (result.value === null) return unanswered(result);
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
      if (result.value === null) return unanswered(result);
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
        if (result.value === null) return structuredClone(unanswered(result));
        const { record }: Published = result.value;
        const publication: IAutoMovieModelPublication = { key: record.key, model: structuredClone(record.model) };
        publications.set(publication, result.value);
        const warnings = result.warnings && { warnings: structuredClone(result.warnings) };
        return result.success ? { success: true, value: publication, ...warnings }
          : { success: false, value: publication, errors: structuredClone(result.errors), ...warnings };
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
        return modelAttempt("model.product", (issues) => structuredClone(modelProduct(target.record, demand, issues)));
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
        return request.run<Value, Finding, Value | null>({}, (context) => select(context, published));
      }
      const id: string = typeof source === "string" ? source : source.id;
      const site: IAutoMovieCompilerRequest.ISite = typeof source === "string" ? { selection: { target: "model", id } }
        : "target" in source ? { selection: source } : { local: source };
      const scope = site.selection?.scope ?? [];
      const tag = site.selection?.target ?? site.local?.type;
      if (tag === "human" || tag === "skin" || tag === "dressing") {
        const scene = people().product(source, { type: "scene" });
        if (scene.value === null) return unanswered(scene);
        const supplied: Asset = { scene: scene.value };
        return beside<Value, Told>(scene, request.run<Value, Finding, Value | null>(site, (context) => select(context, { supplied })));
      }
      const lookup: Lookup = {
        tag: tag === "supplied-model" ? tag : "model", id, scope, fallback: typeof source === "string", seed,
      };
      type Initial = { output: Value } | IModelMount.IPlan;
      const initial = request.run<Initial, Finding, Initial | null>(site, (context) => {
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
        return initial.success ? { ...initial, value: output } : { ...initial, value: output };
      }
      const plan = initial.value;
      const own: readonly string[] = [id, ...ownerPath(scope)];
      const cyclic: boolean = mounts.some((mount) => mount.length === own.length && mount.every((step, i) => step === own[i]));
      const mounted: Result<IModelMount> = cyclic ? request.run<IModelMount, Finding>(site, () => ({
        success: false, value: null, errors: [familyFinding("model.attachment", "cycle", ["attachment"], id,
          "Cyclic wearer reference.", "Remove the recursive attachment.")],
      })) : resolveMount(plan);
      const mount: IModelMount = mounted.value ?? { measured: {} };
      return beside<Value, Told>(mounted, request.run<Value, Finding, Value | null>(site, (context) =>
        select(context, { lookup: { ...lookup, fallback: false, mount } })));

      function resolveMount(plan: IModelMount.IPlan): Result<IModelMount> {
        const { wearer } = plan;
        const measured: Partial<IAutoMovieBodyMeasure> = {};
        if (wearer.target !== "human") {
          const carrier = resolve(wearer, seed, [...mounts, own]);
          if (carrier.value === null) return unanswered(carrier);
          const { scene, joints, model } = carrier.value;
          const bones = scene.skeleton?.bones ?? scene.entity?.rig.bones ?? joints;
          return beside<IModelMount, Told>(carrier, request.run(site, () => modelAttempt("model.attachment", () => ({
            frame: mountFrame(plan, bones, model.affordances), measured,
          }))));
        }
        const humanSource = { target: "human", id: wearer.id, scope: wearer.scope } as const;
        const errors: Told[] = [];
        // Every product of one person repeats what is wrong with that person.
        const heard: Set<string> = new Set();
        const take = <Part>(answer: Result<Part>): Part | null => {
          if (!answer.success) for (const error of answer.errors) {
            const key: string = JSON.stringify([error.producer, error.segments, error.reason]);
            if (!heard.has(key)) errors.push(error);
            heard.add(key);
          }
          return answer.value;
        };
        for (const name of plan.names) {
          const value: number | null = take(people().product(humanSource, { type: "bodyMeasure", name }));
          if (value !== null) measured[name] = value;
        }
        let surface: IAutoMovieModelProducts.IHumanoidSite | null = null;
        if (plan.target === "site") {
          const { id } = plan;
          surface = oriented(id) ? take(people().product(humanSource, { type: "humanoidSite", site: id }))
            : take(request.run<IAutoMovieModelProducts.IHumanoidSite, Finding>(site, () => ({
              success: false, value: null, errors: [familyFinding("model.attachment", "reference",
                ["attachment", "id"], id, "Unknown oriented Human site.", "Select a measured contact frame.")],
            })));
        }
        const rig = plan.target === "site" && !surface ? null : take(people().product(humanSource, { type: "humanoid" }));
        const frame = rig && take(request.run(site, () => modelAttempt("model.attachment", () =>
          mountFrame(plan, rig.skeleton.bones, [], surface ?? undefined))));
        const value: IModelMount = { measured, ...(frame && { frame }) };
        return errors.length ? { success: false, value, errors } : { success: true, value };

        function oriented(id: string): id is IAutoMovieCompilerModel.IHumanoidSite["site"] {
          return id === "sternum" || /^(palm|grip|handBack|heel|ball|toe|sole|instep|(thumb|index|middle|ring|little)(Pad|Tip))(Right|Left)$/.test(id);
        }
      }
    }
  };
}
