import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBindingActorBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { findHumanPerson } from "../action-placement";
import {
  readHumanPerformanceInstant,
} from "../performance-layers/readHumanPerformanceInstant";
import {
  prepareHumanPerformanceBones,
} from "./prepareHumanPerformanceBones";
import {
  readHumanPerformancePerson,
} from "./readHumanPerformancePerson";
import { prepareHumanDisplaySpeed } from "./display/prepareHumanDisplaySpeed";
import { prepareStationaryHumanDisplay } from "./display/prepareStationaryHumanDisplay";
import { hasDirectHumanDisplay } from "./display/hasDirectHumanDisplay";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Resolve named cuff pins against the displayed holder and receiving foot. */
export function prepareHumanPerformanceCuffHandoff(
  state: IHumanPerformanceState,
  subject: string,
  domain: IAutoMovieMotionHumanProp.IIndexedSoftCloth,
  request: IAutoMovieMotionHumanProp.ICuffHandoff,
  rims: ReadonlyMap<string, readonly number[]> | undefined,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): ICuffHandoff {
  const { at, rim, anchors, wearer, side, motion } = request;
  const time: number = readHumanPerformanceInstant(state, at);
  const dt: number = domain.solver.fixedStepDuration;
  if (!(0 < time && time < state.end))
    refuse("at", time, "the cuff needs an incoming boundary and a held interval");
  const nearest: number = Math.round(time / dt);
  const nativeTime: number = nearest * dt;
  const step: number = nativeTime < time ? nearest + 1 : nearest;
  if (motion === "constant-velocity" && nativeTime !== time)
    refuse("at", time, "a translating cuff needs its seam on a native cloth step");
  if (grips.length !== 0)
    refuse("anchors", rim, "cuff handoff requires authored hand anchors without separate grip windows");

  const cycle: readonly number[] | undefined = rims?.get(rim);
  if (cycle === undefined) refuse("rim", rim, "the indexed cloth does not name this boundary");
  const selected: Set<string> = new Set(anchors);
  const named: IAutoMovieSoftAnchor[] = domain.anchors.filter(
    ({ id }): boolean => selected.has(id),
  );
  if (selected.size !== anchors.length || named.length !== selected.size ||
      !named.some(({ particle }): boolean => particle === cycle[0]))
    refuse("anchors", rim, "select distinct authored anchors including the named rim marker");

  const foot: AutoMovieHumanoidBone = side === "left"
    ? "leftFoot"
    : "rightFoot";
  const person: IAutoMovieMotionHumanSegment.IPerson = readHumanPerformancePerson(
    state,
    wearer,
  );
  const window: IAutoMovieMotionInterval = { start: time, end: state.end };
  let velocity: IAutoMovieVector3 | undefined;
  if (motion === "constant-velocity") {
    const segment: IAutoMovieMotionHumanSegment | undefined = person.entered?.(
      time,
    );
    velocity = segment === undefined || person.entered?.(window.end) !== segment ||
      window.end > segment.offset + segment.motion.end ||
      segment.motion.contacts.length !== 0 ||
      segment.composed.motion.tracks.some((track): boolean =>
        track.type !== "prop" && track.end <= window.end,
      )
      ? undefined
      : prepareHumanDisplaySpeed(person, segment, window, true);
    if (velocity === undefined)
      refuse("wearer", wearer, "the receiving foot needs one direct constant-velocity display with fixed joints and rotation through film end");
    const read: ReturnType<typeof prepareHumanPerformanceBones> =
      prepareHumanPerformanceBones(state, wearer, [foot]);
    const index: number = AutoMovieEngineBoneIndex[foot];
    const from: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      read(AutoMovieEngineMath.adjacentFloat64(time, false))[index]!,
    );
    const to: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      read(time)[index]!,
    );
    if (
      AutoMovieEngineVector3.distance(from.position, to.position) > AutoMovieEngineFilmTolerance.REFINEMENT ||
      AutoMovieEngineQuaternion.angle(from.rotation, to.rotation) * 180 >
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI
    )
      refuse("at", time, "the translating ankle frame must meet the incoming ankle at the seam");
  } else if (prepareStationaryHumanDisplay(person, [foot])(window) === undefined)
    refuse("wearer", wearer, "the receiving foot needs a settled display through film end");

  const earlier: number = (step - 1) * dt;
  const targets: Map<number, IAutoMovieVector3> = new Map();
  const holderFrames = named.length > 1 && !state.resolving
    ? new Map<IAutoMovieMotionHumanSegment.IPerson, Partial<Record<CuffHand, IHandFrames>>>()
    : undefined;
  for (const { id, particle, binding } of named) {
    if (!cycle.includes(particle) || binding?.kind !== "actor-bone" ||
        binding.actor === wearer ||
        (binding.bone !== "leftHand" && binding.bone !== "rightHand"))
      refuse("anchors", id, "each transferred cuff pin needs a separate holder's hand binding");
    const [incoming, preceding] = readPin(binding, binding.bone);
    if (AutoMovieEngineVector3.distance(incoming, preceding) > AutoMovieEngineFilmTolerance.REFINEMENT)
      refuse("anchors", id, "the holder must keep the cuff pin settled at the transfer seam");
    targets.set(particle, incoming);
  }
  return { step, targets, velocity };

  function readPin(
    { actor, offset }: IAutoMovieSoftAnchorBindingActorBone,
    hand: CuffHand,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3] {
    const holder = holderFrames === undefined || state.resolving
      ? undefined
      : findHumanPerson(state, actor);
    const inputs = holder === undefined ? undefined : settledDisplayInputs(holder);
    const hands = holder === undefined ? undefined : holderFrames?.get(holder);
    const cached = hands?.[hand];
    if (inputs !== undefined && cached !== undefined &&
        inputs.every((input, index) => input === cached.inputs[index]))
      return [cached.incoming(offset), cached.preceding(offset)];

    const bone = AutoMovieEngineBoneIndex[hand];
    const read = prepareHumanPerformanceBones(state, actor, [hand]);
    const incoming = pointAt(time);
    const target = incoming(offset);
    const preceding = pointAt(earlier);
    const previous = preceding(offset);
    if (holder !== undefined && inputs !== undefined)
      holderFrames?.set(holder, { ...hands, [hand]: { inputs, incoming, preceding } });
    return [target, previous];

    function pointAt(t: number): CuffPointReader {
      const frame = AutoMovieEngineRigidTransform.bone(read(t)[bone]!);
      // A retained transform must own both coordinates across the other read.
      return AutoMovieEngineRigidTransform.preparePoint(inputs === undefined
        ? frame
        : { position: { ...frame.position }, rotation: { ...frame.rotation } });
    }
  }

  function settledDisplayInputs(
    holder: IAutoMovieMotionHumanSegment.IPerson,
  ): CuffDisplayInputs | undefined {
    const { entered, ready, standing } = holder;
    if (entered === undefined || ready !== undefined) return undefined;
    const last = holder.segments.at(-1)?.end ?? Infinity;
    const start = Math.min(earlier, last);
    const end = Math.min(time, last);
    const segment = entered(end);
    if (segment !== entered(start)) return undefined;
    if (segment !== undefined && (
      !hasDirectHumanDisplay(holder, segment, { start, end }) ||
      segment.composed.motion.tracks.some((track) => track.type !== "prop" && (
        track.source !== undefined || (track.type === "posture" && (
          track.placed !== undefined || track.preparePlaced !== undefined ||
          track.stop !== undefined || (track.follows?.length ?? 0) !== 0
        ))
      ))
    )) return undefined;
    const resolution = holder.performer.body.poseResolution;
    return [entered, standing, resolution, resolution.prepareBones, segment,
      segment?.composed.read, segment?.composed.representative, start, end];
  }

  function refuse(axis: string, value: string | number, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: `${subject}.soft.cuffHandoff.${axis}`,
      value,
      reason,
      fix: "transfer to the settled foot or begin a continuous direct translation on the native cloth clock after insertion",
    });
  }
}

