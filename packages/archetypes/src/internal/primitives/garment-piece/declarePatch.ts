import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { garmentCount } from "./garmentCount";
import { garmentLimits } from "./garmentLimits";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";

/** Radial cuts and rotations use the compiler's point constructions. */
export function declarePatch({
  shape,
  coverage,
  allowance,
  ...piece
}: AutoMovieArchetypeGarmentPiece.IPatch): AutoMovieArchetypeGarmentPiece.IPatchBlock {
  const figures: IAutoMovieGarmentDeclaration.IFigure[] = [];
  const groups: IAutoMovieGarmentDeclaration.IGroup[] = [];
  const points: IAutoMovieGarmentDeclaration.Construction[] = [];
  const runs: IAutoMovieGarmentDeclaration.IRun[] = [];
  const limits: IAutoMovieGarmentLimit[] = [
    {
      path: `${piece.id}.allowance`,
      value: allowance,
      minimum: 0,
      reason: "the cut encloses the patch",
    },
  ];
  const edge = (from: IAutoMovieGarmentDeclaration.Point, bend?: IAutoMovieGarmentDeclaration.Point, segments?: number): void => {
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
    const field = shape.type === "star" ? "tips" : "segments";
    const repeats = garmentCount(`${piece.id}.${field}`, count, 3);
    limits.push(repeats.limit);
    limits.push({
      path: `${piece.id}.radius`,
      value: shape.radius,
      above: 0,
      reason: "the outer radius is positive",
    });
    if (shape.type === "star")
      limits.push({
        path: `${piece.id}.inner`,
        value: shape.inner,
        above: 0,
        below: shape.radius,
        reason: "valleys lie inside the tips",
      });
    const sweep: string = `${piece.id}.sweep`;
    const corner = (index: string, length: number): IAutoMovieGarmentDeclaration.IGroupBody => {
      const id = `corner${index}`;
      const run = `edge${index}`;
      return {
        points: {
          [piece.id]: [{
            type: "shift",
            id,
            from: center,
            length,
            degrees: { at: 90, plus: { [sweep]: index } },
          }],
        },
        runs: {
          [piece.id]: [{
            id: run,
            from: id,
            allowance,
            opening: `${piece.id}.rim`,
          }],
        },
        ports: {
          [run]: {
            spans: [{ panel: piece.id, edge: run, from: 0, to: 1 }],
            runs: [{ piece: piece.id, run }],
          },
        },
      };
    };
    groups.push({
      count: repeats.count,
      index: "i",
      atFirst: {
        figures: [{
          id: sweep,
          value: {
            type: "quotient",
            numerator: shape.type === "star" ? 180 : 360,
            denominator: count,
          },
        }],
      },
      each: shape.type === "disc" ? corner("{i}", shape.radius) : {
        groups: [{
          count: {
            name: `${piece.id}.cornersPerTip`,
            value: 2,
            least: 2,
            reason: "a tip is followed by one valley",
          },
          index: "j",
          cycle: [
            corner("{j.flat}", shape.radius),
            corner("{j.flat}", shape.inner),
          ],
        }],
      },
    });
  } else {
    const width: string = `${piece.id}.width`;
    const length: string = `${piece.id}.length`;
    figures.push(
      { id: width, value: shape.width },
      { id: length, value: shape.length },
    );
    const a: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [width]: 0.5 } };
    const b: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [length]: 0.5 } };
    const left: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [width]: -0.5 } };
    const bottom: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [length]: -0.5 } };
    limits.push(
      ...garmentLimits(piece.id, shape, ["width", "length"], {
        above: 0,
        reason: "a patch has positive dimensions",
      }),
    );
    if (shape.type === "leaf") {
      edge(
        { x: 0, y: bottom },
        { x: { at: 0, plus: { [width]: 1 } }, y: 0 },
        shape.segments,
      );
      edge(
        { x: 0, y: b },
        { x: { at: 0, plus: { [width]: -1 } }, y: 0 },
        shape.segments,
      );
      limits.push(garmentCount(`${piece.id}.segments`, shape.segments, 2).limit);
    } else if (shape.type === "strip") {
      edge({ x: left, y: bottom });
      edge({ x: a, y: bottom });
      edge({ x: a, y: b });
      edge({ x: left, y: b });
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
          [left, bottom],
          [a, bottom],
          [a, left],
          [b, left],
          [b, a],
          [a, a],
          [a, b],
          [left, b],
          [left, a],
          [bottom, a],
          [bottom, left],
          [left, left],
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
  return {
    ...AutoMovieArchetypeGarmentChart.panel({ ...piece, points, runs }),
    figures,
    ...(groups.length && { groups }),
    limits,
    coverage,
  };
}
