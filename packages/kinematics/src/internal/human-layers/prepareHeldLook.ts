import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLook } from "../human-action/prepareLook";
import { motionFailure } from "../motion/motionFailure";
import type { IRefusal } from "../performance/IRefusal";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import { layJoints } from "./layJoints";

/**
 * Prepare the looks at what the bodies themselves carry.
 *
 * Such a target has no place before the bodies are settled. The arms hang from
 * the trunk, so a trunk that turned after it would take the target along: only
 * the eyes, the head and the neck follow, and they are laid last.
 *
 * @param props.pending The looks whose target nothing could place earlier.
 * @param props.settled A performer once every goal is met, or undefined where something is wrong with it.
 * @param props.carrier The frame of a site as the settled bodies carry it.
 * @returns `apply` turns the listed performers over their settled pose.
 */
export function prepareHeldLook(
  { actions, pending, rigs, settled, carrier }: prepareHeldLook.IProps,
): IStage<prepareHeldLook.IOutput> {
  const looks: Map<string, IHeldLook[]> = new Map();
  const consumed: Set<IHumanAction.Part> = new Set();
  const refusals: IRefusal[] = [];

  function apply(
    instant: Reader.IInstant,
    subject: Reader.ISubject,
  ): ReturnType<ApplyGoals> {
    const { filmSecond: second, side } = instant;
    const laid: Map<Bone, IAutoMovieJointPose> = new Map();
    // A look weighs nothing at both of its ends, so either side of them is the pose beneath.
    for (const { start, end, read } of looks.get(subject.id) ??
      []) if (
      start < second &&
      second < end
    )
      for (const joint of read(second, side === "left").joints)
        laid.set(joint.bone, joint);
    return {
      success: true,
      value: layJoints(subject, rigs.get(subject.id), laid),
    };
  }

  const waiting: readonly { row: Reader.IAction; part: Look; start: number }[] = actions.flatMap(
    ({ row, parts }) =>
      parts.flatMap((part) =>
        part.type === "lookAt" && pending.has(part)
          ? [
              {
                row,
                part,
                start: row.instants.find(({ name }) => name === part.props.start)?.filmSecond ?? row.entry,
              },
            ]
          : [],
      ),
  );
  // A later look starts from where an earlier one has turned the head.
  for (
    const { row, part, start } of
    [...waiting].sort((a, b) => a.start - b.start)
  ) {
    consumed.add(part);
    const { performer, interval } = row;
    if (start >= interval.end) continue;
    const { arrival, quiet, recruit } = part.props;
    const refuse = (
      kind: string,
      value: string,
      expected: string,
      reason: string,
    ): void => {
      refusals.push(
        refuseAction(
          row,
          motionFailure("motion.look", kind, value, expected, reason, ["props"]).errors,
        ),
      );
    };
    if (arrival !== undefined && !quiet) {
      refuse(
        "service",
        arrival,
        "an instant that the clock can state before the bodies are solved",
        `The look of ${performer} publishes "${arrival}" when it reaches something that a body carries.`,
      );
      continue;
    }
    const rig = rigs.get(performer);
    const opening: Reader.ISubject | undefined = settled(performer, {
      filmSecond: start,
      side: "right",
    });
    if (!rig || !opening) {
      refuse(
        "reference",
        performer,
        "a settled human body",
        `The body of ${performer} has no pose as its look opens.`,
      );
      continue;
    }
    /** The first second at which the body or the target is missing. */
    let absent: number | undefined;
    // A cut action takes its look back by the cut.
    const times: ReadonlyMap<string, number> = new Map(row.instants.map((
      { name, filmSecond },
    ) =>
      [name, Math.min(filmSecond, interval.end)]));
    const keys = prepareLook(
      { type: "lookAt", props: { ...part.props, recruit: recruit === "eyes" ? "eyes" : "head", hanging: undefined } },
      times, performer, opening.root, opening.motion?.pose.joints ?? [], rig, [], undefined,
      (id, site) => {
        const first: Frame | undefined = carrier(id, site, { filmSecond: start, side: "right" });
        return first && ((filmSecond, left) => {
          const frame: Frame | undefined = carrier(id, site, { filmSecond, side: left ? "left" : "right" });
          if (!frame) absent ??= filmSecond;
          return frame ?? first;
        });
      },
      undefined,
      { beneath(filmSecond, left) {
        const instant: Reader.IInstant = { filmSecond, side: left ? "left" : "right" };
        const body: Reader.ISubject | undefined = settled(performer, instant);
        if (!body) absent ??= filmSecond;
        const turned = apply(instant, body ?? opening).value ?? opening;
        return { root: turned.root, joints: turned.motion?.pose.joints ?? [] };
      } },
    );
    if (!keys.success) refusals.push(refuseAction(row, keys.errors));
    else if (absent !== undefined)
      refuse("reference", performer, "a body and a target through the whole look",
        `${performer} or what it looks at has no place at ${absent.toFixed(3)} s.`);
    else {
      const own: IHeldLook[] = looks.get(performer) ?? [];
      own.push({
        start: keys.value.start,
        end: keys.value.end,
        read: keys.value.read,
      });
      looks.set(performer, own);
    }
  }
  return {
    value: { performers: [...looks.keys()], consumed, apply },
    refusals,
  };
}

export namespace prepareHeldLook {
  export interface IProps {
    readonly actions: readonly IHumanAction[];
    readonly pending: ReadonlySet<IHumanAction.Part>;
    readonly rigs: Rigs;
    settled(
      performer: string,
      instant: Reader.IInstant,
    ): Reader.ISubject | undefined;
    readonly carrier: NonNullable<IRetainedProps["carrier"]>;
  }
  export interface IOutput {
    /** Everyone whose gaze `apply` leads. */
    readonly performers: readonly string[];

    /** The parts that it plays or refuses. */
    readonly consumed: ReadonlySet<IHumanAction.Part>;
    readonly apply: ApplyGoals;
  }
}

type Look = Extract<IHumanAction.Part, { type: "lookAt" }>;

interface IHeldLook {
  readonly start: number;
  readonly end: number;
  readonly read: NonNullable<ReturnType<typeof prepareLook>["value"]>["read"];
}
