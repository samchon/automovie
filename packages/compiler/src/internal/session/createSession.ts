import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerFamilies,
  IAutoMovieCompilerPin,
} from "../../session";
import { finding } from "../diagnostics/finding";
import { createJobQueue } from "../job/createJobQueue";
import type { IBinding } from "../records/IBinding";
import type { IDatabase } from "../records/IDatabase";
import type { ISourcePin } from "../records/ISourcePin";
import { SHARED_STORE } from "../records/SHARED_STORE";
import { createDatabase } from "../records/createDatabase";
import { keepResult } from "../records/keepResult";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import type { ISession } from "./ISession";
import type { IView } from "./IView";
import { modelProviders } from "./modelProviders";
import { offerFamilies } from "./offerFamilies";
import type { IPartModelQueries } from "./part-model/IPartModelQueries";
import { registerPartModelQueries } from "./part-model/registerPartModelQueries";
import { sessionKinds } from "./sessionKinds";

export function createSession(
  props: AutoMovieCompiler.IProps,
  services: IServices,
): ISession {
  const { identity, generators = [] } = props;
  const environmentKinds =
    props.environmentKinds !== undefined && props.environmentKinds.size > 0
      ? new Map(props.environmentKinds)
      : undefined;
  const database: IDatabase = createDatabase(
    environmentKinds !== undefined ? { ...props, environmentKinds } : props,
    sessionKinds(generators),
  );
  const registry: IAutoMovieCompilerRegistry = database.scopeRegistry("");
  const identify = (
    items?: readonly unknown[],
    factories?: object,
    kinds?: ReadonlyMap<string, unknown>,
  ): string =>
    database.store.shared !== undefined
      ? database.store.shared[SHARED_STORE].identify(items, factories, kinds)
      : "";
  let partModelQueries: IPartModelQueries | undefined;
  let productTargets: Map<string, Set<string>> | undefined;
  const openPartModelQueries = (
    targetRegistry: IAutoMovieCompilerRegistry,
  ): IPartModelQueries =>
    (partModelQueries ??= registerPartModelQueries(targetRegistry));
  const hasModelProduct = (target: string, product: string): boolean => {
    if (productTargets === undefined) {
      productTargets = new Map();
      for (const provider of [
        ...modelProviders(props.modelFactories, openPartModelQueries),
        ...generators,
      ]) {
        for (const [kind, products] of Object.entries(provider.products)) {
          if (!Array.isArray(products)) continue;
          let known: Set<string> | undefined = productTargets.get(kind);
          if (known === undefined) {
            known = new Set();
            productTargets.set(kind, known);
          }
          for (const one of products as readonly string[]) known.add(one);
        }
      }
    }
    return productTargets.get(target)?.has(product) === true;
  };
  const activePartSceneRidingSupports = new Map<
    string,
    readonly IAutoMovieStagingRidingSupport[]
  >();
  const withPartSceneRidingSupports = <T>(
    stagingId: string,
    supports: readonly IAutoMovieStagingRidingSupport[],
    fn: () => T,
  ): T => {
    const previous = activePartSceneRidingSupports.get(stagingId);
    activePartSceneRidingSupports.set(stagingId, supports);
    try {
      return fn();
    } finally {
      if (previous === undefined) activePartSceneRidingSupports.delete(stagingId);
      else activePartSceneRidingSupports.set(stagingId, previous);
    }
  };
  const readPartSceneRidingSupports = (
    stagingId: string,
  ): readonly IAutoMovieStagingRidingSupport[] | undefined =>
    activePartSceneRidingSupports.get(stagingId);
  const host: IServiceHost = {
    waters: {},
    database,
    identity,
    generators,
    modelFactories: props.modelFactories,
    ...(environmentKinds !== undefined && { environmentKinds }),
    scopeRegistry: database.scopeRegistry,
    identify,
    openPartModelQueries,
    hasModelProduct,
    withPartSceneRidingSupports,
    readPartSceneRidingSupports,
  };
  const names = Object.keys(services) as (keyof IAutoMovieCompilerFamilies)[];
  const installed: Map<
    keyof IAutoMovieCompilerFamilies,
    (request: IAutoMovieCompilerRequest) => object
  > = new Map();
  function serve(
    name: keyof IAutoMovieCompilerFamilies,
    request: IAutoMovieCompilerRequest,
  ): object {
    let service = installed.get(name);
    if (service === undefined) {
      service = services[name](registry, host);
      installed.set(name, service);
    }
    return service(request);
  }
  function bind(run: IBinding): IView {
    const view: IView = offerFamilies(
      {
        with: (local: IAutoMovieDeclaration): IAutoMovieCompilerRequest =>
          bind(run.extend(local)),
        observe: run.observe,
        trace: run.trace,
        run,
      },
      names,
      (name) => serve(name, view),
    );
    run.setOwner(view);
    database.store.handles.add(view);
    return view;
  }
  function pin(entry: string): IAutoMovieCompilerPin {
    const source: ISourcePin = database.pin(entry);
    const view: IView = bind(wrapBinding(database.bind(source, [])));
    return offerFamilies(
      { release: source.release },
      names,
      (name) => view[name],
    );
  }
  function wrapBinding(
    run: IBinding,
    isClosed?: () => boolean,
    initialOwner?: IAutoMovieCompilerRequest,
  ): IBinding {
    let currentOwner: IAutoMovieCompilerRequest | undefined = initialOwner;
    const wrapped = ((site, operation) => {
      if (isClosed?.()) {
        for (let i: number = 0; i < database.store.traces.length; ++i)
          database.store.traces[i]!.complete = false;
        return {
          success: false,
          value: null,
          errors: [
            finding(
              "stale",
              site.segments ?? [],
              site.sources ?? [],
              "",
              "An open compiler entry view",
              "This entry view was closed.",
              "Open a fresh entry view from a live compiler session.",
            ),
          ],
        };
      }
      return run(site, operation);
    }) as IBinding;
    return Object.assign(wrapped, {
      entry: run.entry,
      pinned: run.pinned,
      isClosed: isClosed ?? run.isClosed,
      extend: (local: IAutoMovieDeclaration): IBinding =>
        wrapBinding(run.extend(local), isClosed),
      withPlan: (plan: Parameters<IBinding["withPlan"]>[0]): IBinding => {
        const planned: IBinding = run.withPlan(plan);
        if (currentOwner !== undefined) planned.setOwner(currentOwner);
        return wrapBinding(planned, isClosed, currentOwner);
      },
      setOwner: (owner: IAutoMovieCompilerRequest): void => {
        currentOwner = owner;
        run.setOwner(owner);
      },
      observe: run.observe,
      trace: <Value>(
        operation: (request: IAutoMovieCompilerRequest) => Value,
      ) => {
        if (isClosed?.()) {
          for (let i: number = 0; i < database.store.traces.length; ++i)
            database.store.traces[i]!.complete = false;
          return {
            value: operation(currentOwner!),
            dependency: { complete: false, digest: null },
          };
        }
        return run.trace(operation);
      },
    });
  }
  return {
    database,
    open: (entry: string, isClosed?: () => boolean): IView =>
      bind(wrapBinding(database.bind(entry, []), isClosed)),
    pin,
    runJob: createJobQueue(database, props.jobs),
    keep: (entry, request, storage, view) =>
      keepResult({
        store: database.store,
        identity: props.identity,
        entry,
        segments: [],
        look: () => view.closed ? null : database.snapshot(entry) ?? null,
        request,
        storage,
      }),
  };
}
