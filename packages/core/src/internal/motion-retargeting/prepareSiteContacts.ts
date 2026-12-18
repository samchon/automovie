import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetSiteContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieViolationWarningSink,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreRigidTransform } from "../../math/algebra/AutoMovieCoreRigidTransform";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { prepareResolveHumanoidSurfacePoint } from "../humanoid-surfaces/prepareResolveHumanoidSurfacePoint";
import { prepareSampleMotion } from "../keyframes/motion-sampling/prepareSampleMotion";
import { prepareWindowSampleTimes } from "../keyframes/motion-sampling/prepareWindowSampleTimes";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { preparePoseResolution } from "../kinematics/forward-kinematics/preparePoseResolution";
import { DEFAULT_FRAME_RATE } from "../production-clock/DEFAULT_FRAME_RATE";
import { CONTACT_RELEASE_FADE } from "./CONTACT_RELEASE_FADE";
import type { IContactAim } from "./IContactAim";
import type { IContactClip } from "./IContactClip";
import type { IContactRig } from "./IContactRig";
import type { IContactSite } from "./IContactSite";
import type { IContactStep } from "./IContactStep";
import type { IContactTally } from "./IContactTally";
import { NOOP_EPSILON } from "./NOOP_EPSILON";
import { contactSiteChain } from "./contactSiteChain";
import { createContactTally } from "./createContactTally";
import { prepareContactAim } from "./prepareContactAim";
import { prepareContactFit } from "./prepareContactFit";
import { prepareContactLimb } from "./prepareContactLimb";
import { refineContactPose } from "./refineContactPose";
import { roundContact } from "./roundContact";

/**
 * Hold a retargeted clip's declared sole and hand points on their supports.
 *
 * Every contact is first measured on the clip itself, at its keys, the output
 * frames and the contact's own bounds. Only a contact over its budget is
 * solved, at those same seconds. `prepareContactAim` names the source of the
 * lock. Keys away from the corrected spans stay the clip's own.
 *
 * @param rig The target rig.
 * @param props The admitted contacts.
 * @param collector The sink for budgets a limb cannot meet.
 * @returns The correction of one retargeted clip, with one report a contact.
 */
