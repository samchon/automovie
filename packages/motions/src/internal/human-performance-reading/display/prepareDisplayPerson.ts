import { AutoMovieEngineBoneIndex, AutoMovieEngineBoneNames } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IHumanFrame } from "../IHumanFrame";
import { prepareReadHumanBones } from "../../frame-composition/prepareReadHumanBones";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import type { ContactEvent } from "./ContactEvent";
import type { DisplayedContact } from "./DisplayedContact";
import type { HumanPerformanceFrameReader } from "../HumanPerformanceFrameReader";
import type { IPersonDemand } from "./IPersonDemand";
import type { IPersonSample } from "./IPersonSample";
import type { Show } from "./Show";
import { prepareFrameRead } from "../../hand-placement/human-hand/prepareFrameRead";

type DisplayedFrame = IAutoMovieMotionHumanPerformance.IDisplayedFrame;

interface IDisplayPersonReader {
  sample(time: number, contacts: boolean): IPersonSample;
  carrier(
    time: number,
    bone: number,
    sample: IPersonSample,
  ): IAutoMovieResolvedBones | undefined;
  project(
    time: number,
    sample: IPersonSample,
    active: readonly DisplayedContact[],
    events: readonly ContactEvent[],
  ): DisplayedFrame;
}

/** Bind a person's requested pose, bones and hand geometry to their displayed frame. */
export function prepareDisplayPerson(
  demand: IPersonDemand,
  show: (subject: string) => Show | undefined,
): IDisplayPersonReader {
  const { body, subject }: IAutoMovieMotionHumanPerformer =
    demand.person.performer;
  const required: AutoMovieHumanoidBone[] = [...(demand.bones ?? [])];
  const hands:
    | readonly ReturnType<typeof prepareFrameRead>[]
    | undefined = demand.hands?.map(({ side, surface }) => {
    try {
      const hand = prepareFrameRead(body, side, surface, "relaxed");
      const bones: readonly AutoMovieHumanoidBone[] = hand.requiredBones();
      if (
        bones.some(
          (bone) => body.rest[AutoMovieEngineBoneIndex[bone]] === undefined,
        )
      )
        throw new TypeError("A required hand bone is unreachable");
      required.push(...bones);
      return hand;
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "handSurface",
        value: { side, surface },
        reason: `${subject} cannot display its ${side} ${surface}: ${error.message}`,
        fix: "choose a surface supplied by this performer's body",
      });
    }
  });
  const requested: number[] | undefined =
    demand.bones === undefined ? undefined : canonicalBoneSlots(demand.bones);
  const baseSlots: number[] = canonicalBoneSlots(required);
  const contactSlots: number[] = canonicalBoneSlots([
    ...required,
    ...demand.world,
  ]);
  const bones: IHumanPoseBones | undefined = demand.all
    ? preparePoseBones(body)
    : baseSlots.length === 0
      ? undefined
      : preparePoseBones(
          body,
          baseSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        );
  const contactBones: IHumanPoseBones | undefined =
    demand.all || contactSlots.length === baseSlots.length
      ? bones
      : preparePoseBones(
          body,
          contactSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        );
  const frame: HumanPerformanceFrameReader = prepareReadHumanFrame(demand.person);
  const carrierBones: IHumanPoseBones[] = [];
  for (const bone of demand.carrierBones ?? [])
    carrierBones[AutoMovieEngineBoneIndex[bone]] = preparePoseBones(body, [bone]);
  const apply: Show | undefined =
    demand.pose || contactBones !== undefined ? show(subject) : undefined;
  const demandOnly: boolean =
    apply === undefined && !demand.pose && !demand.posture && carrierBones.length === 0;
  const direct = !demandOnly || bones === undefined
    ? undefined
    : prepareReadHumanBones(
        demand.person,
        demand.all ? undefined : baseSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        bones,
      );
  const directContacts = contactBones === bones
    ? direct
    : !demandOnly || contactBones === undefined
      ? undefined
      : prepareReadHumanBones(
          demand.person,
          contactSlots.map((index) => AutoMovieEngineBoneNames[index]!),
          contactBones,
        );
  return {
    sample(time: number, contacts: boolean): IPersonSample {
      const resolve: IHumanPoseBones | undefined = contacts
        ? contactBones
        : bones;
      if (!demand.pose && !demand.posture && resolve === undefined) return {};
      const read = contacts ? directContacts : direct;
      if (read !== undefined) return { bones: read(time) };
      const sampled: IHumanFrame = frame(time);
      if (!demand.pose && resolve === undefined) return { frame: sampled };
      const pose: IAutoMoviePose = apply?.(time, sampled.pose) ?? sampled.pose;
      return {
        frame: sampled,
        pose,
        ...(resolve === undefined ? {} : { bones: resolve(pose) }),
      };
    },
    carrier(time, bone, sample): IAutoMovieResolvedBones | undefined {
      const resolve: IHumanPoseBones | undefined = carrierBones[bone];
      if (resolve === undefined) return undefined;
      // Props follow the authored pose even while the person displays a bake.
      const authored: IAutoMoviePose = (sample.frame ??= frame(time)).pose;
      if (authored === sample.pose && sample.bones?.[bone] !== undefined)
        return sample.bones;
      const resolved: IAutoMovieResolvedBones[] = (sample.carrierBones ??= []);
      return (resolved[bone] ??= resolve(authored));
    },
    project(time, sampled, active, events): DisplayedFrame {
      let selected: IAutoMovieResolvedBones | undefined;
      if (demand.all) selected = sampled.bones;
      else if (requested !== undefined) {
        const sparse: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const slot of requested) sparse[slot] = sampled.bones?.[slot];
        selected = sparse;
      }
      return {
        subject,
        time,
        ...(demand.pose ? { pose: sampled.pose! } : {}),
        ...(demand.posture ? { posture: sampled.frame!.posture } : {}),
        ...(selected === undefined ? {} : { bones: selected }),
        ...(hands === undefined
          ? {}
          : {
              handSurfaces: hands.map((hand) => hand.read(sampled.bones!)),
            }),
        ...(demand.contacts ? { contacts: { active, events } } : {}),
      };
    },
  };
}

/** Canonical slot order is shared by the demand closure and output projection. */
function canonicalBoneSlots(bones: readonly AutoMovieHumanoidBone[]): number[] {
  const occupied: boolean[] = [];
  for (const bone of bones) occupied[AutoMovieEngineBoneIndex[bone]] = true;
  return occupied.flatMap((_, index): number[] => [index]);
}
