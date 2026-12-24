import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { assembleGait } from "./assembleGait";
import { carryCapture } from "./carryCapture";
import { layPressure } from "./layPressure";
import { measureWeightShift } from "./measureWeightShift";
import { outlineSoles } from "./outlineSoles";
import { placeLevel } from "./placeLevel";
import { prepareSway } from "./prepareSway";
import { resolveFastestWalk } from "./resolveFastestWalk";
import { settleRoot } from "./settleRoot";
import { soleHeading } from "./soleHeading";

/**
 * Plan how a standing body answers a push.
 *
 * The push moves the capture point `x + v / w` off the rest. While the soles
 * reach it, the body sways and returns. Otherwise it runs from their edge until a
 * foot lands under it. A step that the leg cannot make that long is followed by
 * the other foot's, and the body falls when the steps lose ground to the capture
 * point (Pratt et al. 2006, Humanoids 200; Koolen et al. 2012, International
 * Journal of Robotics Research 31:1094).
 *
 * @param props.push The second it acts and the speed it gives the centre of mass,
 *   the level impulse over the mass.
 * @param props.outcome The declared answer. The push decides when absent.
 * @param props.tie The foot that steps where both serve alike.
 * @param props.seconds The duration to fill. Through the return to rest when
 *   absent.
 * @returns The outcome, with `tipped`, `caught` and `capture<n>` for a stepped
 *   one. A refusal of an outcome names the metres by which the push denies it,
 *   and one of a duration the missing seconds.
 */
