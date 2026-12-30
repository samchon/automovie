import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Collect parts and drawings from all templates. Remove only drawings from the physical comparison. */
export function separateModelDrawings(model: IAutoMovieModelDeclaration) {
  type Group = IAutoMovieModelDeclaration.IGroup;
  type Body = IAutoMovieModelDeclaration.IGroupBody;
  const { drawings: top, groups: templates, ...physical } = model;
  const drawings = [...(top ?? [])];
  const parts = [...model.parts];
  const body = ({ drawings: local, sweepOutlines: _outline, drawingBodies: _bodies, ...rest }: Body): Body => {
    if (local) drawings.push(...local);
    if (rest.parts) parts.push(...rest.parts);
    return rest.groups ? { ...rest, groups: rest.groups.flatMap(group) } : rest;
  };
  const group = (source: Group): Group[] => {
    const {
      count: _count, index: _index, first: _first, extra: _extra, when: _when, enabled: _enabled, ...branches
    } = source;
    const members = Object.values(branches);
    if (members.length && members.every((member) =>
      member && ("sweepOutlines" in member || "drawingBodies" in member) &&
      Object.keys(member).every((name) => name === "sweepOutlines" || name === "drawingBodies"))) return [];
    const result = { ...source };
    for (const key of [
      "each", "atFirst", "atSecond", "afterFirst", "beforeLast", "atLast", "empty",
      "even", "odd", "evenCount", "oddCount", "firstHalf", "atMiddle", "lastHalf", "whenReflected",
    ] as const) {
      const member = source[key];
      if (!member) continue;
      const withoutDrawings = body(member);
      if ((member.sweepOutlines || member.drawingBodies) && Object.keys(withoutDrawings).length === 0) delete result[key];
      else result[key] = withoutDrawings;
    }
    if (source.cycle) result.cycle = source.cycle.map(body);
    if (source.sections) result.sections = source.sections.map((section) => ({
      ...section, each: section.each.map(body),
    }));
    return [result];
  };
  const groups = templates?.flatMap(group);
  return {
    drawings, parts,
    physical: groups && (groups.length || templates?.length === 0) ? { ...physical, groups } : physical,
  };
}
