import type { IBundleStore } from "./IBundleStore";

/**
 * Keep what was bundled of the present SDK revision.
 *
 * Requests that ask while a bundle is built wait for that build. Another revision or a
 * replacement begins anew. A request that still runs keeps the bundles it began with,
 * and what it builds never reaches the next one. A warm bundle is checked by the
 * caller's verifier before it answers.
 */
export function createBundleStore<Bundle>(): IBundleStore<Bundle> {
  let present: {
    readonly sdk: string;
    readonly bundles: Map<
      string,
      {
        readonly promise: Promise<Bundle>;
        readonly verify?: (bundle: Bundle) => boolean | Promise<boolean>;
      }
    >;
  } | undefined;
  return {
    open(sdk, replace) {
      if (replace || present?.sdk !== sdk)
        present = { sdk, bundles: new Map() };
      const { bundles } = present;
      return async (key, build, verify) => {
        for (;;) {
          const hit = bundles.get(key);
          if (hit !== undefined) {
            const bundle: Bundle = await hit.promise;
            const check: ((bundle: Bundle) => boolean | Promise<boolean>) | undefined =
              verify ?? hit.verify;
            if (check === undefined || (await check(bundle))) return bundle;
            if (bundles.get(key) === hit) bundles.delete(key);
            continue;
          }
          const bundle: Promise<Bundle> = build();
          const entry = { promise: bundle, verify };
          bundles.set(key, entry);
          // A failed build answers the requests that waited for it and no later one.
          bundle.catch((): void => {
            if (bundles.get(key) === entry) bundles.delete(key);
          });
          return bundle;
        }
      };
    },
    close(): void {
      present = undefined;
    },
  };
}
