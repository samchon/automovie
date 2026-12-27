import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePatch as Cover } from "../../models/garment/AutoMovieArchetypePatch";
import { declarePanel } from "../garment-assembly/declarePanel";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";

/** Radial cuts and rotations use the compiler's point constructions. */
export function declarePatch(
  { shape, coverage, allowance, ...piece }: Cover.IParams,
): Cover.IPatchBlock {
  const points: D.Construction[] = [];
  const runs: D.IRun[] = [];
  const limits: IAutoMovieGarmentLimit[] = [
    {
      path: `${piece.id}.allowance`,
      value: allowance,
      minimum: 0,
      reason: "the cut encloses the patch",
    },
  ];
  const edge = (from: D.Point, bend?: D.Point, segments?: number): void => {
    runs.push({
      id: `edge${runs.length}`,
      from,
      bend,
      segments,
      allowance,
      opening: `${piece.id}.rim`,
    });
  };
  const center = { x: 0, y: 0 };
  if (shape.type === "outline") {
    for (const point of shape.points) edge(point);
    limits.push({
      path: `${piece.id}.points`,
      value: shape.points.length,
      minimum: 3,
      reason: "an outline encloses an area",
    });
  } else if (shape.type === "star" || shape.type === "disc") {
    const count: number = shape.type === "star" ? shape.tips : shape.segments;
    const n: number = Number.isInteger(count)
      ? shape.type === "star"
        ? 2 * count
        : count
      : 0;
    limits.push(
      {
        path: `${piece.id}.radius`,
        value: shape.radius,
        above: 0,
        reason: "the outer radius is positive",
      },
      garmentCount(
        `${piece.id}.${shape.type === "star" ? "tips" : "segments"}`,
        count,
        3,
      ),
    );
    if (shape.type === "star")
      limits.push({ path: `${piece.id}.inner`, value: shape.inner, above: 0, below: shape.radius, reason: "valleys lie inside the tips" });
    for (let i = 0; i < n; ++i) {
      const id: string = `corner${i}`;
      points.push({
        type: "shift",
        id,
        from: center,
        degrees: 90 + 360 * i / n,
        length: shape.type === "star" && i % 2 ? shape.inner : shape.radius,
      });
      edge(id);
    }
  } else {
    const a: number = shape.width / 2;
    const b: number = shape.length / 2;
    limits.push(
      ...garmentLimits(piece.id, shape, ["width", "length"], { above: 0, reason: "a patch has positive dimensions" }),
    );
    if (shape.type === "leaf") {
      edge({ x: 0, y: -b }, { x: shape.width, y: 0 }, shape.segments);
      edge({ x: 0, y: b }, { x: -shape.width, y: 0 }, shape.segments);
      limits.push(garmentCount(`${piece.id}.segments`, shape.segments, 2));
    } else if (shape.type === "strip") {
      edge({ x: -a, y: -b });
      edge({ x: a, y: -b });
      edge({ x: a, y: b });
      edge({ x: -a, y: b });
    } else {
      limits.push({
        path: `${piece.id}.width`,
        value: shape.width,
        below: shape.length,
        reason: "each arm projects beyond the crossing",
      });
      for (
        const [x, y] of
        [
          [-a, -b],
          [a, -b],
          [a, -a],
          [b, -a],
          [b, a],
          [a, a],
          [a, b],
          [-a, b],
          [-a, a],
          [-b, a],
          [-b, -a],
          [-a, -a],
        ] as const
      ) {
        if (shape.type === "cross") edge({ x, y });
        else {
          const id: string = `corner${points.length}`;
          points.push({
            type: "rotate",
            id,
            point: { x, y },
            about: center,
            degrees: 45,
          });
          edge(id);
        }
      }
    }
  }
  return { ...declarePanel({ ...piece, points, runs }), limits, coverage };
}
