/** The part of Vite's client `DevEnvironment` the crawl and wait use. */
export interface IViteClientEnvironment {
  /** Transform one module, or await its cached or pending transform, logging a failure. */
  warmupRequest(url: string): Promise<void>;

  /** The environment's module graph. */
  moduleGraph: IViteClientEnvironment.IViteModuleGraph;

  /** The dependency optimizer, absent when optimization is disabled. */
  depsOptimizer?: IViteClientEnvironment.IViteDependencyOptimizer;
}

export namespace IViteClientEnvironment {
/** The part of Vite's `EnvironmentModuleGraph` the crawl reads. */
  export interface IViteModuleGraph {
  /** The module served at an address, once it is known. */
    getModuleByUrl(url: string): Promise<IViteModuleNode | undefined>;
  }

/** The part of Vite's `EnvironmentModuleNode` the crawl reads. */
  export interface IViteModuleNode {
  /** The module's address on the server. */
    url: string;

  /** The modules it imports, as its transform analyzed them. */
    importedModules: Set<IViteModuleNode>;
  }

/** The part of Vite's `DepsOptimizer` the wait reads. */
  export interface IViteDependencyOptimizer {
  /** Whether an address names a bundle in the optimizer's cache. */
    isOptimizedDepUrl(url: string): boolean;

  /** The cold-start scan, while it runs. */
    scanProcessing?: Promise<void>;

  /** The current metadata; each commit replaces it. */
    metadata: IViteDependencyMetadata;
  }

/** The part of Vite's `DepOptimizationMetadata` the wait reads. */
  export interface IViteDependencyMetadata {
  /** Dependencies found but not yet committed, by import id. */
    discovered: Record<string, IViteDiscoveredDependency>;
  }

/** The part of Vite's `OptimizedDepInfo` the wait reads. */
  export interface IViteDiscoveredDependency {
  /** Its batch's promise: settles when the optimizer run that bundles it commits, fails or finds the server closed. */
    processing?: Promise<void>;
  }

}
