import type { IBundleStore } from "./IBundleStore";

/**
 * Keep the bundled scripts of the present SDK revision.
 *
 * Requests that ask while a script is built wait for that build. Another revision or a
 * replacement begins anew. A request that still runs keeps the scripts it began with,
 * and what it builds never reaches the next one.
 */
export function createBundleStore(): IBundleStore {
  let present: { readonly sdk: string; readonly bundles: Map<string, Promise<string>> } | undefined;
  return {
    open(sdk, replace) {
      if (replace || present?.sdk !== sdk)
        present = { sdk, bundles: new Map() };
      const { bundles } = present;
      return (key, build) => {
        const hit: Promise<string> | undefined = bundles.get(key);
        if (hit !== undefined) return hit;
        const script: Promise<string> = build();
        bundles.set(key, script);
        // A failed build answers the requests that waited for it and no later one.
        script.catch((): boolean => bundles.delete(key));
        return script;
      };
    },
    close(): void {
      present = undefined;
    },
  };
}
