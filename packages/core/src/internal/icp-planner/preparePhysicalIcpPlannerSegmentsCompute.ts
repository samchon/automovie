import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerSegments } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerSegments";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { smoothstep } from "../unit-step/smoothstep";
import { blendPhysicalIcpPlannerTools } from "./blendPhysicalIcpPlannerTools";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "./preparePhysicalIcpPlannerToolsCapturePoint";
import { preparePhysicalIcpPlannerToolsCubic } from "./preparePhysicalIcpPlannerToolsCubic";

export function preparePhysicalIcpPlannerSegmentsCompute(
  segments: AutoMovieCorePhysicalIcpPlannerSegments.ISegments,
): (
  t: number,
  sole: AutoMovieCorePhysicalPlanarPolygon.IFrame,
) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const { omega, total, startOfSpline, endOfSpline }: AutoMovieCorePhysicalIcpPlannerSegments.ISegments = segments;
  const brief: boolean = total <= 1.0e-7;
  const w: AutoMovieCorePhysicalIcpPlannerSegments.ICopies<AutoMovieCorePhysicalIcpPlannerTools.IFloor, AutoMovieCorePhysicalIcpPlannerTools.IState> = segments.world;
  const local = segments.sole;
  const worldEntry = preparePhysicalIcpPlannerToolsCapturePoint(
    omega,
    w.initialIcp,
    w.initialCmp,
  );
  const worldExit = preparePhysicalIcpPlannerToolsCapturePoint(
    omega,
    w.end.position,
    w.finalCmp,
  );
  const localEntry = preparePhysicalIcpPlannerToolsCapturePoint(
    omega,
    onFloor(local.initialIcp),
    onFloor(local.initialCmp),
  );
  const localExit = preparePhysicalIcpPlannerToolsCapturePoint(
    omega,
    onFloor(local.end.position),
    onFloor(local.finalCmp),
  );
  const startRatio: number = startOfSpline / total;
  const endRatio: number = endOfSpline / total;
  const duration: number = endOfSpline - startOfSpline;
  const localStart: number = 1 - startRatio;
  const localEnd: number = 1 - endRatio;
  const drift: number = localEnd - localStart;
  const driftRate: number = (6 * drift) / duration;
  const worldSpline = preparePhysicalIcpPlannerToolsCubic({
    duration,
    initial: scale(w.start.position, startRatio),
    initialVelocity: scale(w.start.velocity, startRatio),
    final: scale(w.end.position, endRatio),
    finalVelocity: scale(w.end.velocity, endRatio),
  });
  const localSpline = preparePhysicalIcpPlannerToolsCubic({
    duration,
    initial: scale(onFloor(local.start.position), localStart),
    initialVelocity: scale(onFloor(local.start.velocity), localStart),
    final: scale(onFloor(local.end.position), localEnd),
    finalVelocity: scale(onFloor(local.end.velocity), localEnd),
  });
  return (
    t: number,
    sole: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  ): AutoMovieCorePhysicalIcpPlannerTools.IState => {
    const clamped: number = Math.min(Math.max(t, 0.0), total);
    const ratio: number = brief ? 1.0 : clamped / total;
    if (clamped < startOfSpline)
      return blendPhysicalIcpPlannerTools(
        carry(localEntry(clamped), sole, 1, 0),
        worldEntry(clamped),
        ratio,
      );
    if (clamped >= endOfSpline) {
      const after: number = clamped - endOfSpline;
      return blendPhysicalIcpPlannerTools(
        carry(localExit(after), sole, 1, 0),
        worldExit(after),
        ratio,
      );
    }
    const elapsed: number = clamped - startOfSpline;
    const u: number = elapsed / duration;
    // At a fixed sole, each end's origin is weighted by its blend. Its
    // Hermite transition contributes to both position and rate.
    const weight: number = localStart + drift * smoothstep(u);
    const rate: number = driftRate * u * (1 - u);
    const fromSole = carry(localSpline(elapsed), sole, weight, rate);
    const fromWorld = worldSpline(elapsed);
    return {
      position: {
        x: fromSole.position.x + fromWorld.position.x,
        z: fromSole.position.z + fromWorld.position.z,
      },
      velocity: {
        x: fromSole.velocity.x + fromWorld.velocity.x,
        z: fromSole.velocity.z + fromWorld.velocity.z,
      },
    };
  };
}

function onFloor(
  point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return { x: point.x, z: point.y };
}

function scale(
  point: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  weight: number,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor {
  return { x: point.x * weight, z: point.z * weight };
}

function carry(
  local: AutoMovieCorePhysicalIcpPlannerTools.IState,
  sole: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  weight: number,
  rate: number,
): AutoMovieCorePhysicalIcpPlannerTools.IState {
  const { forward, origin } = sole;
  return {
    position: {
      x: local.position.x * forward.x + local.position.z * forward.z + weight * origin.x,
      z: local.position.x * forward.z - local.position.z * forward.x + weight * origin.z,
    },
    velocity: {
      x: local.velocity.x * forward.x + local.velocity.z * forward.z + rate * origin.x,
      z: local.velocity.x * forward.z - local.velocity.z * forward.x + rate * origin.z,
    },
  };
}
