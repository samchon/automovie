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
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanPerformanceInstant } from "../performance-layers/readHumanPerformanceInstant";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanDisplaySpeed } from "./display/prepareHumanDisplaySpeed";
import { prepareStationaryHumanDisplay } from "./display/prepareStationaryHumanDisplay";
import type { CuffHand } from "./prepare-human-performance-cuff-handoff/CuffHand";
import type { CuffPointReader } from "./prepare-human-performance-cuff-handoff/CuffPointReader";
import type { ICuffHandoff } from "./prepare-human-performance-cuff-handoff/ICuffHandoff";
import type { ICuffPin } from "./prepare-human-performance-cuff-handoff/ICuffPin";
import type { IHandFrames } from "./prepare-human-performance-cuff-handoff/IHandFrames";
import { prepareHumanPerformanceBones } from "./prepareHumanPerformanceBones";
import { readHumanPerformancePerson } from "./readHumanPerformancePerson";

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
  if (time <= 0 || time >= state.end)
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
  // Admit every pin's binding in declaration order before any frame is read.
  const pins: ICuffPin[] = named.map(({ id, particle, binding }): ICuffPin => {
    if (!cycle.includes(particle) || binding?.kind !== "actor-bone" ||
        binding.actor === wearer ||
        (binding.bone !== "leftHand" && binding.bone !== "rightHand"))
      refuse("anchors", id, "each transferred cuff pin needs a separate holder's hand binding");
    return { id, particle, actor: binding.actor, hand: binding.bone, offset: binding.offset };
  });
  // Bind each holder's named hand once and read it at the two seam seconds.
  const hands: ReadonlyMap<string, Partial<Record<CuffHand, IHandFrames>>> = new Map(
    [...new Set(pins.map(({ actor }): string => actor))].map(
      (actor: string): [string, Partial<Record<CuffHand, IHandFrames>>] => [
        actor,
        Object.fromEntries(
          (["leftHand", "rightHand"] as const)
            .filter((hand: CuffHand): boolean =>
              pins.some((pin: ICuffPin): boolean => pin.actor === actor && pin.hand === hand))
            .map((hand: CuffHand) => [hand, prepareHandFrames(actor, hand)]),
        ),
      ],
    ),
  );
  const targets: Map<number, IAutoMovieVector3> = new Map();
  for (const { id, particle, actor, hand, offset } of pins) {
    const frames: IHandFrames = hands.get(actor)![hand]!;
    const incoming: IAutoMovieVector3 = frames.incoming(offset);
    if (AutoMovieEngineVector3.distance(incoming, frames.preceding(offset)) > AutoMovieEngineFilmTolerance.REFINEMENT)
      refuse("anchors", id, "the holder must keep the cuff pin settled at the transfer seam");
    targets.set(particle, incoming);
  }
  return { step, targets, velocity };

  function prepareHandFrames(actor: string, hand: CuffHand): IHandFrames {
    const bone: number = AutoMovieEngineBoneIndex[hand];
    const read = prepareHumanPerformanceBones(state, actor, [hand]);
    // A reader may reuse its frames, so each kept transform owns its values.
    function pointAt(t: number): CuffPointReader {
      const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
        read(t)[bone]!,
      );
      return AutoMovieEngineRigidTransform.preparePoint({
        position: { ...frame.position },
        rotation: { ...frame.rotation },
      });
    }
    return { incoming: pointAt(time), preceding: pointAt(earlier) };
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
