import { AutoMovieCoreBoneNames } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { prepareGripClosure } from "../human-contact-windows/human-performance-hold/prepareGripClosure";
import { prepareHolder as humanPerformanceHoldPrepareHolder } from "../human-contact-windows/human-performance-hold/prepareHolder";
import { prepareMount as humanPerformanceHoldPrepareMount } from "../human-contact-windows/human-performance-hold/prepareMount";
import { prepareWearer as humanPerformanceHoldPrepareWearer } from "../human-contact-windows/human-performance-hold/prepareWearer";
import { prepareReadHumanGrips } from "../human-contact-windows/prepareReadHumanGrips";
import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "../material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type {
  IHumanPerformancePropMaterialReader,
} from "../material-contact/site/IHumanPerformancePropMaterialReader";
import type { IHumanPerformancePropSnapshot } from "../material-contact/site/IHumanPerformancePropSnapshot";
import {
  prepareHumanObjectState,
} from "../object-articulation/prepareHumanObjectState";
import { prepareHumanPropSite } from "../object-articulation/prepareHumanPropSite";
import { prepareHumanPropSites } from "../object-articulation/prepareHumanPropSites";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import {
  prepareHumanPerformancePropSnapshot,
} from "../performance-state/prepareHumanPerformancePropSnapshot";
import { HUMAN_PERFORMANCE_PROP_FLIGHT } from "../prop-flight/HUMAN_PERFORMANCE_PROP_FLIGHT";
import type { IHumanPerformancePropFlightReader } from "../prop-flight/IHumanPerformancePropFlightReader";
import type { IApproach as IHumanPropCatchHandsApproach } from "../prop-interception/human-prop-catch-hands/IApproach";
import { prepareActive as humanPropFlightPrepareActive } from "./human-prop-flight/prepareActive";
import { prepareApproach } from "./human-prop-flight/prepareApproach";
import { prepareOwnership } from "./human-prop-flight/prepareOwnership";
import {
  prepareHumanPerformanceProp,
} from "./prepareHumanPerformanceProp";
import { prepareHumanPerformanceRest } from "./prepareHumanPerformanceRest";
import { preparePlaceDemandedHumanPerformer } from "./preparePlaceDemandedHumanPerformer";
import { refuseHumanMissing } from "./refuseHumanMissing";

/**
 * The reader of a prop a placed action's context gives
 * (`IAutoMovieMotionHumanActionContext.prop`): the prop, its displayed frame at
 * a film second (a prop this performer carries is read on the pose the action
 * is laid on, never through its own posture: over a carrier, on the carrier;
 * otherwise, for a prop it entered with, on the actions placed before it until
 * another performer takes it), its posed material, launch, flight approach,
 * mount, holder and articulation state.
 * Parameter self: The resolving performance.
 * Parameter own: The placed action's performer.
 * Parameter laid: Over a carrier, the performer's displayed bones at a film
 * second as the overlay is laid on them: the carrier and the overlays placed
 * before it, without it and those after it; none for any other action.
 * Parameter named: The parameter an id was named through, for a refusal.
 * Parameter entry: The holds and instant at the incoming side of the cut.
 * Parameter prepareEntered: The bones before this action moves its own hands.
 * Parameter laidOn: For an action laid on no carrier, the performer's
 * displayed bones as its placement found them, once the film holds the action
 * (`prepareLaidOnBones`); none for an overlay.
 * Parameter catching: The flying prop the action declares it takes and its
 * hands (`IAutoMovieMotionHumanPlaying.catching`); none when it takes none.
 * Returns: The reader by prop.
 * When no prop has the subject.
 */
