import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import { prepareFromEuler, rotateVector } from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { add, length, scale } from "../vectors/vector3";
import type { ModelIssues } from "./ModelIssues";
import { modelPartName } from "./modelPartName";

/**
 * Solve the common scale or the hanging height before resolving the bars' dependent
 * anchors. A chain without a solution is told, and its bars are drawn at their stated
 * lengths from the stated point.
 */
export function floorChains(
  elements: Map<string, IAutoMovieModelElement>, issues: ModelIssues,
  path: (id: string) => readonly (string | number)[],
): void {
  const resolved: Set<string> = new Set();
  for (const [id, element] of elements) {
    const first = element.shape;
    if (first.type !== "strut" || (!first.scale &&
      !first.from.stands))
      continue;
    if (
      issues.attempt("model.assembly", [...path(id), "shape"], () => { solve(id, first); return true; })
    )
      continue;
    const { scale: _scale, ...shape } = first;
    const { stands: _stands, ...from } = first.from;
    elements.set(id, { ...element, shape: { ...shape, from } });
  }

  function solve(id: string, first: IAutoMovieModelShapeStrut): void {
    const stand = first.from.stands;
    if (
      (stand &&
      first.scale) ||
      first.from.part !== null ||
      first.from.contact ||
      first.from.cast
    )
      throw new RangeError(`Ambiguous hanging point on ${id}`);
    const names = first.scale?.chain ?? trace(modelPartName(stand!.part)!);
    if (names[0] !== id || new Set(names).size !== names.length)
      throw new RangeError(`Invalid floor chain at ${id}`);
    const bars = names.map((name: string, i: number) => {
      const bar = read(name);
      const parent = i ? names[i - 1] : null;
      if (resolved.has(name) || modelPartName(bar.from.part) !== parent || modelPartName(bar.to.part) !== parent ||
        (i && (bar.from.align?.y !== "max" || bar.to.align?.y !== "max" || bar.from.offset || bar.to.offset)) ||
        bar.from.reach || !bar.to.reach || bar.to.axes !== "model" || bar.to.facing ||
        bar.length || bar.clear || bar.rim || typeof bar.radius !== "number" || bar.radius <= 0)
        throw new RangeError(`Expected a consecutive chain of measured bars at ${name}`);
      resolved.add(name);
      const offset = { x: 0, y: 0, z: 0, ...bar.to.reach };
      const delta = bar.to.turn ? rotateVector(prepareFromEuler()({
        x: 0, y: 0, z: 0, ...bar.to.turn, order: "XYZ",
      }), offset) : offset;
      if (length(delta) <= 0)
        throw new RangeError(`Empty floor chain bar ${name}`);
      return { name, delta, bar, radius: bar.radius };
    });
    const last = bars[bars.length - 1]!;
    const down: number = -bars.reduce((sum, row) => sum + row.delta.y, 0);
    const tangent = last.delta;
    const start = { x: 0, y: 0, z: 0, ...first.from.offset };
    let factor: number = 1;
    if (stand) {
      if (stand.align?.y !== "max")
        throw new RangeError(`A hanging chain needs its distal contact on ${last.name}`);
      const rim = { x: 0, y: 0, z: 0 };
      for (const axis of ["x", "z"] as const) {
        const at = stand.align[axis];
        const share = typeof at === "object"
          ? at.share
          : at === "min"
            ? 0
            : at === "max"
              ? 1
              : 0.5;
        rim[axis] = (2 * share - 1) * last.radius;
      }
      start.y =
        down - rotateVector(shortestArcBetween({ x: 0, y: 1, z: 0 }, tangent), rim).y;
    } else {
      const drop = last.bar.round
        ? last.radius
        : last.radius * (Math.hypot(tangent.x, tangent.z) / length(tangent));
      if (down <= 0 || tangent.y >= 0)
        throw new RangeError(`Floor chain ${id} must descend`);
      factor = (start.y - drop) / down;
    }
    // Own scale factor division can overflow binary64.
    if (factor <= 0 || factor === Infinity || start.y <= 0)
      throw new RangeError(`No floor solution on ${id}`);
    let from = start;
    for (const { name, delta, bar } of bars) {
      const to = add(from, scale(delta, factor));
      const { scale: _scale, ...shape } = bar;
      elements.set(name, {
        ...elements.get(name)!,
        shape: {
          ...shape,
          from: { part: null, offset: from },
          to: { part: null, offset: to },
        },
      });
      from = to;
    }
  }

  function read(name: string): IAutoMovieModelShapeStrut {
    const bar = elements.get(name)?.shape;
    if (bar?.type !== "strut")
      throw new RangeError(`Unknown floor bar ${name}`);
    return bar;
  }

  function trace(end: string): string[] {
    const ids: Set<string> = new Set();
    let name: string | null = end;
    while (name !== null) {
      if (ids.has(name)) throw new RangeError(`Cyclic hanging bars at ${name}`);
      ids.add(name);
      const at: IAutoMovieModelAnchor = read(name).from;
      name = modelPartName(at.part);
    }
    return [...ids].reverse();
  }
}