export function prepareSiteContacts(
  rig: IContactRig,
  props: IAutoMovieRetargetContactProps,
  collector: IAutoMovieViolationWarningSink,
): (motion: IAutoMovieMotion) => {
  motion: IAutoMovieMotion;
  contacts: IAutoMovieRetargetSiteContact.IReport[];
} {
  const rate: number = props.sampleRate ?? DEFAULT_FRAME_RATE;
  const sockets: NonNullable<IAutoMovieRetargetContactProps["sockets"]> =
    props.sockets ?? {};
  const limbs: Map<AutoMovieHumanoidBone, ILimb> = new Map();
  const requested: Set<AutoMovieHumanoidBone> = new Set();
  const bound: Omit<IContactSite, "end">[] = (props.sites ?? []).map(
    (
      contact: IAutoMovieRetargetSiteContact,
      index: number,
    ): Omit<IContactSite, "end"> => {
      const chain: IAutoMoviePlantChain = contactSiteChain(contact.site);
      const sole: boolean = chain.effector.endsWith("Foot");
      const side: string = contact.site.endsWith("Left") ? "Left" : "Right";
      const soles: AutoMovieHumanoidSocket[] = sole
        ? (["heel", "ball", "toe", "sole"] as const)
            .map(
              (name): AutoMovieHumanoidSocket =>
                `${name}${side}` as AutoMovieHumanoidSocket,
            )
            .filter(
              (name: AutoMovieHumanoidSocket): boolean =>
                sockets[name] !== undefined,
            )
        : [];
      if (!limbs.has(chain.effector))
        limbs.set(chain.effector, { chain, fit: prepareContactFit(rig, chain) });
      const parent: AutoMovieHumanoidBone | null = rig.skeleton.bones.find(
        ({ bone }: IAutoMovieBone): boolean => bone === chain.upper,
      )!.parent;
      requested.add(chain.effector).add(chain.upper);
      if (parent !== null) requested.add(parent);
      for (const name of [contact.site, ...soles])
        requested.add(sockets[name]!.bone);
      return {
        index,
        contact,
        chain,
        sole,
        point: pointOf(sockets[contact.site]!),
        soles: soles.map(
          (name: AutoMovieHumanoidSocket): IContactSite["point"] =>
            pointOf(sockets[name]!),
        ),
      };
    },
  );
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    preparePoseResolution(
      rig.skeleton,
      rig.jointAxes,
      rig.restFrames,
      indexSkeletonTopology(rig.skeleton),
      [...requested],
      true,
    );

  return (motion: IAutoMovieMotion): ReturnType<
    ReturnType<typeof prepareSiteContacts>
  > => {
    const { duration }: IAutoMovieMotion = motion;
    const sample: ReturnType<typeof prepareSampleMotion> =
      prepareSampleMotion(motion);
    const bodies: Map<number, IContactClip> = new Map();
    const read = (time: number): IContactClip => {
      const known: IContactClip | undefined = bodies.get(time);
      if (known !== undefined) return known;
      const sampled: IAutoMovieMotionSample = sample(time);
      const bones: IAutoMovieResolvedBones = resolve(sampled.pose);
      const body: IContactClip = {
        time,
        sample: sampled,
        bones,
        frame: (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform => {
          const { worldPosition, worldRotation }: IAutoMovieResolvedBone =
            bones[AutoMovieCoreBoneIndex[bone]]!;
          return { position: worldPosition, rotation: worldRotation };
        },
      };
      bodies.set(time, body);
      return body;
    };
    const sites: IContactSite[] = bound
      .map(
        (site: Omit<IContactSite, "end">): IContactSite => ({
          ...site,
          end: site.contact.release ?? duration,
        }),
      )
      .sort(
        (a: IContactSite, b: IContactSite): number =>
          a.contact.start - b.contact.start,
      );
    const times: number[] = [
      ...new Set([
        ...prepareWindowSampleTimes(0, duration, rate),
        ...motion.keyframes.map(({ time }: IAutoMovieKeyframe): number => time),
        ...sites.flatMap(({ contact, end }: IContactSite): number[] => [
          contact.start,
          end,
          Math.min(duration, end + CONTACT_RELEASE_FADE),
        ]),
      ]),
    ].sort((a: number, b: number): number => a - b);

    // Measure first. Solve a contact over its budget, and one that opens while
    // the limb is still off the clip after another.
    const contacts: IAutoMovieRetargetSiteContact.IReport[] = [];
    const solved: Map<AutoMovieHumanoidBone, IContactSite[]> = new Map();
    for (const site of sites) {
      const { contact, chain, end, index }: IContactSite = site;
      const start: IContactClip = read(contact.start);
      const aim: (clip: IContactClip) => IContactAim = prepareContactAim(
        site,
        start,
        start.frame(chain.effector),
      );
      const tally: IContactTally = createContactTally(site);
      for (const time of times)
        if (
          time >= contact.start &&
          (time < end || (time === end && end === duration))
        ) {
          const clip: IContactClip = read(time);
          tally.add(clip, aim(clip), clip.bones);
        }
      const earlier: IContactSite[] = solved.get(chain.effector) ?? [];
      const corrected: boolean =
        tally.misses() ||
        earlier.some(
          (last: IContactSite): boolean =>
            contact.start < last.end + CONTACT_RELEASE_FADE,
        );
      if (corrected) solved.set(chain.effector, [...earlier, site]);
      contacts[index] = {
        contact: index,
        corrected,
        authored: tally.slip,
        ...reading(tally),
        miss: null,
      };
    }
    if (solved.size === 0) return { motion, contacts };

    const steps: [ILimb, (time: number) => IContactStep | null][] = [];
    const tallies: Map<IContactSite, IContactTally> = new Map();
    for (const [effector, list] of solved) {
      steps.push([
        limbs.get(effector)!,
        prepareContactLimb(list, read, duration, 1 / rate),
      ]);
      for (const site of list) tallies.set(site, createContactTally(site));
    }
    const spans: [number, number][] = [...tallies.keys()].map(
      ({ contact, end }: IContactSite): [number, number] => [
        contact.start,
        end + CONTACT_RELEASE_FADE,
      ],
    );

    // A segment a span enters is resampled whole, so its easing stays the
    // clip's own at every output frame.
    const keyframes: IAutoMovieKeyframe[] = [];
    function emit(time: number): void {
      const clip: IContactClip = read(time);
      let pose: IAutoMoviePose = clip.sample.pose;
      let bones: IAutoMovieResolvedBones = clip.bones;
      for (const [{ chain, fit }, at] of steps) {
        const step: IContactStep | null = at(time);
        if (step === null) continue;
        const now: IAutoMovieRigidTransform = clip.frame(chain.effector);
        if (
          AutoMovieCoreVector3.distance(
            now.position,
            step.effector.position,
          ) > NOOP_EPSILON ||
          AutoMovieCoreQuaternion.angle(now.rotation, step.effector.rotation) >
            NOOP_EPSILON
        ) {
          const [base, body]: [IAutoMoviePose, IAutoMovieResolvedBones] = [
            pose,
            bones,
          ];
          const solve = (
            goal: IAutoMovieRigidTransform,
          ): { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones } => {
            const solved: IAutoMoviePose = fit.solve(base, body, goal);
            return { pose: solved, bones: resolve(solved) };
          };
          ({ pose, bones } =
            step.contact === null
              ? solve(step.effector)
              : refineContactPose(
                  step.effector,
                  AutoMovieCoreRigidTransform.preparePoint(
                    step.contact.aim.support,
                  )(step.contact.aim.local),
                  step.contact.site.point,
                  solve,
                ));
        }
        if (step.contact !== null)
          tallies
            .get(step.contact.site)!
            .add(clip, step.contact.aim, bones);
      }
      keyframes.push({
        time,
        pose,
        expression: clip.sample.expression,
        easing: "linear",
        bezier: null,
      });
    }
    const keys: readonly IAutoMovieKeyframe[] = motion.keyframes;
    let key: number = -1;
    for (const time of times) {
      if (keys[key + 1]?.time === time) ++key;
      const from: number = keys[key]?.time ?? 0;
      const to: number = keys[key + 1]?.time ?? duration;
      if (
        spans.some(
          ([start, end]): boolean =>
            (start < to && end > from) || (start <= time && end > time),
        )
      )
        emit(time);
      else if (from === time && key >= 0) keyframes.push(keys[key]!);
    }

    for (const [site, tally] of tallies) {
      const { contact, chain, index }: IContactSite = site;
      const { authored }: IAutoMovieRetargetSiteContact.IReport =
        contacts[index]!;
      let miss: IAutoMovieRetargetSiteContact.IReport["miss"] = null;
      if (tally.misses()) {
        const [limb, at] = steps.find(
          ([entry]): boolean => entry.chain.effector === chain.effector,
        )!;
        const clip: IContactClip = read(tally.time);
        miss = limb.fit.explain(
          clip.sample.pose,
          clip.bones,
          at(tally.time)!.effector,
          contact.budget,
        );
        const worst: number = Math.max(tally.slip, tally.gap);
        collector.warn(
          "physics",
          `$input.contacts.sites[${index}]`,
          `${contact.site} leaves its contact by ${roundContact(tally.gap)} m, travels ${roundContact(tally.slip)} m on its support and turns ${roundContact(tally.turned)} degrees, over its budget of ${contact.budget} m, worst at ${roundContact(tally.time)} s (${
            miss === "unreachable"
              ? `the ${chain.effector} cannot reach that far: move the support, the body or the contact's time`
              : miss === "range"
                ? `the joints up to the ${chain.effector} stop first: change the pose, the facing or the rig's range`
                : `the limb's solver did not settle`
          })`,
          worst,
          worst - contact.budget,
        );
      }
      contacts[index] = {
        contact: index,
        corrected: true,
        authored,
        ...reading(tally),
        miss,
      };
    }
    return { motion: { ...motion, keyframes }, contacts };
  };
}

/** A limb and its fit. */
interface ILimb {
  chain: IAutoMoviePlantChain;
  fit: ReturnType<typeof prepareContactFit>;
}

function pointOf(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const place: ReturnType<typeof prepareResolveHumanoidSurfacePoint> =
    prepareResolveHumanoidSurfacePoint(frame);
  const index: number = AutoMovieCoreBoneIndex[frame.bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    place(bones[index]!);
}

function reading({
  slip,
  gap,
  turned,
  penetration,
  time,
}: IContactTally): Pick<
  IAutoMovieRetargetSiteContact.IReport,
  "slip" | "gap" | "turned" | "penetration" | "time"
> {
  return { slip, gap, turned, penetration, time };
}
