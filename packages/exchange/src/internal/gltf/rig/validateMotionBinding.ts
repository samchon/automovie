import type {
  IAutoMovieClipMap,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/**
 * Tell what of a map does not fit the tree of a file.
 *
 * A node that is named has to exist, no link of the rig has two partners, and the first
 * node of a chain carries its last one. Any body, any number of topmost nodes and every
 * kind of track pass. The rig itself is read by the fit, which leaves out what is told
 * here.
 */
export function validateMotionBinding(
  { carrier, pairs, chains, slides, channels, ends, contacts }: IAutoMovieClipMap,
  links: readonly IAutoMovieMotionImport.ILink[],
  findings: IAutoMovieMotionImport.IFinding[],
): void {
  const parents: ReadonlyMap<string, string | null> = new Map(
    links.map(({ id, parent }): readonly [string, string | null] => [
      id,
      parent,
    ]),
  );
  const known = (path: string, id: string | null): boolean => {
    if (id === null || parents.has(id)) return true;
    findings.push({
      path: `decision.map.${path}`,
      reason: `The file has no node ${JSON.stringify(id)}.`,
    });
    return false;
  };
  if (carrier !== undefined) known("carrier", carrier);
  const taken: Set<string> = new Set();
  pairs.forEach(({ from, to }, index): void => {
    known(`pairs[${index}].from`, from);
    if (taken.has(to))
      findings.push({ path: `decision.map.pairs[${index}].to`, reason: `An earlier pair already moves ${to}. The first one counts.` });
    taken.add(to);
  });
  chains.forEach(({ from: [first, last] }, index): void => {
    const path: string = `chains[${index}].from`;
    if (![known(`${path}[0]`, first), known(`${path}[1]`, last)].every(Boolean))
      return;
    const seen: Set<string> = new Set();
    for (
      let at: string | null = last;
      at !== null && !seen.has(at);
      at = parents.get(at) ?? null
    )
      seen.add(at);
    if (!seen.has(first))
      findings.push({ path: `decision.map.${path}`, reason: `${first} does not carry ${last}.` });
  });
  slides.forEach(({ from }, index): boolean =>
    known(`slides[${index}].from`, from),
  );
  channels.forEach(({ node }, index): boolean =>
    known(`channels[${index}].node`, node),
  );
  ends.forEach(({ carrier: base, tip }, index): void => {
    known(`ends[${index}].carrier`, base);
    known(`ends[${index}].tip.link`, tip.link);
  });
  contacts.forEach(({ carrier: base, point, support }, index): void => {
    known(`contacts[${index}].carrier`, base);
    known(`contacts[${index}].point.link`, point.link);
    known(`contacts[${index}].support.link`, support.link);
  });
}
