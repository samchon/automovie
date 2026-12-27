import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieSpaceLayer } from "@automovie/interface";

import type { IClaim } from "./IClaim";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/** Claims for the units, spaces, boundaries, openings and elements of one layer of spaces. */
export function environmentClaims(
  layer: IAutoMovieSpaceLayer,
  owned: Set<string>,
): IClaim[] {
  const scope: string = layer.id;
  const claims: IClaim[] = [];
  const claim = (
    kind: string,
    id: string,
    label: string | null,
    owner: string | null,
    nodes: string[] = [],
  ): void => {
    claims.push({
      id: `${kind}:${scope}/${id}`,
      kind,
      label,
      owner,
      nodes,
      slot: null,
    });
  };
  // Where two could hold the same thing, the first by its id does, so the order of
  // declaration changes nothing.
  const first = (
    rows: readonly (readonly [member: string, holder: string])[],
  ): Map<string, string> => {
    const held: Map<string, string> = new Map();
    for (
      const [member, holder] of
      [...rows].sort((a, b) => compareCodeUnits(a[1], b[1]))
    )
      if (!held.has(member)) held.set(member, holder);
    return held;
  };
  const unitOf = first(
    layer.units.flatMap(({ id, spaces }) =>
      spaces.map((space) => [space, `unit:${scope}/${id}`] as const),
    ),
  );
  // An element belongs to the opening that it fills, else to the boundary that it
  // realizes, else to its space.
  const openingOf = first(
    layer.openings.flatMap(({ id, fill }) =>
      fill === null ? [] : [[fill, `opening:${scope}/${id}`] as const],
    ),
  );
  const boundaryOf = first(
    layer.boundaries.flatMap(({ id, elements }) =>
      elements.map((element) => [element, `boundary:${scope}/${id}`] as const),
    ),
  );
  const spaceOf = (id: string | null | undefined): string | null =>
    id === null || id === undefined ? null : `space:${scope}/${id}`;

  for (const { id } of layer.units) claim("unit", id, null, null);
  for (const { id, kind, parent } of layer.spaces)
    claim("space", id, kind, spaceOf(parent) ?? unitOf.get(id) ?? null);
  for (const { id, kind, spaces } of layer.boundaries)
    claim("boundary", id, kind, spaceOf(spaces[0]));
  for (const { id, kind, boundary } of layer.openings)
    claim("opening", id, kind, `boundary:${scope}/${boundary}`);
  for (const { id, kind, space } of layer.elements) {
    const node: string = `${scope}/${id}`;
    owned.add(node);
    claim(
      "element",
      id,
      kind,
      openingOf.get(id) ?? boundaryOf.get(id) ?? spaceOf(space),
      [node],
    );
  }
  return claims;
}
