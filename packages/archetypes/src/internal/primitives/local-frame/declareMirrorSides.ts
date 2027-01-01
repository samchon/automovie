import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import type { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;
type Coordinate = { readonly of: string; readonly axis?: string };
type Source = { readonly coordinate: Coordinate; factor: number; offset: number };
type Descriptor = { readonly coordinate: Coordinate; readonly factor: number; readonly offset: number; enabled?: Expression };

/** Map every named pair both ways and state each shifted or opposed coordinate once. */
export function declareMirrorSides(input: AutoMovieArchetypeLocalFrame.IMirrorInput): AutoMovieArchetypeLocalFrame.Symmetry {
  const coordinateOf = (coordinate: AutoMovieArchetypeLocalFrame.Coordinate): Coordinate => {
    if (typeof coordinate === "string") return { of: coordinate };
    return coordinate.axis === undefined
      ? { of: coordinate.of }
      : { of: coordinate.of, axis: coordinate.axis };
  };
  const keyOf = (coordinate: Coordinate): string =>
    JSON.stringify([coordinate.of, coordinate.axis ?? null]);
  const paired = new Map<string, string>();
  const parts: IAutoMovieRigSymmetry.IPart[] = [];
  for (const [first, second] of input.pairs) {
    paired.set(first, second);
    paired.set(second, first);
    parts.push({ from: first, to: second }, { from: second, to: first });
  }

  const sourceOrder: string[] = [];
  const sources = new Map<string, Source>();
  const sourceFor = (coordinate: Coordinate): Source => {
    const key = keyOf(coordinate);
    const known = sources.get(key);
    if (known !== undefined) return known;
    const created: Source = { coordinate, factor: 1, offset: 0 };
    sources.set(key, created);
    sourceOrder.push(key);
    return created;
  };
  for (const item of input.opposed ?? []) {
    const coordinate = coordinateOf(item);
    sourceFor(coordinate).factor = -1;
  }
  for (const [name, offset] of Object.entries(input.offsets ?? {})) {
    sourceFor({ of: name }).offset = offset;
  }

  const conditions = new Map(Object.entries(input.conditions ?? {}));
  const descriptors: Descriptor[] = [];
  const seen = new Set<string>();
  const named = new Set<string>();
  const addDescriptor = (coordinate: Coordinate, factor: number, offset: number): void => {
    const key = keyOf(coordinate);
    if (seen.has(key)) return;
    seen.add(key);
    named.add(coordinate.of);
    const other = paired.get(coordinate.of);
    const enabled = conditions.get(coordinate.of) ??
      (other === undefined ? undefined : conditions.get(other));
    descriptors.push({ coordinate, factor, offset, ...(enabled === undefined ? {} : { enabled }) });
  };
  for (const key of sourceOrder) {
    if (seen.has(key)) continue;
    const source = sources.get(key)!;
    const imageOf = paired.get(source.coordinate.of) ?? source.coordinate.of;
    const image: Coordinate = { ...source.coordinate, of: imageOf };
    const reverse = sources.get(keyOf(image));
    const factor = reverse?.factor === -1 ? -1 : source.factor;
    // An explicit shift on either side determines the inverse unless both were stated.
    const forward = source.coordinate.axis === undefined && Object.hasOwn(input.offsets ?? {}, source.coordinate.of);
    const backward = image.axis === undefined && Object.hasOwn(input.offsets ?? {}, imageOf);
    const offset = forward || !backward ? source.offset : -factor * reverse!.offset;
    addDescriptor(source.coordinate, factor, offset);
    if (imageOf !== source.coordinate.of)
      addDescriptor(image, factor, backward ? reverse!.offset : -factor * offset);
  }

  for (const name of conditions.keys()) {
    if (named.has(name)) continue;
    addDescriptor({ of: name }, 1, 0);
    const other = paired.get(name);
    if (other !== undefined) addDescriptor({ of: other }, 1, 0);
  }

  const values: IAutoMovieModelDeclaration.IBind<IAutoMovieRigSymmetry.IValue, string>[] =
    descriptors.map(({ coordinate, factor, offset, enabled }) => ({
      coordinate,
      factor,
      offset,
      ...(enabled !== undefined ? { enabled } : {}),
    }));
  const normal = input.across === "x"
    ? { x: 1, y: 0, z: 0 }
    : input.across === "y"
      ? { x: 0, y: 1, z: 0 }
      : { x: 0, y: 0, z: 1 };
  return {
    id: input.id,
    map: {
      type: "mirror",
      point: { x: 0, y: 0, z: 0 },
      normal,
    },
    parts,
    values,
    ...(input.sameParts !== undefined ? { sameParts: input.sameParts } : {}),
    ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
  };
}
