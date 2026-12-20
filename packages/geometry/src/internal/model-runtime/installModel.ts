import type {
  IAutoMovieCompilerFinding, IAutoMovieCompilerModel, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieModel, IAutoMovieModelDraw,
  IAutoMovieModelProducts, IAutoMovieModelPublication, IAutoMovieModelReader, IAutoMovieResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import { installCut } from "../garment-cut/installCut";
import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { modelTangents } from "../model-tangents/modelTangents";
import { ENVIRONMENT_MODEL } from "./ENVIRONMENT_MODEL";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { admitModelAsset } from "./admitModelAsset";
import { assembleModel } from "./assembleModel";
import { bindModel } from "./bindModel";
import { detachModelData } from "./detachModelData";
import { modelAttempt } from "./modelAttempt";
import { modelCut } from "./modelCut";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";
import { placeModel } from "./placeModel";
import { modelState } from "./modelState";
import { suppliedModel } from "./suppliedModel";

export function installModel(
  registry: IAutoMovieCompilerRegistry,
  human: (request: IAutoMovieCompilerRequest) =>
    Pick<IAutoMovieCompilerModel, "product" | "encodeSkin" | "rings" | "polygonContacts">,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel {
  type Finding = IAutoMovieModelReader.Finding;
  type Source = IAutoMovieCompilerModel.ISource;
  type Product = IAutoMovieCompilerModel.IProduct;
  type Result<Value> = IAutoMovieResult<Value, IAutoMovieCompilerFinding<Finding | "stale">, null>;
  type Relative<Value> = IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Finding>, null>;
  type Asset = { scene: IAutoMovieModel; runningGear?: IModelRecord["runningGear"]; asset?: boolean };
  const publications: WeakMap<IAutoMovieModelPublication, IModelRecord> = new WeakMap();
  const cut = installCut(registry);
  const projection = registry.register<{
    record: IModelRecord; demand: Product[1];
  }, ReturnType<typeof modelProduct>, Finding, "content">({
    name: "model.product", keying: "content",
    execute: (context, { input }) => modelAttempt("model.product", () =>
      context.service("model." + input.demand.type,
        ({ record, demand }: typeof input) => modelProduct(record, demand), input)),
  });
  const draw = registry.register<IAutoMovieModelDraw, IModelDraw, Finding, "content">({
    name: "model.draw", keying: "content",
    execute: (context, key) => context.service("model.draw", drawModel, key.input),
  });
  const form = registry.register<Parameters<typeof modelForms>[0], readonly IModelForm[], Finding, "content">({
    name: "model.form", keying: "content",
    execute: (context, key) => context.service("model.form", modelForms, key.input),
  });
  const tangents = registry.register<IAutoMovieCompilerModel.ITangents, Float32Array, Finding, "content">({
    name: "model.tangents", keying: "content",
    execute: (context, key) => context.service("model.tangents", modelTangents, key.input),
  });
  const supplied = registry.register<Asset, IModelRecord, Finding, "content">({
    name: "model.supplied", keying: "content",
    execute: (context, { input }) => modelAttempt("model.supplied", (issues) => {
      if (input.asset) admitModelAsset(input.scene, issues);
      return suppliedModel(input.scene, input.runningGear, (value: unknown): string => context.digest(value));
    }),
  });
  const assembly = registry.register<IModelInput, IModelRecord, Finding, "content">({
    name: "model.assembly", keying: "content",
    execute(context, { input }): Relative<IModelRecord> {
      return modelAttempt("model.assembly", (issues): IModelRecord => {
        const record: IModelRecord = assembleModel(input, (shape, physical, index) =>
          issues.take(form(context, { type: "content", input: { shape, physical } }),
            ["parts", index, "shape"]), (value: unknown): string => context.digest(value), issues);
        modelState(record)({});
        return record;
      });
    },
  });
  return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModel => {
    const people = (): ReturnType<typeof human> => human(request);
    const view: IAutoMovieCompilerModel & {
      [ENVIRONMENT_MODEL]: (source: Source, seed?: number) => Result<IAutoMovieModelPublication>;
    } = {
      compile: (source) => view[ENVIRONMENT_MODEL](source),
      [ENVIRONMENT_MODEL](source: Source, seed?: number): Result<IAutoMovieModelPublication> {
        const result = resolve(source, seed);
        if (!result.success) return result;
        const publication: IAutoMovieModelPublication = {
          key: result.value.key, model: structuredClone(result.value.model),
        };
        publications.set(publication, result.value);
        return { ...result, value: publication };
      },
      prepare(source, preparation): Result<IAutoMovieModelReader> {
        const result = resolve(source);
        if (!result.success) return result;
        return modelAttempt("model.prepare", () => modelReader(result.value, preparation));
      },
      product,
      rings: (bones) => people().rings(bones),
      polygonContacts: (profile, partIds) => people().polygonContacts(profile, partIds),
      tangents: (input) => request.run({}, (context) => tangents(context, { type: "content", input })),
      encodeSkin: (input) => people().encodeSkin(input),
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
        if ((tag === "human" || tag === "skin" || tag === "dressing") &&
          ["scene", "anthropometry", "measure", "skeleton", "jointTable", "kinematics", "control",
            "profile", "polygon", "humanoid", "humanoidSite", "polygonBind", "polygonModules", "skin", "skinPreparation", "wearer", "garmentMeasurements",
            "section", "layers", "fit", "dressed"]
            .includes(demand.type)) return people().product(...args);
      }
      const result = resolve(source);
      if (!result.success) return result;
      if (demand.type === "restExtent" || demand.type === "moment" || demand.type === "jointMoment" ||
        demand.type === "jointResistance" || demand.type === "drivenParts" || demand.type === "runningGear")
        return request.run({}, (context) => projection(context, { type: "content", input: { record: result.value, demand } }));
      return modelAttempt("model.product", () => structuredClone(modelProduct(result.value, demand)));
    }

    function resolve(source: Source | IAutoMovieModelPublication, seed?: number): Result<IModelRecord> {
      if (typeof source !== "string" && "key" in source) {
        const record = publications.get(source);
        if (!record || record.key !== source.key) return { success: false, value: null, errors: [
          familyFinding("model.publication", "reference", [], source.key,
            "Unknown model publication.", "Use the publication returned by this compiler."),
        ] };
        return { success: true, value: record };
      }
      const id: string = typeof source === "string" ? source : source.id;
      const site: IAutoMovieCompilerRequest.ISite = typeof source === "string" ? { selection: { target: "model", id } }
        : "target" in source ? { selection: source } : { local: source };
      const scope = site.selection?.scope ?? [];
      const tag = site.selection?.target ?? site.local?.type;
      if (tag === "human" || tag === "skin" || tag === "dressing") {
        const scene = people().product(source, { type: "scene" });
        if (!scene.success) return scene;
        return request.run(site, (context) => supplied(context, { type: "content", input: { scene: scene.value } }));
      }
      return request.run<IModelRecord, Finding>(site, (context: IAutoMovieCompilerQueryContext): Relative<IModelRecord> => {
        const member = tag === "model" && context.member("model", id, scope);
        if (member) {
          const raw = member.field("draw")!.value;
          const selected = draw(context, { type: "content",
            input: raw.seed === undefined && seed !== undefined ? { ...raw, seed } : raw });
          return modelAttempt("model.bind", (issues): IModelRecord => {
            let own: IModelDraw | null = null;
            try {
              own = issues.take(selected, ["draw"]);
            } catch (error) {
              issues.collect(error, "model.draw", ["draw"]);
            }
            const bound: IModelInput = bindModel(context, member, scope, own,
              (input, path, dependency) => issues.take(draw(context, { type: "content", input }), path, dependency),
              issues);
            issues.errors.push(...finiteInputs("model.bind", {
              materials: bound.materials, images: bound.images, correction: bound.correction,
            }));
            if (issues.errors.length)
              placeModel(bound, (shape, physical, index) =>
                issues.take(form(context, { type: "content", input: { shape, physical } }),
                  ["parts", index, "shape"]), issues);
            return issues.take(assembly(context, { type: "content", input: bound }));
          });
        }
        const asset = (tag === "supplied-model" || typeof source === "string") &&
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
        return supplied(context, { type: "content", input: { scene, runningGear, asset: input.type === "asset" } });
      });
    }
  };
}
