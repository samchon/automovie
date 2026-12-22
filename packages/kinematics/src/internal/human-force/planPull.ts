import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitBody } from "../human-gait/IGaitBody";
import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { IGaitStance } from "../human-gait/IGaitStance";
import { outlineSoles } from "../human-gait/outlineSoles";
import { motionFailure } from "../motion/motionFailure";
import type { IForceAnswer } from "./IForceAnswer";
import { prepareTopple } from "./prepareTopple";

/**
 * Plan how a standing body answers a steady level pull.
 *
 * A pull `F` is balanced where the centre of mass hangs `F / (m w^2)` back
 * against it. A body that holds goes there and returns after the pull by the
 * same critically damped law as {@link prepareSway}. A body that is drawn does
 * not lean, so its capture point runs by `F / (m w^2) (e^(w t) - 1)` until it
 * leaves the soles. There the base breaks and the body goes down along the pull.
 *
 * @param props.pull The seconds between which it acts, and the level acceleration
 *   that it gives the body.
 * @param props.outcome The declared answer. A body holds where its soles let it
 *   when absent.
 * @returns The answer with `braced` at the end of the lean or `kuzushi` where the
 *   base breaks. A refusal names what the pull lacks.
 */
export function planPull(props: {
  entry: IGaitStance;
  body: IGaitBody;
  pull: { start: number; end: number; acceleration: IAutoMovieVector3 };
  outcome?: "resist" | "drawn";
  seconds?: number;
}): IAutoMovieResult<IForceAnswer, Registry.IRelative<string>, null> {
  const { entry, body, pull: { start, end }, outcome, seconds: agreed } = props;
  const acceleration: IAutoMovieVector3 = V.horizontal(props.pull.acceleration);
  const frequency: number = Math.sqrt(Gravity.STANDARD / body.centreHeight);
  const lean: number = V.length(acceleration) / frequency ** 2;
  const direction: IAutoMovieVector3 = V.normalize(acceleration);
  const outside: (point: IAutoMovieVector3) => number =
    Math3.preparePointHullDistance(outlineSoles([entry.feet.left, entry.feet.right], body));
  function refuse(reason: string, value: number): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.recovery", "outcome", value, "a pull that allows the declared answer", reason);
  }
  function plan(seconds: number, events: IGaitPlan["events"], way: (second: number) => { shift: number; speed: number }): IGaitPlan {
    const contacts: IGaitContact[] = (["left", "right"] as const).map((side: AutoMovieHumanSide): IGaitContact =>
      ({ effector: `${side}Foot`, start: 0, end: seconds, place: entry.feet[side], turn: "held" }));
    function guide(second: number): IGaitMotion {
      const { shift, speed } = way(Math3.clamp(second, 0, seconds));
      return { position: V.addScaled(entry.root.position, direction, shift), heading: entry.root.heading,
        velocity: V.scale(direction, second >= 0 && second <= seconds ? speed : 0), turning: 0 };
    }
    return { seconds, contacts, guide, end: guide(seconds), events };
  }

  const excess: number = outside(V.addScaled(entry.root.position, direction, -lean));
  if (outcome === "resist" && excess > 0)
    return refuse("The lean against the pull puts the weight " + excess + " metres outside of the soles.", excess);
  if (outcome !== "drawn" && excess === 0) {
    const rate: number = frequency / Math.sqrt(3);
    // The share of the lean that is left after a time, which only falls.
    const left = (second: number): number => (1 + rate * second) * Math.exp(-rate * second);
    let settling: number = 0;
    if (lean > Film.FILM_REFINEMENT) {
      let high: number = 1 / rate;
      while (lean * left(high) > Film.FILM_REFINEMENT) high *= 2;
      settling = Math3.bracketedCrossing({ f: (second: number): number => Film.FILM_REFINEMENT - lean * left(second),
        past: (value: number): boolean => value >= 0, low: 0, high, tolerance: 1e-9 }).high;
    }
    const seconds: number = agreed ?? end + settling;
    const braced: number = start + settling;
    function way(second: number): { shift: number; speed: number } {
      let shift: number = 0, speed: number = 0;
      for (const [from, sign] of [[start, -1], [end, 1]] as const) if (second > from) {
        const time: number = second - from;
        shift += sign * lean * (1 - left(time));
        speed += sign * lean * rate ** 2 * time * Math.exp(-rate * time);
      }
      return { shift, speed };
    }
    return { success: true, value: { entry, fall: null,
      plan: plan(seconds, braced <= Math.min(end, seconds) ? [{ name: "braced", second: braced }] : [], way) } };
  }

  let far: number = body.soleLength;
  while (outside(V.addScaled(entry.root.position, direction, far)) === 0) far *= 2;
  const edge: number = Math3.bracketedCrossing({
    f: (metres: number): number => outside(V.addScaled(entry.root.position, direction, metres)),
    past: (value: number): boolean => value > 0, low: 0, high: far, tolerance: 1e-9,
  }).high;
  const breaking: number = Math.log1p(edge / lean) / frequency;
  const missing: number = start + breaking - end;
  if (missing > 0) return refuse("The pull ends " + missing + " seconds before the base breaks.", missing);
  function drift(second: number): { shift: number; speed: number } {
    const time: number = Math.max(0, second - start);
    return { shift: lean * (Math.cosh(frequency * time) - 1), speed: lean * frequency * Math.sinh(frequency * time) };
  }
  const broken: number = start + breaking;
  const last = drift(broken);
  const angle: number = Math.asin(Math.min(1, last.shift / body.centreHeight));
  const topple = prepareTopple({ height: body.centreHeight, angle, rate: last.speed / (body.centreHeight * Math.cos(angle)) });
  return { success: true, value: { entry, fall: { direction, topple },
    plan: plan(broken, [{ name: "kuzushi", second: broken }], drift) } };
}
