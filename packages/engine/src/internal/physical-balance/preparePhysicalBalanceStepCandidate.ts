import type { IAutoMovieFootfallPattern, IAutoMoviePhysicalSupportPatch, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { PHYSICAL_BALANCE_MAXIMUM_PASSES } from "./PHYSICAL_BALANCE_MAXIMUM_PASSES";
import { PHYSICAL_BALANCE_SETTLED_DISTANCE } from "./PHYSICAL_BALANCE_SETTLED_DISTANCE";
import type { IPhysicalBalanceStepCandidate } from "./IPhysicalBalanceStepCandidate";
import { searchPhysicalBalanceStep } from "./searchPhysicalBalanceStep";
import { add, dot } from "../vectors/vector3";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { preparePhysicalBalanceDiverge } from "./preparePhysicalBalanceDiverge";
import { preparePhysicalBalanceExcess } from "./preparePhysicalBalanceExcess";
import { preparePhysicalBalanceHeld } from "./preparePhysicalBalanceHeld";
import { preparePhysicalBalanceSwing } from "./preparePhysicalBalanceSwing";
import { preparePhysicalBalanceUntil } from "./preparePhysicalBalanceUntil";
import { scale as scaleVector3 } from "../vectors/vector3";

/** Prepare a limb's constrained landing and check whether the new support can capture. */

export function preparePhysicalBalanceStepCandidate(
  scope: AutoMovieEnginePhysicalBalance.IAssessment,
  limbOf: (bone: string) => IAutoMovieFootfallPattern.ILimb | undefined,
): (support: IAutoMoviePhysicalSupportPatch) => IPhysicalBalanceStepCandidate[] {
  const {
    input,
    capturePoint,
    omega,
    timing,
    centroid,
    direction,
    denominator,
  }: AutoMovieEnginePhysicalBalance.IAssessment = scope;
  const held = preparePhysicalBalanceHeld(scope);
  const swing = preparePhysicalBalanceSwing(scope);
  const until = preparePhysicalBalanceUntil(scope);
  // The body's own axes: its heading and its side (the root's yaw), so a
  // diagonal step does not turn the side the limb must keep.
  const facing: IAutoMovieVector3 = input.heading ?? direction;
  const length2: number = Math.hypot(facing.x, facing.z);
  const forward: IAutoMovieVector3 =
    length2 > 0
      ? { x: facing.x / length2, y: 0, z: facing.z / length2 }
      : { x: 0, y: 0, z: 1 };
  const side: IAutoMovieVector3 = { x: -forward.z, y: 0, z: forward.x };
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (support) => {
    const limb: IAutoMovieFootfallPattern.ILimb | undefined =
      limbOf(support.bone);
    if (!limb || input.unavailable.includes(support.bone)) return [];
    const offset: IAutoMovieVector3 = {
      x: support.position.x - centroid.x,
      y: 0,
      z: support.position.z - centroid.z,
    };
    const along: number =
      denominator > 0
        ? dot(offset, direction) / denominator
        : 0;
    // The remaining supports hold the centre of pressure on their
    // shrunken outline, at its point nearest the capture point, while this
    // limb swings; the capture point diverges from it by e^(omega t) (Hof
    // et al. 2005, Eq. 3). The step's place and time are chosen together,
    // the earliest the leg can land: the time from the distance, the
    // distance from where the capture point will be then, until the two
    // agree (Khadiv et al. 2017, Section III-B). A step that stops the body
    // puts the foot's centre on that capture point, clamped to the reach.
    // The step keeps the swinging limb on its own side of the remaining
    // supports, at least as wide as it stands, so no limb crosses over
    // (Pratt et al., M2V2, Section IX-G; Khadiv et al. 2017, Appendix B),
    // and reaches forward until the capture point lies inside the new
    // support: capture is the capture point inside it, not under the
    // foot (Pratt et al., M2V2, Section VII-E1).
    const otherSupports = input.supports.filter((other) => other !== support);
    const rest: IAutoMovieVector3[] = otherSupports
      .flatMap(
        (other: (typeof input.supports)[number]): IAutoMovieVector3[] =>
          other.points,
      );
    const holding: IAutoMovieVector3[] = held(hullOf(rest));
    const stance: IAutoMovieVector3 = scaleVector3(
      otherSupports
        .reduce(
          (sum: IAutoMovieVector3, other: (typeof input.supports)[number]) =>
            add(sum, other.position),
          { x: 0, y: 0, z: 0 },
        ),
      1 / Math.max(1, input.supports.length - 1),
    );
    function across(p: IAutoMovieVector3): number {
      return (p.x - stance.x) * side.x + (p.z - stance.z) * side.z;
    }
    const width: number = across(support.position);
    const sign: number = width < 0 ? -1 : 1;
    // The new support with this limb's patch moved to a target.
    function after(target: IAutoMovieVector3): IAutoMovieVector3[] {
      return held(
        hullOf([
          ...rest,
          ...support.points.map(
            (p: IAutoMovieVector3): IAutoMovieVector3 => ({
              x: p.x - support.position.x + target.x,
              y: p.y,
              z: p.z - support.position.z + target.z,
            }),
          ),
        ]),
      );
    }
    const stillExcess = preparePhysicalBalanceExcess(
      after(support.position),
    );
    const diverge = preparePhysicalBalanceDiverge(
      capturePoint,
      holding,
    );
    // The step puts the foot's middle on the capture point at landing,
    // the limb kept on its own side so it never crosses over: stopping
    // puts the centre of pressure on the capture point (Koolen et al.,
    // Section II-G), and the capture point then lies inside the new
    // support by the foot's own margin rather than on its edge (Pratt et
    // al., M2V2, Sections VII-C2, VII-E1 and IX-G). Out of reach, or when
    // the side clamp leaves the capture point outside, the shortest step
    // that still captures, forward, backward or aside.
    function keep(p: IAutoMovieVector3): IAutoMovieVector3 {
      const lateral: number = across(p);
      const fixed: number = sign * Math.max(sign * lateral, Math.abs(width));
      return {
        x: p.x + side.x * (fixed - lateral),
        y: p.y,
        z: p.z + side.z * (fixed - lateral),
      };
    }
    function place(xi: IAutoMovieVector3): IAutoMovieVector3 {
      if (stillExcess(xi) <= 0) return { ...support.position };
      // Toward the capture point as seen on the limb's own side, so the
      // reach is not spent on a crossing the side clamp would undo.
      const aim: IAutoMovieVector3 = keep(xi);
      const gap: number = Math.hypot(
        aim.x - support.position.x,
        aim.z - support.position.z,
      );
      const aimed: IAutoMovieVector3 = { ...aim, y: support.position.y };
      if (gap <= input.maximumStep && preparePhysicalBalanceExcess(after(aimed))(xi) <= 0)
        return aimed;
      const toward: IAutoMovieVector3 =
        gap > 0
          ? {
              x: (aim.x - support.position.x) / gap,
              y: 0,
              z: (aim.z - support.position.z) / gap,
            }
          : forward;
      function step(d: number): IAutoMovieVector3 {
        return keep({
          x: support.position.x + toward.x * d,
          y: support.position.y,
          z: support.position.z + toward.z * d,
        });
      }
      return searchPhysicalBalanceStep(input.maximumStep, step, after, xi);
    }
    let distance: number = Math.min(
      input.maximumStep,
      Math.hypot(
        capturePoint.x - support.position.x,
        capturePoint.z - support.position.z,
      ),
    );
    let target: IAutoMovieVector3 = { ...capturePoint };
    let landing: IAutoMovieVector3 = { ...capturePoint };
    let length: number = 0;
    for (let pass: number = 0; pass < PHYSICAL_BALANCE_MAXIMUM_PASSES; pass++) {
      const before: IAutoMovieVector3 = target;
      landing = diverge(omega * until(distance));
      const placed: IAutoMovieVector3 = place(landing);
      const travel: IAutoMovieVector3 = {
        x: placed.x - support.position.x,
        y: 0,
        z: placed.z - support.position.z,
      };
      length = Math.hypot(travel.x, travel.z);
      distance = Math.min(length, input.maximumStep);
      const scale: number = length > 0 ? distance / length : 0;
      target = {
        x: support.position.x + travel.x * scale,
        y: landing.y,
        z: support.position.z + travel.z * scale,
      };
      if (Math.hypot(target.x - before.x, target.z - before.z) <= PHYSICAL_BALANCE_SETTLED_DISTANCE)
        break;
    }
    // One-step capture with finite feet (Koolen et al., Eq. 25): this
    // limb's step, clamped to the reach, leaves the capture point at its
    // landing inside the new support. A step is asked for either way, and
    // the body steps again or falls by its physics (Khadiv et al. 2017,
    // Section III-B: viability is soft). Without a step time only a step
    // within reach captures.
    const violation: number = preparePhysicalBalanceExcess(after(target))(
      landing,
    );
    const viable: boolean = violation <= PHYSICAL_BALANCE_SETTLED_DISTANCE;
    if (!timing && !viable) return [];
    // A limb whose remaining supports already hold the commanded centre
    // of pressure gives up its load at once; another first has the
    // centre of pressure moved off it (Pratt et al., M2V2, Section
    // VII-A: the leg is unloaded before it swings).
    const unloadable: boolean =
      input.pressure !== undefined &&
      holding.length >= 3 &&
      preparePhysicalBalanceExcess(holding)(input.pressure) <= 0;
    return [
      {
        support,
        phase: limb.phase,
        distance,
        lead: along,
        target,
        viable,
        violation,
        unloadable,
        seconds: swing(distance),
      },
    ];
  };
}
