import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IModelSlot } from "./IModelSlot";

/**
 * Bind the providers used by one model view. A kind and its archive share
 * the same factory. The bindings live only as long as that view, even when
 * the caller supplies a frozen request or opens another view concurrently.
 */
export function bindProviders(
  request: IAutoMovieCompilerRequest,
): (factory: IModelSlot["view"]) => IAutoMovieCompilerModelProvider.IView {
  const views = new Map<IModelSlot["view"], IAutoMovieCompilerModelProvider.IView>();
  return (factory) => {
    let view = views.get(factory);
    if (!view) {
      view = factory(request);
      views.set(factory, view);
    }
    return view;
  };
}
