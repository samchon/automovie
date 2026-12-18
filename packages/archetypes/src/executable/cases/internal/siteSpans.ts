import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * A surface site is as wide and as deep as the part it covers: the part's span
 * along `x` equals the site's width and along `z` its depth.
 */
export function siteSpans(site: string, part: string): IArchetypePromise[] {
  return (["x", "z"] as const).map(
    (along): IArchetypePromise => ({
      name: `the ${site} site spans the ${part} along ${along}`,
      read: { type: "extent", parts: [part], along },
      equals: {
        read: { type: "size", site, of: along === "x" ? "width" : "depth" },
      },
      within: 1e-9,
    }),
  );
}
