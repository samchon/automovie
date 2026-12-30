import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";

type ProductProjectors = {
  readonly [Name in keyof IAutoMovieModelProducts]?: (
    compiled: IAutoMovieGeometryPartCompiled,
  ) => IAutoMovieModelProducts[Name] | null;
};

const PRODUCT_PROJECTORS: ProductProjectors = {
  joints: (compiled) => compiled.joints,
  freedoms: AutoMovieGeometryModel.partFreedoms,
  fixedParts: (compiled) => compiled.fixedParts,
  solids: (compiled) => compiled.solids,
  forms: (compiled) => compiled.forms ?? [],
  affordances: (compiled) => compiled.model.affordances,
  sites: ({ sites, model }) =>
    model.affordances.map((affordance) => {
      const { link, frame } = sites[affordance.id]!;
      return { id: affordance.id, link, affordance: { ...affordance, frame } };
    }),
  contacts: (compiled) => compiled.contacts,
  rollingBands: (compiled) => compiled.bands,
  entity: () => null,
  masses: (compiled) => compiled.masses,
  moments: (compiled) => compiled.moments,
  unweighed: (compiled) => compiled.unknownMass ?? compiled.unweighed,
  fills: () => [],
  features: (compiled) => compiled.features,
  lines: (compiled) => compiled.model.spans,
  webs: (compiled) => (compiled.webs ? Object.values(compiled.webs) : []),
  beams: (compiled) => compiled.model.stems,
  yields: (compiled) => compiled.model.yields,
  drag: (compiled) => compiled.model.drag,
  outcome: (compiled) => compiled.model.contact,
  fractures: (compiled) => compiled.model.fractures,
  restitution: (compiled) => compiled.model.restitution,
  substances: (compiled) => compiled.substances,
  frictions: (compiled) => compiled.model.frictions,
  statedRig: (compiled) => compiled.statedRig,
  scene: (compiled) => compiled.scene,
  restExtent: (compiled) =>
    compiled.scene.parts.length > 0
      ? AutoMovieGeometryModel.restExtent(compiled.scene.parts)
      : null,
  dimensions: (compiled) => compiled.model.dimensions,
  properties: (compiled) => compiled.model.properties,
};

const PART_MODEL_PRODUCTS: readonly (keyof IAutoMovieModelProducts)[] =
  Object.keys(PRODUCT_PROJECTORS) as readonly (keyof IAutoMovieModelProducts)[];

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
      return (request: IAutoMovieCompilerRequest): IAutoMovieCompilerModelProvider.IView => ({
        product: ((
          source: IAutoMovieCompilerModel.ISource,
          demand: IAutoMovieCompilerModel.IProduct[1],
        ) => {
          const selection = resolveSelection(source);
          if (selection === null) {
            return {
              success: false,
              value: null,
              errors: [
                {
                  domain: "compiler",
                  producer: "partModel.product",
                  kind: "unsupported",
                  path: "",
                  segments: [],
                  sources: [],
                  iterations: [],
                  severity: "error",
                  value: null,
                  expected: "A part-model reference or declaration",
                  reason: "Unsupported source passed to part-model provider.",
                  fix: "Supply a part-model id, reference, or declaration.",
                },
              ],
            };
          }
          const site: IAutoMovieCompilerRequest.ISite = selection.local
            ? { local: selection.local }
            : {
                selection: {
                  target: "part-model",
                  id: selection.id,
                  ...(selection.scope === undefined
                    ? {}
                    : { scope: selection.scope }),
                },
              };
          const key = {
            id: selection.id,
            ...(selection.scope === undefined ? {} : { scope: selection.scope }),
          };
          if (demand.type === "scene") {
            return request.run(site, (context: IAutoMovieCompilerQueryContext) =>
              open().appearance(context, key),
            );
          }
          if (demand.type === "fills") {
            return request.run(site, (context: IAutoMovieCompilerQueryContext) =>
              open().fills(context, key),
            );
          }
          if (demand.type === "restExtent") {
            return request.run(site, (context: IAutoMovieCompilerQueryContext) =>
              open().restExtent(context, key),
            );
          }
          if (demand.type === "sites") {
            return request.run(site, (context: IAutoMovieCompilerQueryContext) =>
              open().sites(context, key),
            );
          }
          if (demand.type === "freedoms") {
            return request.run(site, (context: IAutoMovieCompilerQueryContext) =>
              open().freedoms(context, key),
            );
          }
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
                demand.type === "dimensions"
                  ? "body"
                  : demand.type === "properties" || demand.type === "masses" ||
                      demand.type === "moments" || demand.type === "forms"
                    ? "model"
                    : "omit";
              const compiled = open().compile(context, key, mass);
              if (compiled.value === null) return compiled;
              const project = PRODUCT_PROJECTORS[demand.type];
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

function resolveSelection(source: unknown): {
  readonly id: string;
  readonly scope?: readonly IAutoMovieCompilerOwner[];
  readonly local?: IAutoMoviePartModel;
} | null {
  if (typeof source === "string") return { id: source };
  if (source !== null && typeof source === "object") {
    const record: Readonly<Record<string, unknown>> = source as Readonly<
      Record<string, unknown>
    >;
    if (record.type === "part-model" && typeof record.id === "string")
      return { id: record.id, local: source as IAutoMoviePartModel };
    if (typeof record.id === "string") {
      const scope: readonly IAutoMovieCompilerOwner[] | undefined = Array.isArray(
        record.scope,
      )
        ? (record.scope as readonly IAutoMovieCompilerOwner[])
        : undefined;
      return {
        id: record.id,
        ...(scope === undefined ? {} : { scope }),
      };
    }
  }
  return null;
}
