import { AutoMovieCoreKinematics, AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanMountRiderClosed } from "../../rider-placement/mount-transfers/prepareHumanMountRiderClosed";
import { prepareHumanMountRiderGrip } from "../../rider-placement/mount-transfers/prepareHumanMountRiderGrip";
import { refuse } from "./HumanAidWalk-operations/refuse";
import type { IHumanAidWalkGripHand } from "./IHumanAidWalkGripHand";
import type { IHumanAidWalkGripStation } from "./IHumanAidWalkGripStation";
import { GRIP_GAP } from "./humanAidWalkGripFit-operations/GRIP_GAP";
import type { IChoice } from "./humanAidWalkGripFit-operations/IChoice";
import type { IWalk } from "./humanAidWalkGripFit-operations/IWalk";
import type { ShapeDistance } from "./humanAidWalkGripFit-operations/ShapeDistance";
import { prepareHumanAidWalkGripPalm } from "./prepareHumanAidWalkGripPalm";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";

/**
 * Select a sustainable approach and close the fingers over the model solid.
 */
export function humanAidWalkGripFit(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  subject: string,
  shapes: readonly IAutoMoviePhysicalShape[],
  affordances: readonly IAutoMovieAffordance[],
  start: IAutoMovieRigidTransform,
  kind: IAutoMovieMotionHumanAidWalk["kind"],
  sides: readonly AutoMovieHumanSide[],
  stations: readonly IHumanAidWalkGripStation[],
): IAutoMovieResult<readonly IHumanAidWalkGripHand[], IAutoMovieMotionError, null> {
  const walker: boolean = kind === "walker";
  const hands: IHumanAidWalkGripHand[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const side of sides) {
    const id: string = walker ? `${side}Grip` : "grip";
    const affordance: IAutoMovieAffordance | undefined = affordances.find(
      (value: IAutoMovieAffordance): boolean =>
        value.id === id && value.kind === "handle",
    );
    if (affordance === undefined)
      return withContactWarnings(refuse("prop", subject, `the placed aid does not declare ${id}`), { warnings });
    const length: number = affordance.length ?? 0;
    // Keep half a hand on each side of the centre. A short or unmeasured
    // handle has no sliding freedom. The forearm cuff limits crutch roll.
    const travel: number = (length - body.measure.handBreadth) / 2;
    const offsets: readonly number[] = travel > 0
      ? [0, -1, 1, -2, 2, -3, 3].map((step): number => (step * travel) / 3)
      : [0];
    const angles: readonly number[] = kind !== "crutch"
      ? [0, -15, 15, -30, 30, -45, 45, -60, 60, -75, 75, -90, 90]
      : [0];
    const palm: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[side === "left" ? "palmLeft" : "palmRight"];
    // Use the same measured palm surface for placement and rod clearance.
    const measured: IAutoMovieMotionHumanHand.IFrame =
      humanHandPrepareOffset(body, side, "palm")();
    const center: IAutoMovieVector3 = prepareHumanAidWalkGripTarget(affordance, 0, 0)(
      start,
    ).point;
    const solid: IAutoMoviePhysicalShape | undefined = shapes.reduce<
      IAutoMoviePhysicalShape | undefined
    >(
      (best, shape): IAutoMoviePhysicalShape =>
        best === undefined ||
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(start)(center, center) <
          AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(best)(start)(center, center)
          ? shape
          : best,
      undefined,
    );
    if (solid === undefined)
      return withContactWarnings(refuse(id, subject, "the grip has no physical rod"), { warnings });
    const placePalm: ReturnType<typeof prepareHumanAidWalkGripPalm> = prepareHumanAidWalkGripPalm(
      body,
      side,
    );
    const hold: ReturnType<typeof prepareHumanMountRiderGrip> =
      prepareHumanMountRiderGrip(body, side);
    const palmPoint: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    > =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(palm);
    const prepareDistance: ShapeDistance =
      AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(solid);
    const walk: readonly IWalk[] = stations.map(
      (station: IHumanAidWalkGripStation): IWalk => ({
        station,
        distance: prepareDistance(station.frame),
      }),
    );
    // Keep the admitted approach whose worst station misses least, not the
    // first admitted: an approach that only just stays within `GRIP_GAP`
    // shows the palm off the rod wherever the walk is hardest. Until one is
    // admitted a candidate stops at `GRIP_GAP`, so a refusal still reports
    // the least of the partial misses; after, it stops at the best so far.
    let best: (IChoice & { warnings: readonly IAutoMovieMotionError[] }) | undefined;
    let rejected: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
    let miss: number = Infinity;
    let critical = 0;
    for (const offset of offsets)
      candidate: for (const angle of angles) {
        const findings: IAutoMovieMotionError[] = [];
        const limit: number = best?.worst ?? GRIP_GAP;
        let worst: number = 0;
        const grip = prepareHumanAidWalkGripTarget(
          affordance,
          offset,
          angle,
          measured,
          side,
        );
        // Keep refusal evidence in author order until one grip qualifies.
        // Then the last limiting station can eliminate another candidate
        // alone. A surviving grip still visits every station once, and
        // emits warnings in the original order.
        const first = best === undefined ? 0 : critical;
        let delayed: readonly IAutoMovieMotionError[] = [];
        for (let k = 0; k < walk.length; k++) {
          const index = k === 0 ? first : k <= first ? k - 1 : k;
          const { station, distance } = walk[index]!;
          const wrist = placePalm(
            station.body,
            hold(station.body, grip(station.frame)),
          );
          if (!wrist.success) {
            critical = index;
            rejected ??= withContactWarnings(wrist, { warnings: findings });
            continue candidate;
          }
          if (k === 0 && first !== 0) delayed = wrist.warnings ?? [];
          else findings.push(...(wrist.warnings ?? []));
          if (k === first) findings.push(...delayed);
          const contact = palmPoint(wrist.value);
          const gap = Math.abs(distance(contact, contact));
          if (gap > worst) critical = index;
          worst = Math.max(worst, gap);
          if (worst > limit) break;
        }
        if (worst > limit) miss = Math.min(miss, worst);
        else if (best === undefined || worst < best.worst)
          best = { offset, angle, worst, warnings: findings };
      }
    if (best === undefined) {
      if (miss === Infinity && rejected !== undefined) {
        const unavailable: ReturnType<typeof refuse> = refuse(
          id,
          subject,
          "no approach fits the wrist at every station",
        );
        return withContactWarnings(
          {
            ...unavailable,
            errors: [...unavailable.errors, ...rejected.errors],
          },
          { warnings },
          rejected,
        );
      }
      return withContactWarnings(
        refuse(
          id,
          miss,
          `the modeled grips miss by at least ${(miss * 1000).toFixed(1)} mm`,
        ),
        { warnings },
      );
    }
    warnings.push(...best.warnings);
    hands.push({
      side,
      affordance,
      offset: best.offset,
      angle: best.angle,
      palm: measured,
      digits: prepareHumanMountRiderClosed(
        body,
        side,
        shapes,
      )(
        entry,
        prepareHumanAidWalkGripTarget(affordance, best.offset, best.angle, measured, side)(start),
        start,
      ),
    });
  }
  return withContactWarnings({ success: true, value: hands }, { warnings });
}
