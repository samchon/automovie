import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { INode } from "./INode";
import type { IPiece } from "./IPiece";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IVehicleRollSample } from "./IVehicleRollSample";
import { GAUSS } from "./prepareVehicleRollGrid-operations/GAUSS";
import { sampleVehicleRollGrid } from "./sampleVehicleRollGrid";

/**
 * Prepare the shared roll corrections.
 *
 * On straight legs without slip every contact advances by the chassis
 * progress, even in reverse or on a grade. The excess integral is zero on
 * the whole ride. Timed curves and custom factors still need quadrature.
 */
export function prepareVehicleRollGrid(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  knots: readonly number[] = trajectory.knots,
  motion: "rolling" | "general" = "general",
): IPreparedVehicleRollGrid {
  if (motion === "rolling" && trajectory.trajectory.kind !== "timed" &&
      trajectory.trajectory.legs.every((leg) => leg.kind === "straight")) {
    const start: number = knots[0]!;
    const end: number = knots.at(-1)!;
    const nodes: readonly INode[] = [];
    return {
      trajectory,
      start,
      end,
      straight: true,
      pieces: [],
      sample(
        t: number,
        state?: IAutoMovieMotionTrajectory.IState,
      ): IVehicleRollSample {
        const clamped: number = Math.min(end, Math.max(start, t));
        const { distance, progress } = state ?? trajectory.at(clamped);
        return {
          piece: 0,
          distance,
          progress,
          terminal: clamped === end,
          half: (clamped - start) / 2,
          nodes,
        };
      },
    };
  }
  const edges: number[] = sampleVehicleRollGrid(knots);
  const start: number = edges[0]!;
  const end: number = edges.at(-1)!;
  function sampleNodes(
    from: number,
    to: number,
    half: number,
  ): readonly INode[] {
    if (to <= from) return [];
    const middle: number = (from + to) / 2;
    return GAUSS.map(([node, weight]: readonly [number, number]): INode => {
      const { distance, curvature, grade, reverse, speed } = trajectory.at(
        middle + half * node,
      );
      return { state: { distance, curvature, grade, reverse, speed }, weight };
    });
  }
  const pieces: IPiece[] = [];
  // Like Godot Curve3D::_bake, bind the common curve reads to the sample
  // grid. Every wheel and both its roll tracks reuse these exact states.
  for (let i: number = 1; i < edges.length; ++i) {
    const from: number = edges[i - 1]!;
    const to: number = edges[i]!;
    const half: number = (to - from) / 2;
    pieces.push({ start: from, half, nodes: sampleNodes(from, to, half) });
  }
  const firstAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      pieces.length,
      (index: number): number => pieces[index]!.start,
    );
  return {
    straight: false,
    trajectory,
    start,
    end,
    pieces,
    sample(
      t: number,
      state?: IAutoMovieMotionTrajectory.IState,
    ): IVehicleRollSample {
      const clamped: number = Math.min(end, Math.max(start, t));
      const index: number = firstAfter(clamped) - 1;
      const piece: IPiece = pieces[index]!;
      const { distance, progress } = state ?? trajectory.at(clamped);
      const half: number = (clamped - piece.start) / 2;
      const terminal: boolean = clamped === end;
      return {
        piece: index,
        distance,
        progress,
        terminal,
        half,
        nodes: terminal ? piece.nodes : sampleNodes(piece.start, clamped, half),
      };
    },
  };
}