export function HumanPerformancePlaceProp(
  self: IHumanPerformanceState,
  own: string,
  laid:
    | ((
        requested?: readonly AutoMovieHumanoidBone[],
      ) => (t: number) => IAutoMovieResolvedBones)
    | undefined,
  named: (id: string, otherwise: string) => string,
  entry: IAutoMovieMotionHumanEntryState,
  prepareEntered: (
    requested: readonly AutoMovieHumanoidBone[],
  ) => () => IAutoMovieResolvedBones,
  laidOn:
    | (() =>
        | ((
            requested: readonly AutoMovieHumanoidBone[],
          ) => (t: number) => IAutoMovieResolvedBones)
        | undefined)
    | undefined,
  catching?: IAutoMovieMotionHumanPlaying.ICatching,
): (subject: string) => IHumanPerformancePropMaterialReader {
  const entered: (() => IAutoMovieResolvedBones)[] = [];
  const demands: ((t: number) => IAutoMovieResolvedBones)[] = [];
  const beneath: ((t: number) => IAutoMovieResolvedBones)[] = [];
  function bones(index: number, t: number): IAutoMovieResolvedBones {
    const read = (demands[index] ??= laid!([AutoMovieCoreBoneNames[index]!]));
    return read(t);
  }
  return (subject: string): IHumanPerformancePropMaterialReader &
    IHumanPerformancePropFlightReader => {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    if (state === undefined)
      throw refuseHumanMissing(
        "prop",
        subject,
        self.props.map(({ prop }): string => prop.subject),
        named(subject, "prop"),
      );
    const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
    const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(self, subject);
    const wearerAt: ReturnType<typeof humanPerformanceHoldPrepareWearer> =
      humanPerformanceHoldPrepareWearer(self, subject);
    const grips: ReturnType<typeof prepareReadHumanGrips> =
      prepareReadHumanGrips(self, subject);
    // On re-preparation the displayed pose from the entry on already includes
    // this action. A prop that entered with the performer, in a hand or worn,
    // must be read on the incoming wrist at the entry and on the actions this
    // one is laid on after it, just as it was during the initial placement,
    // until another performer's grip takes it after the entry. The
    // performer's own grips, holds and wears from the entry on are the
    // action's own, which carry the prop on the posture it is solving.
    const held: boolean = entry.holds.left === subject ||
      entry.holds.right === subject;
    let worn: boolean | undefined;
    function before(index: number): IAutoMovieResolvedBones {
      const read: () => IAutoMovieResolvedBones =
        entered[index] ??= prepareEntered([AutoMovieCoreBoneNames[index]!]);
      return read();
    }
    function placed(
      t: number,
    ): IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined {
      if (t < entry.time) return undefined;
      if (!held && !(worn ??= wearerAt(entry.time)?.subject === own))
        return undefined;
      const prepare: ReturnType<NonNullable<typeof laidOn>> = laidOn?.();
      if (prepare === undefined) return undefined;
      for (const grip of grips())
        if (grip.subject !== own && grip.start >= entry.time && grip.start <= t)
          return undefined;
      return {
        subject: own,
        bones: (index: number): IAutoMovieResolvedBones =>
          (beneath[index] ??= prepare([AutoMovieCoreBoneNames[index]!]))(t),
      };
    }
    const frame: (t: number) => IAutoMovieRigidTransform = (
      t: number,
    ): IAutoMovieRigidTransform =>
      displayed(
        t,
        laid !== undefined
          ? {
              subject: own,
              bones: (bone: number): IAutoMovieResolvedBones => bones(bone, t),
            }
          : held && t === entry.time
            ? { subject: own, bones: before }
            : placed(t),
      );
    const travels: (t: number) => Readonly<Record<string, number>> =
      prepareHumanObjectState(self, prop);
    const active: ReturnType<typeof humanPropFlightPrepareActive> =
      humanPropFlightPrepareActive(self, subject);

    // The interception places its own catching hands. Its approaching ball
    // leaves them out of the colliders from launch through interception.
    const caught: readonly AutoMovieHumanSide[] =
      catching?.prop === subject ? catching.hands : [];
    const approach: ReturnType<typeof prepareApproach> = prepareApproach(
      self,
      state,
    );
    function flightApproach(
      t: number,
      before: number,
    ): ReturnType<typeof approach> {
      // A sweep reads placed colliders. While placing an interception, put
      // pending paths through its horizon on the same clock before the sweep.
      // The action being solved and a partner waiting on it keep their placed
      // poses under the schedule's existing cycle rule.
      const warnings: IAutoMovieMotionError[] = [];
      const errors: IAutoMovieMotionError[] = [];
      if (self.demand !== undefined && state!.flying === undefined)
        for (const actor of self.people)
          if (actor.performer.subject !== own) {
            const placed: ReturnType<ReturnType<typeof preparePlaceDemandedHumanPerformer>> = preparePlaceDemandedHumanPerformer(
              self,
              actor,
              actor.performer.subject,
              (): string => named(subject, "prop"),
            )(t, self.meeting?.(actor.performer.subject) !== undefined);
            warnings.push(...(placed.warnings ?? []));
            if (!placed.success) errors.push(...placed.errors);
          }
      if (errors.length !== 0) return {
        success: false, value: null, errors, ...(warnings.length === 0 ? {} : { warnings }),
      };
      if (caught.length === 0)
        return withContactWarnings(approach(t, before), { warnings });
      return withContactWarnings(
        approach(
          t,
          before,
          caught.map(
            (side: AutoMovieHumanSide): IHumanPropCatchHandsApproach => ({
              subject: own,
              side,
              start: -Infinity,
              end: t,
            }),
          ),
        ),
        { warnings },
      );
    }
    const snapshot: (t: number) => IHumanPerformancePropSnapshot =
      prepareHumanPerformancePropSnapshot(prop, frame, (t) => state.travel(t));
    // Each reader prepares a site once, in its own preparation.
    function prepareSite(id: string): ReturnType<typeof prepareHumanPropSite> {
      return prepareHumanPropSite(state!, frame, id);
    }
    return {
      prop,
      frame,
      snapshot: (t: number): IAutoMovieMotionHumanPropReader.ISnapshot => {
        const { frame, posed, diagnostics } = snapshot(t);
        return { frame, posed, ...(diagnostics === undefined ? {} : { diagnostics }) };
      },
      [HUMAN_PERFORMANCE_PROP_MATERIAL]: {
        fixed: prop.poseAt === undefined && prop.articulate === undefined,
        snapshot,
        prepareSite,
      },
      prepareSite,
      prepareSites: (
        ids: readonly string[],
      ): ReturnType<typeof prepareHumanPropSites> =>
        prepareHumanPropSites(state, frame, ids),
      restsThrough: prepareHumanPerformanceRest(self, subject),
      launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
        active(t)?.published,
      [HUMAN_PERFORMANCE_PROP_FLIGHT]: () =>
        prepareOwnership(self, state),
      flightApproach,
      mountAt: humanPerformanceHoldPrepareMount(self, subject),
      holderAt: humanPerformanceHoldPrepareHolder(self, subject),
      gripClosesAt: prepareGripClosure(self, subject),
      wearerAt,
      state: travels,
    };
  };
}
