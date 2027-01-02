/** Reserve literal public names before disambiguating sites that would shadow links. */
export function siteNames(links: Iterable<string>, published: Iterable<string>): ReadonlyMap<string, string> {
  const taken = new Set(links);
  const names = new Map<string, string>();
  for (const name of published) names.set(name, name);
  for (const name of names.keys()) {
    if (!taken.has(name)) continue;
    let site = name;
    do site += "#contact";
    while (taken.has(site) || names.has(site));
    taken.add(site);
    names.set(name, site);
  }
  return names;
}
