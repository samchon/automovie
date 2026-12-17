import type { IViteClientEnvironment } from "./IViteClientEnvironment";
/**
 * Transform a page's whole import graph on its dev server, then wait
 * until Vite's dependency optimizer has bundled every dependency the graph
 * imports.
 *
 * Vite bundles the dependencies its scanner finds and holds those bundles
 * until the static import crawl has been idle for 50 ms. A dependency the
 * import analysis finds after that rebundles them, and every bundle address a
 * loaded page holds then answers 504 while Vite asks the page to reload over
 * the HMR channel (vite 7.3, `onCrawlEnd` and `throwOutdatedRequest`), which
 * a page served without HMR never hears. Both conditions meet on every cold
 * cache: the scanner records only bare imports, so a dependency reached
 * through a package's `imports` alias, such as render's `#three-addon/*`, is
 * found only by the import analysis; and with no request in flight the crawl
 * ends 50 ms after the server starts, long before Chromium asks for the page.
 * Crawling here finds every static dependency, and the wait lets the
 * optimizer commit them, before the page loads. A late rebundle then reloads
 * nothing: it discards transforms no page holds yet. The page's own requests
 * reuse the transforms the crawl leaves in Vite's module graph. A client
 * transform result carries no import list, so the crawl follows each
 * transformed module's `importedModules`, dynamic imports included. It
 * transforms through `warmupRequest`, as Vite's own pre-transform does, so a
 * module that fails to transform is logged and reaches the page as the
 * error its request returns.
 *
 * @param environment The dev server's client environment.
 * @param url The page script's address on the server.
 */
export async function settleProductionPageDependencies(
  environment: IViteClientEnvironment,
  url: string,
): Promise<void> {
  const optimizer: IViteClientEnvironment.IViteDependencyOptimizer | undefined =
    environment.depsOptimizer;
  const seen: Set<string> = new Set();
  async function crawl(next: string): Promise<void> {
    if (seen.has(next) || optimizer?.isOptimizedDepUrl(next) === true) return;
    seen.add(next);
    await environment.warmupRequest(next);
    const module: IViteClientEnvironment.IViteModuleNode | undefined =
      await environment.moduleGraph.getModuleByUrl(next);
    await Promise.all(
      [...(module?.importedModules ?? [])].map(
        (imported: IViteClientEnvironment.IViteModuleNode): Promise<void> =>
          crawl(imported.url),
      ),
    );
  }
  await crawl(url);
  if (optimizer === undefined) return;
  await optimizer.scanProcessing;
  // Each batch's promise settles once that batch commits, fails or finds the
  // server closed; a commit may leave newer discoveries on a later batch.
  const ended: Set<Promise<void>> = new Set();
  for (;;) {
    const batches: Set<Promise<void>> = new Set(
      Object.values(optimizer.metadata.discovered).flatMap(
        (
          dependency: IViteClientEnvironment.IViteDiscoveredDependency,
        ): Promise<void>[] =>
          dependency.processing === undefined ||
          ended.has(dependency.processing)
            ? []
            : [dependency.processing],
      ),
    );
    if (batches.size === 0) return;
    await Promise.all(batches);
    for (const batch of batches) ended.add(batch);
  }
}
