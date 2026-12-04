import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCustodyGrip } from "../../internal/prop-custody/humanCustodyGrip";
import { humanHeldHold } from "../../internal/held-prop/humanHeldHold";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoleVaultLinks } from "../../internal/pole-vault/preparePoleVaultLinks";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "./prepareHumanFrame";

/**
 * Fit a fixed-length hinged pole between its plant and the displayed top grip.
 *
 * The link tangents and dual-domain turns follow poleVaultBend, Timoshenko
 * and Gere (1961), section 2.7, and Bergou et al. (2008), section 4.1.
 * Fit the discrete chord at the keys, then share the same hinge curves
 * between the articulation drives and the tip's in-hand displacement.
 */
export function prepareCustodyBend<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IBendPole<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { side, prop, phases }: IAutoMovieMotionHumanCustody.IBendPole<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "a pole bend needs a positive window",
      fix: "end the bend after its start",
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    { ...context, prop: (): IAutoMovieMotionHumanPropReader => reader },
    side,
    prop,
  );
  const tip: IAutoMovieVector3 | undefined = held.affordances.find(
    (site) => site.id === "tip",
  )?.frame.translation;
  const materialGrip: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(held.frame)(ZERO);
  const hinges: IAutoMovieAffordance[] = held.affordances
    .filter((site) => site.kind === "hinge" && site.frame.translation.y < materialGrip.y)
    .sort((a, b) => a.frame.translation.y - b.frame.translation.y);
  if (tip === undefined || hinges.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "prop", value: prop,
      reason: "the held pole needs a tip and hinges between the tip and the grip",
      fix: "use a hinged vaulting pole held above its bending section",
    });

  const length: number = materialGrip.y - tip.y;
  const restChord: number = AutoMovieEngineVector3.distance(tip, materialGrip);
  const ends: readonly number[] = [
    0,
    ...hinges.map((hinge) => hinge.frame.translation.y - tip.y),
    length,
  ];
  const fractions: readonly number[] = ends.slice(1).map(
    (upper, i) => (upper + ends[i]!) / (2 * length),
  );
  const parameter: (ratio: number) => number =
    AutoMovieEngineMath.preparePinnedElasticaParameter();
  const moveMaterial = preparePoleVaultLinks(reader.prop, [tip, materialGrip]);
  const stateOf = (travel: readonly number[]): Readonly<Record<string, number>> =>
    Object.fromEntries(hinges.map((hinge, i) => [hinge.id, travel[i]!]));
  const beneath = prepareHumanBeneath(context);
  const wrist = humanFrameScope.prepareLink(context.body, `${side}Hand`);
  const socket: IAutoMovieVector3 = HumanHand.prepareOffset(context.body, side, "grip")().point;
  const plant = prepareHumanFrame(context, props.plant)(beneath).at;
  const grip = (t: number): IAutoMovieRigidTransform => {
    const frame: IAutoMovieRigidTransform = wrist(beneath(t));
    return {
      position: AutoMovieEngineRigidTransform.preparePoint(frame)(socket),
      rotation: frame.rotation,
    };
  };

  function turns(m: number): readonly number[] {
    const slope: (fraction: number) => number =
      AutoMovieEngineMath.preparePinnedElasticaSlope(m);
    const angles: readonly number[] = fractions.map(slope);
    return hinges.map((hinge, i) => {
      const turn: number = (angles[i]! - angles[i + 1]!) * 180 / Math.PI;
      return Math.min(hinge.travel ?? Infinity, turn);
    });
  }

  function discreteChord(travel: readonly number[]): number {
    const [bottom, top] = moveMaterial(stateOf(travel));
    return AutoMovieEngineVector3.distance(bottom!.position, top!.position);
  }

  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  function fit(time: number, wanted: number): IKey {
    if (wanted > restChord + tolerance) refuse(time, wanted, 0, restChord);
    if (wanted >= restChord - tolerance / 4) return { time, travel: turns(0) };
    // A first-mode elastica covers the pole's admissible short-chord branch.
    // Limit the solve to the first hinge that reaches its declared travel.
    const seed: number = parameter(Math.max(0, wanted / restChord));
    const initial: readonly number[] = turns(seed);
    if (Math.abs(discreteChord(initial) - wanted) <= tolerance / 4)
      return { time, travel: initial };
    const high: number = parameter(0);
    const minimum: number = discreteChord(turns(high));
    if (wanted < minimum - tolerance) refuse(time, wanted, minimum, restChord);
    if (wanted <= minimum) return { time, travel: turns(high) };
    const root: number = AutoMovieEngineMath.bracketedRoot(
      (m: number): number => discreteChord(turns(m)) - wanted,
      0,
      high,
      1e-7,
    );
    return { time, travel: turns(root) };
  }

  function chord(time: number): number {
    return AutoMovieEngineVector3.distance(
      plant(time).position,
      grip(time).position,
    );
  }

  const times: readonly number[] = [...new Set([
    start,
    ...[
      ...phases.clock.instants.map(({ time }) => time),
      ...(context.beneath ?? []).flatMap((part) => part.tracks.flatMap(trackTimes)),
    ].filter((time) => start < time && time < end),
    end,
  ])].sort((a, b) => a - b);
  const keys: IKey[] = [];
  const fitted: readonly IKey[] = times.map((time) => fit(time, chord(time)));
  for (let i: number = 0; i + 1 < fitted.length; ++i) {
    const first: IKey = fitted[i]!;
    keys.push(first);
    refine(first, fitted[i + 1]!, 0);
  }
  keys.push(fitted.at(-1)!);

  function refine(first: IKey, last: IKey, depth: number): void {
    const time: number = (first.time + last.time) / 2;
    const wanted: number = chord(time);
    const linear: readonly number[] = first.travel.map(
      (value, i) => (value + last.travel[i]!) / 2,
    );
    const interpolated: number = discreteChord(linear);
    if (Math.abs(interpolated - wanted) <= tolerance / 2) return;
    if (depth === 12) refuse(time, wanted, interpolated - tolerance, interpolated + tolerance);
    const middle: IKey = fit(time, wanted);
    refine(first, middle, depth + 1);
    keys.push(middle);
    refine(middle, last, depth + 1);
  }

  const knots: readonly number[] = keys.map((key) => key.time);
  const after: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    knots.length,
    (index) => knots[index]!,
  );
  const curves = hinges.map((hinge, index) => ({
    prop,
    articulation: hinge.id,
    travel: {
      times: knots,
      width: 1 as const,
      degree: 1 as const,
      coefficients: keys.slice(0, -1).flatMap((key, i) => {
        const next: IKey = keys[i + 1]!;
        const value: number = key.travel[index]!;
        return [value, (next.travel[index]! - value) / (next.time - key.time)];
      }),
    },
  }));
  const unseat = AutoMovieEngineRigidTransform.inverse(held.frame);
  const filmEnd: number = context.offset + end;
  return prepareHumanPart({
    drives: curves,
    contacts: [{
      ...humanCustodyGrip(side, prop, 0, 1),
      inHand(ratio, shown, shownAt): IAutoMovieRigidTransform {
        const t: number = ratio * phases.end;
        if (t < start) return IDENTITY;
        const time: number = Math.min(end, t);
        const hand: IAutoMovieRigidTransform =
          (t <= end ? shown : shownAt?.(filmEnd)) ?? grip(time);
        const planted: IAutoMovieVector3 = plant(time).position;
        const i: number = Math.min(keys.length - 2, after(time) - 1);
        const at: number = time - knots[i]!;
        const travel: readonly number[] = curves.map(({ travel }) =>
          travel.coefficients[2 * i]! + at * travel.coefficients[2 * i + 1]!,
        );
        const [bottom, top] = moveMaterial(stateOf(travel));
        const rest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(hand.rotation, held.frame.rotation);
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rest, AutoMovieEngineVector3.subtract(top!.position, bottom!.position),
        );
        const target: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hand.position, planted);
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineMath.rotationBetween(axis, target), rest,
        );
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          planted, AutoMovieEngineQuaternion.rotateVector(rotation, bottom!.position),
        );
        const offset: IAutoMovieRigidTransform =
          AutoMovieEngineRigidTransform.prepareRelative(hand)({ position, rotation });
        return AutoMovieEngineRigidTransform.prepareCompose(offset)(unseat);
      },
    }],
    holds: [humanHeldHold(context, held)],
  });

  function refuse(time: number, distance: number, minimum: number, maximum: number): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "plant",
      value: distance,
      feasible: { kind: "range", minimum, maximum, unit: "m" },
      reason: `the pole cannot join its plant and grip at ${time} s across ${distance} m`,
      fix: "stage the plant and top hand within the pole's usable chord range",
    });
  }
}

interface IKey {
  time: number;
  travel: readonly number[];
}

/** Bind refinement to the keys the incoming pose already declares. */
function trackTimes(track: IAutoMovieMotionHumanPreparedTrack): readonly number[] {
  switch (track.type) {
    case "root":
    case "limb":
    case "prop":
      return [...track.position.times, ...track.rotation.times];
    case "joint":
      return track.angles.times;
    case "aim":
    case "compression":
    case "goals":
    case "level":
    case "posture":
      return [track.start, track.end];
  }
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform =
  { position: ZERO, rotation: AutoMovieEngineQuaternion.identity() };
