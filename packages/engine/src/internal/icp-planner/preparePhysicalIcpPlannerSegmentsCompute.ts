import type { AutoMovieEnginePhysicalIcpPlannerSegments } from "../../physics/AutoMovieEnginePhysicalIcpPlannerSegments";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { blendPhysicalIcpPlannerTools } from "./blendPhysicalIcpPlannerTools";
import { carryPhysicalIcpPlannerSegments } from "./carryPhysicalIcpPlannerSegments";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "./preparePhysicalIcpPlannerToolsCapturePoint";
import { preparePhysicalIcpPlannerToolsCubic } from "./preparePhysicalIcpPlannerToolsCubic";

export function preparePhysicalIcpPlannerSegmentsCompute(
  segments: AutoMovieEnginePhysicalIcpPlannerSegments.ISegments,
): (
  t: number,
  sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const { omega, total, startOfSpline, endOfSpline }: AutoMovieEnginePhysicalIcpPlannerSegments.ISegments = segments;
  const brief: boolean = total <= 1.0e-7;
  const w: AutoMovieEnginePhysicalIcpPlannerSegments.ICopies<AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IState> = segments.world;
  const entry: (
    t: number,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
    preparePhysicalIcpPlannerToolsCapturePoint(
      omega,
      w.initialIcp,
      w.initialCmp,
    );
  const exit: (
    t: number,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
    preparePhysicalIcpPlannerToolsCapturePoint(
      omega,
      w.end.position,
      w.finalCmp,
    );
  const startRatio: number = startOfSpline / total;
  const endRatio: number = endOfSpline / total;
  const duration: number = endOfSpline - startOfSpline;
  return (
    t: number,
    sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  ): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
    const clamped: number = Math.min(Math.max(t, 0.0), total);
    const ratio: number = brief ? 1.0 : clamped / total;
    const s: AutoMovieEnginePhysicalIcpPlannerSegments.ICopies<AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IState> = carryPhysicalIcpPlannerSegments(
      segments.sole,
      sole,
    );
    if (clamped < startOfSpline)
      return blendPhysicalIcpPlannerTools(
        preparePhysicalIcpPlannerToolsCapturePoint(omega, s.initialIcp, s.initialCmp)(clamped),
        entry(clamped),
        ratio,
      );
    if (clamped >= endOfSpline) {
      const after: number = clamped - endOfSpline;
      return blendPhysicalIcpPlannerTools(
        preparePhysicalIcpPlannerToolsCapturePoint(omega, s.end.position, s.finalCmp)(
          after,
        ),
        exit(after),
        ratio,
      );
    }
    const from: AutoMovieEnginePhysicalIcpPlannerTools.IState = blendPhysicalIcpPlannerTools(
      s.start,
      w.start,
      startRatio,
    );
    const to: AutoMovieEnginePhysicalIcpPlannerTools.IState = blendPhysicalIcpPlannerTools(
      s.end,
      w.end,
      endRatio,
    );
    return preparePhysicalIcpPlannerToolsCubic({
      duration,
      initial: from.position,
      initialVelocity: from.velocity,
      final: to.position,
      finalVelocity: to.velocity,
    })(clamped - startOfSpline);
  };
}
