import type {
  IAutoMovieCompilerModelProvider,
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
import { generatorInstallation } from "../records/generatorInstallation";
import { keepResult } from "../records/keepResult";
import { markHandle } from "../records/markHandle";
import { requestTrial } from "../records/requestTrial";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import type { ISession } from "./ISession";
import type { IView } from "./IView";
import type { modelProviders } from "./modelProviders";
import { offerFamilies } from "./offerFamilies";
import type { IPartModelQueries } from "./part-model/IPartModelQueries";
import { registerPartModelQueries } from "./part-model/registerPartModelQueries";
import { sessionKinds } from "./sessionKinds";
import { snapshotGenerator } from "./snapshotGenerator";

export function composeSession(
  props: AutoMovieCompiler.IProps,
  services: IServices,
  provide: typeof modelProviders,
): ISession {
  const { identity, modelFactories, generators: sources, environmentKinds: environments,
    capacity, shared, observe, keep, brands, jobs } = props;
  const generators = sources?.map(snapshotGenerator) ?? [];
  let registered: ReturnType<typeof sessionKinds> | undefined;
  const openKinds = (): ReturnType<typeof sessionKinds> =>
    (registered ??= sessionKinds(generators));
  const environmentKinds = environments?.size ? new Map(environments) : undefined;
  const database: IDatabase = createDatabase({
    generators,
    ...(identity && { identity }),
    ...(environmentKinds && { environmentKinds }),
    ...(modelFactories && { modelFactories }),
    ...(capacity !== undefined && { capacity }),
    ...(shared && { shared }),
    ...(observe && { observe }),
    ...(keep && { keep }),
    ...(props.trial && { trial: props.trial }),
    ...(brands && { brands }),
  }, openKinds);
  const registry: IAutoMovieCompilerRegistry = database.scopeRegistry("");
  const identify = (
    items?: readonly unknown[],
    factories?: object,
    kinds?: ReadonlyMap<string, unknown>,
  ): string =>
    database.store.shared !== undefined
      ? database.store.shared[SHARED_STORE].identify(items, factories, kinds)
      : generatorInstallation(items) ?? "";
  let partModelQueries: IPartModelQueries | undefined;
  let productTargets: Map<string, Set<string>> | undefined;
  const openPartModelQueries = (
    targetRegistry: IAutoMovieCompilerRegistry,
  ): IPartModelQueries =>
    (partModelQueries ??= registerPartModelQueries({
      register: targetRegistry.register,
      seen: database.seen,
    }));
  let models: readonly IAutoMovieCompilerModelProvider[] | undefined;
  function providers(): readonly IAutoMovieCompilerModelProvider[] {
    if (models) return models;
    const factoryScope: string = identify(undefined, modelFactories);
    const defaults = provide(
      openPartModelQueries,
      modelFactories,
      factoryScope === "" ? undefined : () => database.scopeRegistry(factoryScope),
    );
    const added = generators.map((generator): IAutoMovieCompilerModelProvider => {
      const scope = identify([generator]);
      return {
        products: generator.products,
        ...(generator.archives && { archives: generator.archives }),
        install: (_, host) => generator.install(database.scopeRegistry(scope, true), host),
      };
    });
    models = [...defaults, ...added];
    return models;
  }
  const hasModelProduct = (target: string, product: string): boolean => {
    if (productTargets === undefined) {
      productTargets = new Map();
      for (const provider of providers()) {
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
    get kinds() { return openKinds(); },
    providers,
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
  const installing = new Set<keyof IAutoMovieCompilerFamilies>();
  const failures = new Map<keyof IAutoMovieCompilerFamilies, unknown>();
  function serve(
    name: keyof IAutoMovieCompilerFamilies,
    request: IAutoMovieCompilerRequest,
  ): object {
    const work = request.work?.();
    let service = installed.get(name);
    if (service === undefined) {
      if (failures.has(name)) throw failures.get(name);
      if (installing.has(name)) throw new Error(`Recursive compiler family installation: ${name}`);
      installing.add(name);
      try {
        work?.debit("operations");
        service = services[name](registry, host);
        installed.set(name, service);
      } catch (error) {
        // Replaying a partial installation would register a second set of
        // queries and replace the original failure with a name collision.
        failures.set(name, error);
        throw error;
      } finally {
        installing.delete(name);
      }
    }
    work?.debit("operations");
    const bound: object = service(request);
    markHandle(database.store.handles, bound, work);
    return bound;
  }
  function bind(run: IBinding): IView {
    const view: IView = offerFamilies(
      {
        get revision(): number | undefined {
          if (run.isClosed()) return undefined;
          return run<number, never>({}, (context) => ({
            success: true,
            value: database.seen(context).forest.revision,
          })).value ?? undefined;
        },
        ...(props.trial && {
          work: () => requestTrial(database.store),
          debit: (resource: "occurrences" | "boundaries" | "dependencies" | "operations", count?: number): void => {
            requestTrial(database.store)?.debit(resource, count);
          },
        }),
        with: (local: IAutoMovieDeclaration): IAutoMovieCompilerRequest =>
          bind(run.extend(local)),
        captureRevision: () => {
          // A pin still reads its saved roots, but opening a play's loads also
          // needs the live entry generation at the time Film bound the play.
          const observed = run.isClosed() ? undefined : database.snapshot(run.entry);
          const stamp = observed?.stamp;
          const production = observed?.production;
          return () => {
            const current = run.isClosed() ? undefined : database.snapshot(run.entry);
            // Resolving the host's production identity can itself close a view.
            const closed = run.isClosed();
            if (!closed && current && current.stamp === stamp && current.production === production)
              return undefined;
            for (const trace of database.store.traces) trace.complete = false;
            return finding("stale", [], [], run.entry,
              "The open entry generation used to prepare this reader",
              closed ? "The compiler view was closed or released before the deferred read."
                : !current ? "The compiler bundle changed before the deferred read."
                : current.stamp !== stamp ? "The entry was edited before the deferred read."
                : "The host production changed before the deferred read.",
              "Prepare a reader from the current entry.");
          };
        },
        observe: run.observe,
        trace: run.trace,
        run,
      },
      names,
      (name) => serve(name, view),
    );
    run.setOwner(view);
    markHandle(database.store.handles, view);
    return view;
  }
  function pin(entry: string): IAutoMovieCompilerPin {
    const source: ISourcePin = database.pin(entry);
    const view: IView = bind(wrapBinding(database.bind(source, [])));
    const pinned: IAutoMovieCompilerPin = offerFamilies(
      { release: source.release },
      names,
      (name) => view[name],
    );
    markHandle(database.store.handles, pinned);
    return pinned;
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
      isClosed: (): boolean => !!isClosed?.() || run.isClosed(),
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
        if (!isClosed) return run.trace(operation);
        return run.trace((request) => {
          try {
            return operation(request);
          } finally {
            // A view can close after its last read while its parent entry stays live.
            if (isClosed())
              for (const trace of database.store.traces) trace.complete = false;
          }
        });
      },
    });
  }
  return {
    database,
    open: (entry: string, isClosed?: () => boolean): IView =>
      bind(wrapBinding(database.bind(entry, []), isClosed)),
    pin,
    runJob: createJobQueue(database, jobs),
    keep: (entry, request, storage, view) =>
      keepResult({
        store: database.store,
        identity,
        entry,
        segments: [],
        look: (source = entry) => {
          const current = view.closed ? undefined : database.snapshot(source);
          return view.closed ? null : current?.production ?? current?.stamp ?? null;
        },
        request,
        storage,
      }),
  };
}