/** The only bones that can own a transferred cuff pin. */
type CuffHand = "leftHand" | "rightHand";

/** A held point in world coordinates from its hand-local offset. */
type CuffPointReader = (offset: IAutoMovieVector3) => IAutoMovieVector3;

/** Reader identities and sample coordinates of a settled holder. */
type CuffDisplayInputs = readonly [
  entered: IAutoMovieMotionHumanSegment.IPerson["entered"],
  standing: IAutoMoviePose,
  resolution: IAutoMovieSkeletonPoseResolution.IRig,
  bind: IAutoMovieSkeletonPoseResolution.IRig["prepareBones"],
  segment: IAutoMovieMotionHumanSegment | undefined,
  read: IAutoMovieMotionHumanComposed["read"] | undefined,
  representative: IAutoMovieMotionHumanComposed["representative"] | undefined,
  start: number,
  end: number,
];

/** The two hand frames used to place each offset and check whether it moved. */
interface IHandFrames {
  readonly inputs: CuffDisplayInputs;
  readonly incoming: CuffPointReader;
  readonly preceding: CuffPointReader;
}

/** Seam targets in world metres and their prepared transport in metres per second. */
interface ICuffHandoff {
  readonly step: number;
  readonly targets: ReadonlyMap<number, IAutoMovieVector3>;
  readonly velocity: IAutoMovieVector3 | undefined;
}
