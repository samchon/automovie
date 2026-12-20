/**
 * Recover a labelled surface curve from its own indexed mesh. Preserve raw
 * vertex ids and the observation chart. Coincident seam vertices on different
 * sheets remain distinct. Only the two declared landmarks can extend the
 * given membership, and every step must follow an actual triangle edge.
 */
export function prepareHumanFeatureCurves(
  vertices: readonly (readonly number[])[],
  triangles: readonly (readonly number[])[],
  features: readonly prepareHumanFeatureCurves.IFeature[],
): (path: readonly prepareHumanFeatureCurves.ISpan[], closed: boolean) => number[] {
  const neighbours: Set<number>[] = Array.from({ length: vertices.length }, () => new Set<number>());
  const labels: Map<string, prepareHumanFeatureCurves.IFeature> = new Map();
  function vertex(index: number): void {
    const point: readonly number[] | undefined = vertices[index];
    if (!Number.isInteger(index) || point?.length !== 3 || !point.every(Number.isFinite))
      throw new RangeError(`Missing surface vertex ${index}.`);
  }
  for (const triangle of triangles) {
    if (triangle.length !== 3 || new Set(triangle).size !== 3)
      throw new RangeError("Invalid feature mesh triangle.");
    for (const index of triangle) vertex(index);
    for (let i: number = 0; i < 3; ++i) {
      const a: number = triangle[i]!;
      const b: number = triangle[(i + 1) % 3]!;
      neighbours[a]!.add(b);
      neighbours[b]!.add(a);
    }
  }
  for (const feature of features) {
    if (labels.has(feature.name)) throw new RangeError(`Duplicate feature ${feature.name}.`);
    labels.set(feature.name, feature);
  }
  function endpoint(name: string | undefined, curve: string): number {
    const mark = name === undefined ? undefined : labels.get(name);
    if (mark?.definition.type !== "landmark" || mark.vertexIds.length !== 1)
      throw new RangeError(`${curve}: missing unique endpoint ${name}.`);
    return mark.vertexIds[0]!;
  }
  function trace(name: string): number[] {
    const feature = labels.get(name);
    if (feature?.definition.type !== "curve" || !feature.vertexIds.length)
      throw new RangeError(`Missing curve ${name}.`);
    const start: number = endpoint(feature.definition.start, name);
    const end: number = endpoint(feature.definition.end, name);
    const members: Set<number> = new Set(feature.vertexIds);
    if (start === end || members.size !== feature.vertexIds.length)
      throw new RangeError(`${name}: repeated vertex or endpoint.`);
    members.add(start);
    members.add(end);
    const order: number[] = [];
    let current: number = start;
    let previous: number | undefined;
    for (;;) {
      vertex(current);
      order.push(current);
      const adjacent: number[] = [];
      for (const next of neighbours[current]!)
        if (members.has(next) && next !== previous) adjacent.push(next);
      if (current === end && adjacent.length === 0) break;
      if (current === end || adjacent.length !== 1 || order.length >= members.size)
        throw new RangeError(`${name}: ambiguous or incomplete chain at vertex ${current}.`);
      previous = current;
      current = adjacent[0]!;
    }
    if (order.length !== members.size) throw new RangeError(`${name}: detached members.`);
    return order;
  }
  return (path, closed): number[] => {
    const order: number[] = [];
    for (const span of path) {
      const part: number[] = trace(span.name);
      if (span.reverse) part.reverse();
      if (order.length && order.at(-1) !== part[0])
        throw new RangeError(`${span.name}: missing connecting surface curve.`);
      for (let i: number = order.length ? 1 : 0; i < part.length; ++i) order.push(part[i]!);
    }
    if (!order.length || (order[0] === order.at(-1)) !== closed)
      throw new RangeError("Feature endpoints disagree with requested closure.");
    if (closed) order.pop();
    if (order.length < (closed ? 3 : 2) || new Set(order).size !== order.length)
      throw new RangeError("Feature path revisits a vertex.");
    return order;
  };
}

export namespace prepareHumanFeatureCurves {
  export interface IFeature {
    readonly name: string;
    readonly vertexIds: readonly number[];
    readonly definition: {
      readonly type: string;
      readonly start?: string;
      readonly end?: string;
    };
  }
  export interface ISpan {
    readonly name: string;
    readonly reverse?: boolean;
  }
}
