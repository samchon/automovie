import type { IEvidenceDeclaration, IEvidenceInventory } from "@wrtnlabs/evidence";

import { PLACE_TARGET } from "./PLACE_TARGET.ts";

/** Comments may attach to a heading. Only the heading's own host starts at its physical site. */
export function predicateAnswers(
  inventory: IEvidenceInventory,
): { declaration: IEvidenceDeclaration; heading: boolean; place: boolean }[] {
  const sources = new Map(inventory.sources.map(({ physicalPath, content }) => [physicalPath, content]));
  const hosts = new Map(inventory.hosts.map((host) => [host.id, host]));
  const headings = new Map(inventory.units
    .filter(({ symbol }) => symbol === "h2" || symbol === "h3" || symbol === "h4")
    .flatMap(({ sites }) => sites.map((site) => [site.id, site.range.start.offset] as const)));
  return inventory.declarations.map((declaration) => {
    const { hostId, location, target, satisfied } = declaration;
    const host = hosts.get(hostId);
    const heading = !!host?.siteId && host.file === location.file &&
      headings.get(host.siteId) === host.range.start.offset;
    // Only Environments prescribes the exact H2. Other packages may use any supported answer heading.
    const place = heading && target === PLACE_TARGET && typeof satisfied === "boolean" &&
      host.range.start.offset === location.range?.start.offset &&
      sources.get(location.file)?.slice(host.range.start.offset, host.range.end.offset)
        .split(/\r?\n/u, 1)[0] === "## @evidence " + PLACE_TARGET;
    return { declaration, heading, place };
  });
}
