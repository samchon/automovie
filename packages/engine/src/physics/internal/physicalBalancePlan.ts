import type {
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "../AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalSupportSpanContacts,
} from "../AutoMovieEnginePhysicalSupportSpanContacts";
import { physicalAuthoredCapture } from "./physicalAuthoredCapture";

export function physicalBalancePlanImplementation(
  input: AutoMovieEnginePhysicalBalance.IPlanInput,
): AutoMovieEnginePhysicalBalance.IPlanResult {
  const { sense, stance } = input;
  const state: IAutoMoviePhysicalRecoveryState = { ...input.state };
  const omega: number =
    state.omega ?? AutoMovieEnginePhysicalBalance.planOmega(sense, state);
  state.omega = omega;
  state.desired = physicalAuthoredCapture(sense, state, omega);
  const capture: IAutoMovieVector3 = {
    x: sense.center.x + sense.velocity.x / omega,
    y: stance.plane,
    z: sense.center.z + sense.velocity.z / omega,
  };
  const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalSupportSpanContacts.hull(
    stance.planted.map(
      (patch: IAutoMoviePhysicalSupportPatch): AutoMovieEnginePhysicalSupportSpanContacts.IContact => ({
        bone: patch.bone,
        points: patch.points.map((p: IAutoMovieVector3) => ({
          x: p.x,
          z: p.z,
        })),
      }),
    ),
  );
  const point: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.local(AutoMovieEnginePhysicalSupportSpanContacts.WORLD, capture);
  const outside: number =
    hull.length === 0
      ? Infinity
      : Math.max(0, AutoMovieEnginePhysicalPlanarPolygon.signedDistance(hull, point));
  // Back over its planted support, the body has recovered: the supported
  // state clears the outside clock and a failed landing, as the push
  // recovery's double-support update does when the capture point is inside
  // (`AutoMovieEnginePhysicalPushRecovery.doubleSupport` l.137-183).
  if (hull.length > 0 && outside === 0) {
    delete state.outsideSince;
    delete state.failedLanding;
  }
  state.last = state.failedLanding ? "unrecoverable" : "supported";
  const assessment: IAutoMoviePhysicalBalance.IResult = {
    state: state.last,
    capturePoint: capture,
    polygon: hull.map((p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): IAutoMovieVector3 => {
      const at: { x: number; z: number } = AutoMovieEnginePhysicalPlanarPolygon.world(AutoMovieEnginePhysicalSupportSpanContacts.WORLD, p);
      return { x: at.x, y: stance.plane, z: at.z };
    }),
    outside,
  };
  input.trace?.push({
    kind: "assess",
    seconds: sense.seconds,
    capture: { x: capture.x, z: capture.z },
    spin: { x: 0, z: 0 },
    outside,
    past: false,
    state: state.last,
    ...(state.outsideSince !== undefined ? { since: state.outsideSince } : {}),
    tipping: false,
    tilt: stance.tilt,
  });
  return {
    state,
    goals: {} as Record<string, IAutoMovieVector3>,
    assessment,
  };
}
