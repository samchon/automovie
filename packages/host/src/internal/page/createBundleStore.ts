import type { IBundleStore } from "./IBundleStore";

/**
 * Keep the bundled scripts of the present SDK revision.
 *
 * Another revision or a replacement begins anew. A request that still runs keeps
 * the scripts it began with, and what it builds never reaches the next one.
 */
export function createBundleStore(): IBundleStore {
  let present: { readonly sdk: string; readonly bundles: Map<string, string> } | undefined;
  return {
    open(sdk, replace) {
      if (replace || present?.sdk !== sdk) present = { sdk, bundles: new Map() };
      const { bundles } = present;
      return async (key, build) => {
        const hit: string | undefined = bundles.get(key);
        if (hit !== undefined) return hit;
        const script: string = await build();
        bundles.set(key, script);
        return script;
      };
    },
    close(): void {
      present = undefined;
    },
  };
}
