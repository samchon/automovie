import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { SUPPORT_SECONDS } from "../../locomotion/SUPPORT_SECONDS";
import { supportPlan } from "../../locomotion/supportPlan";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import type { ISupportContactPlaced } from "../../support-contacts/ISupportContactPlaced";
import type { ISupportContactStance } from "../../support-contacts/ISupportContactStance";
import type { ISupportPlanKey } from "../../support-contacts/ISupportPlanKey";
import { supportContactPlacements } from "../../support-contacts/supportContactPlacements";
import type { IExtent } from "../../terrain/crossing-surface/IExtent";
import { SWING_BUFFER } from "../../terrain/plan-named-vault-data/SWING_BUFFER";
import type { IVaultFit } from "./IVaultFit";
import type { IVaultSolution } from "./IVaultSolution";
import type { IVaultWaypoint } from "./IVaultWaypoint";
import type { VaultPhase } from "./VaultPhase";
import { vaultMiss } from "./vaultMiss";

/**
 * Keep a contact's identity until its foot leaves or the hand releases.
 * Divide the two floor departures into folding, lifting, crossing, landing
 * and taking the load. The final foot needs no fold and the last third of
 * that transfer releases the palm and brings the body upright.
 *
 * @see https://londonparkour.com/tutorials/step-vault-02/
 * @see https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/src/phase_durations.cc
 */
