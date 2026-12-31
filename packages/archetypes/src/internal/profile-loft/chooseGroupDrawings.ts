import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Choose drawings on the declared templates. The compiler alone visits the individual copies. */
export function chooseGroupDrawings<D extends string>(
  groups: readonly IAutoMovieModelDeclaration.IGroup<D>[],
  choose: (body: IAutoMovieModelDeclaration.IGroupBody<D>) =>
    IAutoMovieModelDeclaration.IGroupBody<D>["drawings"],
  bodyTargets?: ReadonlySet<string>,
  sweepTargets?: ReadonlySet<string>,
): readonly IAutoMovieModelDeclaration.IGroup<D>[] {
  type Group = IAutoMovieModelDeclaration.IGroup<D>;
  type Body = IAutoMovieModelDeclaration.IGroupBody<D>;
  const body = (source: Body): Body => {
    const { drawings: _previous, sweepOutlines, drawingBodies, groups: children, ...rest } = source;
    const additions = drawingBodies && Object.entries(drawingBodies)
      .filter(([part]) => !bodyTargets || bodyTargets.has(part));
    const outlines = sweepOutlines && Object.entries(sweepOutlines)
      .filter(([part]) => !sweepTargets || sweepTargets.has(part));
    const nested = children?.flatMap(group);
    const drawings = choose(source);
    return {
      ...rest,
      ...(additions?.length ? { drawingBodies: Object.fromEntries(additions) } : {}),
      ...(outlines?.length ? { sweepOutlines: Object.fromEntries(outlines) } : {}),
      ...(drawings?.length ? { drawings } : {}),
      ...(nested && (nested.length || !children?.length) ? { groups: nested } : {}),
    };
  };
  const group = (source: Group): Group[] => {
    const {
      count: _count, index: _index, first: _first, extra: _extra, when: _when,
      enabled: _enabled, cycle, sections, ...branches
    } = source;
    const result = { ...source };
    const keys = Object.keys(branches) as (keyof typeof branches)[];
    // Keep an empty count declaration. Drop only sequences emptied by removing their drawings.
    let removed = false;
    let retained = false;
    const select = (member: Body): Body => {
      const replacement = body(member);
      if (Object.keys(replacement).length) retained = true;
      else if (member.drawings || member.sweepOutlines || member.drawingBodies || member.groups?.length)
        removed = true;
      return replacement;
    };
    for (const branch of keys) {
      const member = branches[branch];
      if (!member) continue;
      const replacement = select(member);
      if (Object.keys(member).length && Object.keys(replacement).length === 0)
        delete result[branch];
      else result[branch] = replacement;
    }
    // Empty positions still occupy their original place in a mixed cycle or section.
    if (cycle) result.cycle = cycle.map(select);
    if (sections) result.sections = sections.map((section) => ({
      ...section,
      each: section.each.map(select),
    }));
    return removed && !retained ? [] : [result];
  };
  return groups.flatMap(group);
}
