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

  const descriptors: Descriptor[] = [];
  const seen = new Set<string>();
  const addDescriptor = (coordinate: Coordinate, factor: number, offset: number): void => {
    const key = keyOf(coordinate);
    if (seen.has(key)) return;
    seen.add(key);
    descriptors.push({ coordinate, factor, offset });
  };
  for (const key of sourceOrder) {
    const source = sources.get(key)!;
    const imageOf = paired.get(source.coordinate.of) ?? source.coordinate.of;
    addDescriptor(source.coordinate, source.factor, source.offset);
    if (imageOf === source.coordinate.of) continue;
    const image: Coordinate = source.coordinate.axis === undefined
      ? { of: imageOf }
      : { of: imageOf, axis: source.coordinate.axis };
    addDescriptor(image, source.factor, -source.factor * source.offset);
  }

  for (const [name, condition] of Object.entries(input.conditions ?? {})) {
    const imageOf = paired.get(name);
    let matched: boolean = false;
    for (const descriptor of descriptors) {
      if (descriptor.coordinate.of === name ||
        (imageOf !== undefined && descriptor.coordinate.of === imageOf)) {
        descriptor.enabled = condition;
        matched = true;
      }
    }
    if (matched) continue;
    const names = imageOf === undefined || imageOf === name ? [name] : [name, imageOf];
    for (const of of names) {
      const coordinate: Coordinate = { of };
      const key = keyOf(coordinate);
      const existing = descriptors.find((descriptor) => keyOf(descriptor.coordinate) === key);
      if (existing !== undefined) {
        existing.enabled = condition;
        continue;
      }
      seen.add(key);
      descriptors.push({ coordinate, factor: 1, offset: 0, enabled: condition });
    }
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
