import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { IModelSlot } from "./IModelSlot";

/**
 * Find who calculates each kind of declaration and writes each archive.
 *
 * A provider registers its queries when it is first asked, so a session that needs none of
 * its kinds pays nothing for it. Within one request it is bound once.
 *
 * @throws {Error} When two providers name the same kind or archive, which no caller could tell apart.
 */
export function indexProviders(
  registry: IAutoMovieCompilerRegistry,
  providers: readonly IAutoMovieCompilerModelProvider[],
  host?: IAutoMovieCompilerModelProvider.IHost,
): IIndex {
  const kinds: Map<string, IModelSlot> = new Map();
  const archives: Map<string, IModelSlot["view"]> = new Map();
  for (const provider of providers) {
    const view: IModelSlot["view"] = bindOnce(registry, provider, host);
    for (const [kind, products] of Object.entries(provider.products))
      if (
      products
    )
      put(kinds, kind, { products, view });
    for (const kind of provider.archives ?? []) put(archives, kind, view);
  }
  return { kinds, archives };
}

/** The provider of each kind of declaration and of each archive. */
interface IIndex {
  readonly kinds: ReadonlyMap<string, IModelSlot>;
  readonly archives: ReadonlyMap<string, IModelSlot["view"]>;
}

function bindOnce(
  registry: IAutoMovieCompilerRegistry,
  provider: IAutoMovieCompilerModelProvider,
  host?: IAutoMovieCompilerModelProvider.IHost,
): IModelSlot["view"] {
  const viewSlot: symbol = Symbol("model.provider.view");
  let bind: IModelSlot["view"] | undefined;
  return (request) => {
    let view: IAutoMovieCompilerModelProvider.IView | undefined = Object.hasOwn(
      request,
      viewSlot,
    )
      ? (Reflect.get(request, viewSlot) as IAutoMovieCompilerModelProvider.IView)
      : undefined;
    if (!view) {
      bind ??= provider.install(registry, host);
      view = bind(request);
      if (Object.isExtensible(request)) {
        Object.defineProperty(request, viewSlot, {
          value: view,
          enumerable: false,
          configurable: false,
          writable: false,
        });
      }
    }
    return view;
  };
}

function put<Value>(all: Map<string, Value>, key: string, value: Value): void {
  if (all.has(key))
    throw new Error(`Two model providers name ${JSON.stringify(key)}.`);
  all.set(key, value);
}