export function planRecovery(props: {
  entry: IGaitStance;
  body: IGaitBody;
  push: { second: number; velocity: IAutoMovieVector3 };
  outcome?: Outcome;
  tie: AutoMovieHumanSide;
  seconds?: number;
}): IAutoMovieResult<IRecovery, Registry.IRelative<string>, null> {
  const { entry, body, push: { second: onset }, outcome, tie, seconds: agreed } = props;
  const velocity: IAutoMovieVector3 = V.horizontal(props.push.velocity);
  const frequency: number = Math.sqrt(Gravity.STANDARD / body.centreHeight);
  const pushed: IAutoMovieVector3 = V.addScaled(
    entry.root.position,
    velocity,
    1 / frequency,
  );
  const planted: readonly IAutoMovieRigidTransform[] = [
    entry.feet.left,
    entry.feet.right,
  ];
  const escape: number = Math3.preparePointHullDistance(outlineSoles(planted, body))(
    pushed,
  );
  function deny(
    metres: number,
    expected: string,
  ): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure(
      "motion.recovery",
      "outcome",
      outcome!,
      expected,
      "The capture point lies " + metres + " metres outside of the soles.",
    );
  }
  if (outcome === "absorb" && escape > 0)
    return deny(escape, "a push whose capture point stays on the soles");
  if (outcome === "fall") return escape > 0 ? { success: true, value: { outcome, plan: null } }
    : deny(escape, "a push whose capture point leaves the soles");

  if (escape === 0 && outcome !== "step") {
    const sway: ReturnType<typeof prepareSway> = prepareSway(
      velocity,
      frequency,
    );
    const seconds: number = agreed ?? onset + sway.seconds;
    function guide(second: number): IGaitRoot {
      const time: number = Math3.clamp(second, onset, Math.max(onset, seconds)) -
        onset;
      return {
        position: V.add(entry.root.position, sway.read(time)),
        heading: entry.root.heading,
      };
    }
    const contacts: IGaitContact[] = (["left", "right"] as const).map((
      side: AutoMovieHumanSide,
    ): IGaitContact =>
      ({ effector: `${side}Foot`, start: 0, end: seconds, place: entry.feet[side], turn: "held" }));
    return {
      success: true,
      value: {
        outcome: "absorb",
        plan: { seconds, contacts, guide, end: guide(seconds), events: [] },
      },
    };
  }

  // Times of the steps count from the push.
  const feet: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = {
    ...entry.feet,
  };
  function land(
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    seconds: number,
  ): ILanding {
    const foot: IAutoMovieRigidTransform = feet[side];
    const stance: IAutoMovieRigidTransform = feet[side === "left"
      ? "right"
      : "left"];
    const hull: readonly IAutoMovieVector3[] = outlineSoles([stance], body);
    const rest: IAutoMovieVector3 = placeLevel(
      { x: 0, y: 0, z: 0 },
      soleHeading(foot),
      { x: body.root.x, y: 0, z: body.root.z },
    ).position;
    // The sole that rests under a point, as near to it as the legs allow.
    function under(point: IAutoMovieVector3): IAutoMovieVector3 {
      const reach: IAutoMovieVector3 = placeLevel(
        { x: 0, y: 0, z: 0 },
        -entry.root.heading,
        V.subtract(
          { ...V.subtract(point, rest), y: foot.position.y },
          stance.position,
        ),
      ).position;
      // Each foot stays on its own side of the other. A leg too short for both
      // keeps the width, since the next foot can mend the length alone.
      const longest: number = LONGEST_STEP * body.hipHeight;
      const sign: number = side === "left" ? 1 : -1;
      const across: number = Math3.clamp(
        sign * reach.x,
        body.soleBreadth,
        longest,
      );
      const along: number = Math.sqrt(longest ** 2 - across ** 2);
      return placeLevel(stance.position, entry.root.heading, {
        x: sign * across,
        y: reach.y,
        z: Math3.clamp(reach.z, -along, along),
      }).position;
    }
    const held: IAutoMovieVector3 = carryCapture({
      point: from,
      aim: from,
      hull,
      frequency,
      seconds,
    });
    // The stance leans the capture point toward where the foot can come down.
    const aim: IAutoMovieVector3 = { ...V.add(under(held), rest), y: from.y };
    const capture: IAutoMovieVector3 = carryCapture({
      point: from,
      aim,
      hull,
      frequency,
      seconds,
    });
    const place: IAutoMovieRigidTransform = {
      position: under(capture),
      rotation: foot.rotation,
    };
    const excess: number = Math3.preparePointHullDistance(outlineSoles([stance, place], body))(
      capture,
    );
    return {
      side,
      place,
      capture,
      excess,
      travel: V.distance(place.position, foot.position),
    };
  }
  // A foot that comes from behind the other makes a whole step of a walk, since
  // one of both always bears. Its shortest time is that of the fastest walk.
  const passing: number = LONGEST_STEP * body.hipHeight /
    resolveFastestWalk(body.hipHeight);
  const steps: IGaitStep[] = [];
  const losses: number[] = [];
  let capture: IAutoMovieVector3 = carryCapture({
    point: pushed,
    aim: pushed,
    hull: outlineSoles(planted, body),
    frequency,
    seconds: REACTION,
  });
  let second: number = REACTION;
  do {
    const last: AutoMovieHumanSide | undefined = steps.at(-1)?.side;
    const other: AutoMovieHumanSide = (last ?? tie) === "left"
      ? "right"
      : "left";
    const swing: number = last ? passing : SWING;
    let next: ILanding = land(last ? other : tie, capture, swing);
    if (!last) {
      const option: ILanding = land(other, capture, swing);
      const gain: number = next.excess - option.excess;
      if (gain > Film.FILM_REFINEMENT ||
          (gain >= -Film.FILM_REFINEMENT &&
            next.travel - option.travel > Film.FILM_REFINEMENT)) next =
            option;
    }
    steps.push({
      side: next.side,
      leave: second,
      land: second + swing,
      place: next.place,
    });
    second += swing;
    feet[next.side] = next.place;
    capture = next.capture;
    losses.push(next.excess);
    // Two steps repeat the same legs, so a loss that two have not cut only grows.
    if (next.excess > 0 && losses.length > 2 && next.excess >= losses.at(-3)!)
      return outcome === "step" ? deny(next.excess, "a push that the steps can outrun")
        : { success: true, value: { outcome: "fall", plan: null } };
  } while (losses.at(-1)! > 0);

  const last: IGaitRoot = settleRoot({
    reference: entry,
    feet,
    heading: entry.root.heading,
  })!;
  // The entered speed moves the mirrored capture point `x - v / w` as far back.
  const first: IGaitRoot = {
    ...entry.root,
    position: V.addScaled(entry.root.position, velocity, -1 / frequency),
  };
  const shift: { last: number } = measureWeightShift({
    spans: layPressure({
      entry,
      steps,
      seconds: second,
      root: body.root,
      rest: last.position,
    }),
    body,
    first,
    last,
  });
  const landed: number = onset + second;
  if (agreed !== undefined && agreed < landed)
    return motionFailure("motion.recovery", "timing", agreed, "at least " + landed + " seconds",
      "The recovery needs " + (landed - agreed) + " more seconds to its last landing.");
  const events: IGaitEvent[] = [
    { name: "tipped", second: (steps[0]!.leave + steps[0]!.land) / 2 },
    { name: "caught", second: steps[0]!.land },
    ...steps.map((step: IGaitStep, k: number): IGaitEvent => ({ name: "capture" + (k + 1), second: step.land })),
  ];
  const answer: IGaitPlan = assembleGait({
    entry,
    body,
    steps,
    events,
    velocity,
    seconds: agreed === undefined ? second + shift.last : agreed - onset,
  });
  return {
    success: true,
    value: {
      outcome: "step",
      plan: {
        ...answer,
        seconds: answer.seconds + onset,
        contacts: answer.contacts.map(
          (contact: IGaitContact): IGaitContact => ({
            ...contact,
            start: contact.start && contact.start + onset,
            end: contact.end + onset,
          }),
        ),
        guide: (at: number): IGaitRoot => answer.guide(at - onset),
        events: events.map(
          (event: IGaitEvent): IGaitEvent => ({
            ...event,
            second: event.second + onset,
          }),
        ),
      },
    },
  };
}

type Outcome = "absorb" | "step" | "fall";

/** A body's answer to a push, with no plan where it goes down. */
interface IRecovery {
  outcome: Outcome;
  plan: IGaitPlan | null;
}

/** One foot's landing and what it leaves the capture point outside of. */
interface ILanding {
  side: AutoMovieHumanSide;
  place: IAutoMovieRigidTransform;
  capture: IAutoMovieVector3;
  excess: number;
  travel: number;
}
// Maki, McIlroy and Perry 1996 and Maki and McIlroy 1997, as tabled in Frontiers
// in Bioengineering and Biotechnology 2021, 9:680883: a foot leaves 0.409 s
// (SD 0.077) after a backward and 0.368 s (SD 0.085) after a forward loss of
// balance, and swings 0.141 s (SD 0.069) and 0.149 s (SD 0.063). Each value is
// the mean of both, which differ by less than their spreads.
const REACTION: number = 0.389;

const SWING: number = 0.145;
