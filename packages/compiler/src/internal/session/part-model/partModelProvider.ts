import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import { PART_WEARER_PRODUCTS } from "./PART_WEARER_PRODUCTS";
import { partKey } from "./partKey";
import { partWearerQueries } from "./partWearerQueries";

type ProductProjectors = {
  readonly [Name in keyof IAutoMovieModelProducts]?: Name extends "scene"
    ? "appearance"
    : Name extends "freedoms" | "sites" | "fills" | "restExtent"
      ? Name
      : (compiled: IAutoMovieGeometryPartCompiled) => IAutoMovieModelProducts[Name] | null;
};

const PRODUCT_PROJECTORS: ProductProjectors = {
  joints: (compiled) => compiled.joints,
  freedoms: "freedoms",
  fixedParts: (compiled) => compiled.fixedParts,
  solids: (compiled) => compiled.solids,
  forms: (compiled) => compiled.forms ?? [],
  affordances: (compiled) => compiled.model.affordances,
  sites: "sites",
  contacts: (compiled) => compiled.contacts,
  rollingBands: (compiled) => compiled.bands,
  entity: () => null,
  masses: (compiled) => compiled.masses,
  moments: (compiled) => compiled.moments,
  unweighed: (compiled) => compiled.unknownMass ?? compiled.unweighed,
  fills: "fills",
  features: (compiled) => compiled.features,
  lines: (compiled) => compiled.model.spans,
  webs: (compiled) => (compiled.webs ? Object.values(compiled.webs) : []),
  yields: (compiled) => compiled.model.yields,
  drag: (compiled) => compiled.model.drag,
  outcome: (compiled) => compiled.model.contact,
  fractures: (compiled) => compiled.model.fractures,
  restitution: (compiled) => compiled.model.restitution,
  substances: (compiled) => compiled.substances,
  statedRig: (compiled) => compiled.statedRig,
  body: (compiled) => compiled.scene.body,
  scene: "appearance",
  restExtent: "restExtent",
  dimensions: (compiled) => compiled.model.dimensions,
  provenance: (compiled) => compiled.model.provenance,
  properties: (compiled) => compiled.model.properties,
};

const PART_MODEL_PRODUCTS: readonly (keyof IAutoMovieModelProducts)[] = [
  ...Object.keys(PRODUCT_PROJECTORS) as (keyof IAutoMovieModelProducts)[],
  "relations", "fits", "frictions", "beams", "acoustic",
  ...PART_WEARER_PRODUCTS,
];

/**
 * Model provider bridging `"part-model"` declarations into the unified `compiler.model`,
 * `compiler.environment` and `compiler.staging` product pipeline using one lazy session
 * compilation query.
 */
export function partModelProvider(
  openQueries: (registry: IAutoMovieCompilerRegistry) => IPartModelQueries,
): IAutoMovieCompilerModelProvider {
  return {
    products: {
      "part-model": PART_MODEL_PRODUCTS,
    },
    install(registry: IAutoMovieCompilerRegistry) {
      let queries: IPartModelQueries | undefined;
      const open = (): IPartModelQueries => (queries ??= openQueries(registry));
      let wearer: ReturnType<typeof partWearerQueries> | undefined;
      return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModelProvider.IView => ({
        compile(source) {
          const selected = select(source);
          if (!selected.success) return selected;
          const { site, key } = selected.value;
          return request.run(site, (context) => open().publish(context, key, request.model));
        },
        prepare(source, model) {
          const selected = select(source);
          if (!selected.success) return selected;
          const { site, key } = selected.value;
          return request.run(site, (context) =>
            open().prepare(context, key, { ports: [], controls: [], ...model.parts, model }, request.model));
        },
        product: ((
          source: IAutoMovieCompilerModel.ISource,
          demand: IAutoMovieCompilerModel.IProduct[1],
        ) => {
          const selected = select(source);
          if (!selected.success) return selected;
          const { key, site } = selected.value;
          const type = demand.type;
          if (demand.type === "wearer" || demand.type === "section" || demand.type === "wearerSkin") {
            wearer ??= partWearerQueries(registry, open);
            const read = wearer;
            return request.run(site, (context) => read(context, key, demand));
          }
          if (type === "relations" || type === "fits" || type === "acoustic" || type === "frictions" || type === "beams")
            return request.run(site, (context) => open().law(context, key, type));
          const project = PRODUCT_PROJECTORS[type];
          if (typeof project === "string")
            return request.run<unknown, IAutoMovieModelReader.Finding, unknown>(
              site, (context) => open()[project](context, key),
            );
          return request.run<unknown, IAutoMovieModelReader.Finding, unknown>(
            site,
            (
              context: IAutoMovieCompilerQueryContext,
            ): IAutoMovieResult<
              unknown,
              IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
              unknown
            > => {
              const mass =
                demand.type === "dimensions" || demand.type === "provenance" || demand.type === "body"
                  ? "body"
                  : demand.type === "properties" || demand.type === "masses" ||
                      demand.type === "moments"
                    ? "model"
                    : "omit";
              let compiled = open().compile(context, key, mass);
              // Only existing forms need their rest masses filled in.
              if (demand.type === "forms" && compiled.value?.forms?.length)
                compiled = open().compile(context, key, "model");
              if (compiled.value === null) return compiled;
              const projected: unknown =
                project === undefined ? null : project(compiled.value);
              if (compiled.success) {
                return compiled.warnings
                  ? { success: true, value: projected, warnings: compiled.warnings }
                  : { success: true, value: projected };
              }
              return {
                success: false,
                value: projected,
                errors: compiled.errors,
                ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
              };
            },
          );
        }) as IAutoMovieCompilerModel["product"],
      });
    },
  };
}

interface IPartSelection {
  readonly site: IAutoMovieCompilerRequest.ISite;
  readonly key: IPartModelKey;
}

function select(
  source: Parameters<IAutoMovieCompilerModel["prepare"]>[0],
): IAutoMovieResult<IPartSelection, IAutoMovieCompilerFinding<"unsupported">, null> {
  if (typeof source === "string")
    return select({ target: "part-model", id: source });
  if (!("key" in source)) {
    if ("target" in source && source.target === "part-model") {
      const { id, scope } = source;
      return {
        success: true,
        value: { site: { selection: source }, key: partKey(id, scope) },
      };
    }
    if ("type" in source && source.type === "part-model")
      return { success: true, value: { site: { local: source }, key: { id: source.id } } };
  }
  return {
    success: false, value: null,
    errors: [{
      domain: "compiler", producer: "partModel.product", kind: "unsupported",
      path: "", segments: [], sources: [], iterations: [], severity: "error", value: null,
      expected: "A part-model reference or declaration",
      reason: "Unsupported source passed to part-model provider.",
      fix: "Supply a part-model id, reference, or declaration.",
    }],
  };
}
