import type { IBundleStore } from "./IBundleStore";

/**
 * Keep what was bundled of the present SDK revision.
 *
 * Requests that ask while a bundle is built wait for that build. Another revision or a
 * replacement begins anew. A request that still runs keeps the bundles it began with,
 * and what it builds never reaches the next one.
 */
export function createBundleStore<Bundle>(): IBundleStore<Bundle> {
  let present: { readonly sdk: string; readonly bundles: Map<string, Promise<Bundle>> } | undefined;
  return {
    open(sdk, replace) {
      if (replace || present?.sdk !== sdk)
        present = { sdk, bundles: new Map() };
      const { bundles } = present;
      return (key, build) => {
        const hit: Promise<Bundle> | undefined = bundles.get(key);
        if (hit !== undefined) return hit;
        const bundle: Promise<Bundle> = build();
        bundles.set(key, bundle);
        // A failed build answers the requests that waited for it and no later one.
        bundle.catch((): boolean => bundles.delete(key));
        return bundle;
      };
    },
    close(): void {
      present = undefined;
    },
  };
}
