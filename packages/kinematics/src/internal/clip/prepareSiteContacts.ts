import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import { AutoMovieHumanSurfaceOperations as Surface } from "@automovie/human";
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
  IAutoMovieConstraintError,
} from "@automovie/interface";

import { prepareSampleMotion } from "./prepareSampleMotion";
import { prepareWindowSampleTimes } from "../keyframes/motion-sampling/prepareWindowSampleTimes";

import { CONTACT_RELEASE_FADE } from "./CONTACT_RELEASE_FADE";
import { IDENTITY_FRAME } from "./IDENTITY_FRAME";
import type { ISegmentCursor } from "./ISegmentCursor";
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
 * @param warnings Contact budget misses.
 * @param errors Invalid moving supports.
 * @returns The correction of one retargeted clip, with one report a contact.
 */
export function prepareSiteContacts(
  rig: IContactRig,
  props: IAutoMovieRetargetContactProps,
  warnings: IAutoMovieConstraintError[],
  errors: IAutoMovieConstraintError[],
): (motion: IAutoMovieMotion) => {
  motion: IAutoMovieMotion;
  contacts: IAutoMovieRetargetSiteContact.IReport[];
} {
  const rate: number = props.sampleRate ?? 24;
  const sockets: NonNullable<IAutoMovieRetargetContactProps["sockets"]> =
    props.sockets ?? {};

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
      const parent: AutoMovieHumanoidBone | null = rig.skeleton.bones.find(
        ({ bone }: IAutoMovieBone): boolean => bone === chain.upper,
      )!.parent;
      requested.add(chain.effector).add(chain.upper);
      if (parent !== null) requested.add(parent);
      for (const name of [contact.site, ...soles])
        requested.add(sockets[name]!.bone);
      return {
        index,
        contact: checkedSupport(contact, index, errors),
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
    K.preparePoseResolution(
      rig.skeleton,
      rig.jointAxes,
      rig.restFrames,
      K.indexSkeletonTopology(rig.skeleton),
      [...requested],
      true,
    );

  return (
    motion: IAutoMovieMotion,
  ): ReturnType<ReturnType<typeof prepareSiteContacts>> => {
    const { duration }: IAutoMovieMotion = motion;
    const sample: ReturnType<typeof prepareSampleMotion> =
      prepareSampleMotion(motion);
    const cursor: ISegmentCursor = { segment: 0 };
    const bodies: Map<number, IContactClip> = new Map();
    const read = (time: number): IContactClip => {
      const known: IContactClip | undefined = bodies.get(time);
      if (known !== undefined) return known;
      const sampled: IAutoMovieMotionSample = sample(time, cursor);
      const bones: IAutoMovieResolvedBones = resolve(sampled.pose);
      const body: IContactClip = {
        time,
        sample: sampled,
        bones,
        frame: (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform => {
          const { worldPosition, worldRotation }: IAutoMovieResolvedBone =
            bones[AutoMovieGeometryBoneIndex[bone]]!;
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
          const aimed: IContactAim = aim(clip);
          if (errors.length) return { motion, contacts: [] };
          tally.add(clip, aimed, clip.bones);
          // Reject binary64 overflow in computed contact residuals or effector position.
          if (
            Math3.overflowsBinary64(tally.slip) ||
            Math3.overflowsBinary64(tally.gap) ||
            Math3.overflowsBinary64(tally.turned) ||
            Math3.overflowsBinary64(tally.penetration) ||
            Math3.overflowsBinary64(aimed.effector.position.x) ||
            Math3.overflowsBinary64(aimed.effector.position.y) ||
            Math3.overflowsBinary64(aimed.effector.position.z)
          ) {
            errors.push({
              domain: "constraint",
              kind: "range",
              severity: "error",
              path: "$input.contacts.sites[" + index + "]",
              value: contact.site,
              expected: "Finite contact coordinates and residuals",
              reason: "Contact arithmetic exceeded the representable range.",
              fix: "Check the scale of the support and socket coordinates.",
              location: { filmTime: time },
            });
            return { motion, contacts: [] };
          }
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
    for (const list of solved.values()) {
      const chain: IAutoMoviePlantChain = list[0]!.chain;
      steps.push([
        { chain, fit: prepareContactFit(rig, chain) },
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
          AutoMovieGeometryVector3.distance(
            now.position,
            step.effector.position,
          ) > NOOP_EPSILON ||
          AutoMovieGeometryQuaternion.angle(
            now.rotation,
            step.effector.rotation,
          ) > NOOP_EPSILON
        ) {
          const [base, body]: [IAutoMoviePose, IAutoMovieResolvedBones] = [
            pose,
            bones,
          ];
          const fitPosition = fit.prepare(base, body, step.effector);
          const solve = (
            goal: IAutoMovieRigidTransform,
          ): { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones } => {
            const solved: IAutoMoviePose = fitPosition(goal.position);
            return { pose: solved, bones: resolve(solved) };
          };
          ({ pose, bones } =
            step.contact === null
              ? solve(step.effector)
              : refineContactPose(
                  step.effector,
                  AutoMovieGeometryVector3.add(
                    step.contact.aim.support.position,
                    AutoMovieGeometryQuaternion.rotateVector(
                      step.contact.aim.support.rotation,
                      step.contact.aim.local,
                    ),
                  ),
                  step.contact.site.point,
                  solve,
                ));
        }
        if (step.contact !== null)
          tallies.get(step.contact.site)!.add(clip, step.contact.aim, bones);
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
        warnings.push({
          domain: "constraint",
          severity: "warning",
          kind: "physics",
          path: `$input.contacts.sites[${index}]`,
          reason: `${contact.site} leaves its contact by ${roundContact(tally.gap)} m, travels ${roundContact(tally.slip)} m on its support and turns ${roundContact(tally.turned)} degrees, over its budget of ${contact.budget} m${contact.turn === undefined ? "" : " and " + contact.turn + " degrees"}, greatest gap at ${roundContact(tally.time)} s (${
            miss === "unreachable"
              ? `the ${chain.effector} cannot reach that far: move the support, the body or the contact's time`
              : miss === "range"
                ? `the joints up to the ${chain.effector} stop first: change the pose, the facing or the rig's range`
                : `the limb's solver did not settle`
          })`,
          value: worst > contact.budget ? worst : tally.turned,
          overshoot:
            worst > contact.budget
              ? worst - contact.budget
              : tally.turned - contact.turn!,
          expected: "A contact within its distance and turn budgets",
          fix: "Adjust the support or the contact window.",
          location: { filmTime: tally.time },
        });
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
  const place: ReturnType<typeof Surface.prepareResolveHumanoidSurfacePoint> =
    Surface.prepareResolveHumanoidSurfacePoint(frame);
  const index: number = AutoMovieGeometryBoneIndex[frame.bone];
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

/** Keep a single observed frame per support instant for measurement and correction. */
function checkedSupport(
  contact: IAutoMovieRetargetSiteContact,
  index: number,
  errors: IAutoMovieConstraintError[],
): IAutoMovieRetargetSiteContact {
  const support = contact.support;
  if (!support) return contact;
  const observed: Map<number, IAutoMovieRigidTransform> = new Map();
  return {
    ...contact,
    support(time: number): IAutoMovieRigidTransform {
      const prior = observed.get(time);
      if (prior) return prior;
      const { position, rotation } = support(time);
      // Geometry's UNIT_QUATERNION_EPSILON is a length tolerance; reject overflow in moving support position.
      if (
        Math3.overflowsBinary64(position.x) ||
        Math3.overflowsBinary64(position.y) ||
        Math3.overflowsBinary64(position.z) ||
        Math.abs(
          Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1,
        ) > 1e-6
      ) {
        errors.push({
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: "$input.contacts.sites[" + index + "].support",
          value: { position, rotation },
          reason: "The moving support has an invalid world frame.",
          expected: "A finite position and unit rotation",
          fix: "Check the support at the indicated time.",
          location: { filmTime: time },
        });
        observed.set(time, IDENTITY_FRAME);
        return IDENTITY_FRAME;
      }
      const frame: IAutoMovieRigidTransform = {
        position: { ...position },
        rotation: { ...rotation },
      };
      observed.set(time, frame);
      return frame;
    },
  };
}
