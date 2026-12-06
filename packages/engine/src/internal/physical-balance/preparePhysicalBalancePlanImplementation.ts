import type {
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { preparePhysicalAuthoredCapture } from "./preparePhysicalAuthoredCapture";
import { preparePhysicalBalancePlanOmega } from "./preparePhysicalBalancePlanOmega";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonSignedDistance } from "../planar-polygon/preparePlanarPolygonSignedDistance";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "../physical-support/PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";

export function preparePhysicalBalancePlanImplementation(
  profile: AutoMovieEnginePhysicalBalance.IPlanSense["profile"],
  trace: AutoMovieEnginePhysicalBalance.IPlanInput["trace"],
): (
  input: Omit<AutoMovieEnginePhysicalBalance.IPlanInput, "trace">,
) => AutoMovieEnginePhysicalBalance.IPlanResult {
  const omegaOf = preparePhysicalBalancePlanOmega(profile);
  const captureOf = preparePhysicalAuthoredCapture(
    profile,
  );
  const local = preparePlanarPolygonLocal(
    PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD,
  );
  const world = preparePlanarPolygonWorld(
    PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD,
  );
  return (
    input: Omit<AutoMovieEnginePhysicalBalance.IPlanInput, "trace">,
  ): AutoMovieEnginePhysicalBalance.IPlanResult => {
    const { sense, stance } = input;
    const omega: number =
    input.state.omega ??
    omegaOf(sense, { ...input.state });
    const tuned: IAutoMoviePhysicalRecoveryState = { ...input.state, omega };
    const desired: IAutoMoviePhysicalRecoveryState["desired"] =
    captureOf(sense, tuned, omega);
    const capture: IAutoMovieVector3 = {
      x: sense.center.x + sense.velocity.x / omega,
      y: stance.plane,
      z: sense.center.z + sense.velocity.z / omega,
    };
    const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = hullPhysicalSupportSpanContacts(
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
    const point: AutoMovieEnginePhysicalPlanarPolygon.IPoint = local(capture);
    const outside: number =
    hull.length === 0
      ? Infinity
      : Math.max(
          0,
          preparePlanarPolygonSignedDistance(hull)(
            point,
          ),
        );
  // Back over its planted support, the body has recovered: the supported
  // state clears the outside clock and a failed landing, as the push
  // recovery's double-support update does when the capture point is inside
  // (`AutoMovieEnginePhysicalPushRecovery.doubleSupport` l.137-183).
    const { outsideSince, failedLanding, ...settled } = tuned;
    const kept: IAutoMoviePhysicalRecoveryState =
    hull.length > 0 && outside === 0 ? settled : tuned;
    const last: "unrecoverable" | "supported" = kept.failedLanding
      ? "unrecoverable"
      : "supported";
    const state: IAutoMoviePhysicalRecoveryState = { ...kept, desired, last };
    const assessment: IAutoMoviePhysicalBalance.IResult = {
      state: last,
      capturePoint: capture,
      polygon: hull.map(
        (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): IAutoMovieVector3 => {
          const at: { x: number; z: number } = world(p);
          return { x: at.x, y: stance.plane, z: at.z };
        },
      ),
      outside,
    };
    trace?.push({
    kind: "assess",
    seconds: sense.time,
    capture: { x: capture.x, z: capture.z },
    spin: { x: 0, z: 0 },
    outside,
    past: false,
    state: last,
    ...(state.outsideSince !== undefined ? { since: state.outsideSince } : {}),
    tipping: false,
    tilt: stance.tilt,
  });
    return {
      state,
      goals: {} as Record<string, IAutoMovieVector3>,
      assessment,
    };
  };
}