export function planVaultTransfers(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  frame: IHumanFramePrepared,
  deck: IExtent,
  hand: AutoMovieHumanSide,
  step: IAutoMovieVector3,
  exit: IAutoMovieMotionHumanPosture,
  fit: IVaultFit,
): ReturnType<typeof supportPlan> {
  const stances: ISupportContactStance[] = supportContactPlacements(
    context.params.stances,
  );
  const first: ISupportContactStance = stances[0]!;
  const palm: ISupportContactPlaced = first.contacts.find(
    (contact: ISupportContactPlaced): boolean => contact.part === `${hand}Hand`,
  )!;
  const ground: ISupportContactPlaced[] = first.contacts.filter(
    (contact: ISupportContactPlaced): boolean => contact !== palm,
  );
  const opposite: AutoMovieHumanSide = hand === "left" ? "right" : "left";
  const length: number = context.body.measure.footLength;
  const lift: number = fit.lift;
  const buffer: number = SWING_BUFFER * length;
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: place(foot(first, "left")),
    right: place(foot(first, "right")),
  };
  const keys: ISupportPlanKey[] = [
    {
      name: "start",
      time: 0,
      contacts: ground,
      place,
      legs: [],
      posture: fit.articulate(context.entry.posture, context.entry.pose),
    },
  ];
  const plant: ReturnType<typeof key> = key(
    first.event!,
    SUPPORT_SECONDS,
    [palm, ...ground],
    "ground",
    opposite,
  );
  if (plant !== undefined) return plant;
  for (let index: number = 1; index < stances.length; ++index) {
    const before: ISupportContactStance = stances[index - 1]!;
    const after: ISupportContactStance = stances[index]!;
    const moving: AutoMovieHumanSide = index === 2 ? hand : opposite;
    const still: AutoMovieHumanSide = moving === hand ? opposite : hand;
    const retained: ISupportContactPlaced[] = [palm, foot(before, still)];
    const arriving: ISupportContactPlaced = foot(after, moving);
    const from: IAutoMovieVector3 = frame.local(feet[moving]);
    const to: IAutoMovieVector3 = frame.local(place(arriving));
    const up: IAutoMovieVector3 = {
      x: from.x,
      y: lift,
      z: Math.max(from.z, deck.near - buffer),
    };
    const over: IAutoMovieVector3 = {
      x: to.x,
      y: moving === hand ? deck.height + context.body.measure.thighRadius : lift,
      z: Math.min(to.z, deck.far + buffer),
    };
    const start: number = index * SUPPORT_SECONDS;
    const departing: boolean = index < stances.length - 1;
    const span: number = SUPPORT_SECONDS * (departing ? 5 / 6 : 2 / 3);
    const via: IVaultWaypoint[] = [];
    if (departing)
      via.push({
        name: `fold${index}`, share: 1 / 5, phase: "fold",
        point: { x: from.x, y: (from.y + lift) / 2, z: (from.z + up.z) / 2 },
      });
    via.push({
      name: `lift${index}`,
      share: departing ? 2 / 5 : 1 / 3,
      point: up,
      phase: departing ? "rise" : "split",
    });
    if (moving === hand)
      via.push({
        name: `cross${index}`, share: 3 / 5, phase: "cross",
        point: { x: to.x, y: lift, z: (deck.near + deck.far) / 2 },
      });
    via.push({
      name: `lift${index}Via2`,
      share: departing ? 4 / 5 : 2 / 3,
      point: over,
      phase: moving === hand ? "reach" : "free",
    });
    for (const { name, share, point, phase } of via) {
      feet[moving] = frame.point(point);
      const lifted: ReturnType<typeof key> = key(
        name,
        start + share * span,
        retained,
        phase,
        moving,
      );
      if (lifted !== undefined) return lifted;
    }
    feet[moving] = place(arriving);
    const landed: ReturnType<typeof key> = key(
      `bear${index}`,
      start + span,
      [...retained, arriving],
      moving === hand ? "split" : departing ? "free" : "ground",
      moving,
    );
    if (landed !== undefined) return landed;
    const last: ISupportPlanKey = keys[keys.length - 1]!;
    keys.push({
      ...last, name: after.event!, time: start + SUPPORT_SECONDS,
      ...(index === stances.length - 1
        ? { contacts: after.contacts, posture: fit.articulate(exit) }
        : {}),
    });
  }
  return supportPlan(
    context,
    keys,
    stances.length * SUPPORT_SECONDS,
    context.entry.posture,
    {
      fixedStation: (): boolean => true,
      // Between keys the body keeps the clearance the keys were fitted to.
      stationClearance: fit.clearance,
    },
  );

  function place(contact: ISupportContactPlaced): IAutoMovieVector3 {
    const { target }: ISupportContactPlaced = contact;
    return target !== undefined && target !== "on" && target.kind === "point"
      ? target.at
      : contact.part === palm.part
        ? fit.station
        : step;
  }

  function foot(
    stance: ISupportContactStance,
    side: AutoMovieHumanSide,
  ): ISupportContactPlaced {
    return stance.contacts.find(
      (contact: ISupportContactPlaced): boolean => contact.part === `${side}Foot`,
    )!;
  }

  function key(
    name: string, time: number, contacts: ISupportContactPlaced[],
    phase: VaultPhase, moving: AutoMovieHumanSide,
  ): ReturnType<typeof humanValidationFailure> | undefined {
    // At the two changes of load the shoulder swings around the palm.
    // Give the retained hand and foot a shared guide through the turn.
    const previous: ISupportPlanKey = keys[keys.length - 1]!;
    const transfer: boolean = (phase === "fold" && moving === hand) ||
      (phase === "ground" && previous.time > 0);
    const result: IVaultSolution = fit.solve(
      feet,
      phase,
      moving,
      previous.posture,
      transfer ? previous.posture : undefined,
    );
    if (result.transfer !== undefined) {
      const retained: ISupportContactPlaced[] = contacts.filter(
        (contact: ISupportContactPlaced): boolean => contact.part !== `${moving}Foot`,
      );
      const failure: ReturnType<typeof append> = append(
        `${name}Transfer`,
        (previous.time + time) / 2,
        retained,
        result.transfer,
      );
      if (failure !== undefined) return failure;
    }
    return append(name, time, contacts, result.stance);
  }

  function append(
    name: string,
    time: number,
    contacts: ISupportContactPlaced[],
    result: IAutoMovieMotionHumanBodyFitTypes.IResult,
  ): ReturnType<typeof humanValidationFailure> | undefined {
    const miss: ReturnType<typeof vaultMiss> = vaultMiss(result);
    if (miss !== undefined)
      return humanValidationFailure(context, [{
        kind: "reach", axis: "stances", value: name,
        reason: `${name} misses a vault goal by ${miss.point.toFixed(1)} mm and ${miss.turn.toFixed(1)} degrees`,
        fix: "bring the approach closer to the top or lower the obstacle",
      }], time);
    keys.push({
      name,
      time,
      contacts,
      posture: result.posture,
      place,
      legs: [],
    });
    return undefined;
  }
}
