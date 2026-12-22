import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IHumanAction } from "../human-action/IHumanAction";
import { massCentre } from "../human-support/massCentre";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/**
 * State the force with which a carrier resists the hands that move it.
 *
 * It acts on the hands against the travel from the start to the end of it. A
 * carrier that does not move is pressed away from the body or hauled towards it.
 * The common solve finds the lean that holds it.
 *
 * With a `set` instant the lean grows until the carrier starts. Without one it
 * opens there, and the mass centre `c` follows the point `x` at which the body
 * would be in balance as an inverted pendulum does, `c' = w (x - c)` with
 * `w = sqrt(g / height)` (Pratt et al., Capture Point: A Step toward Humanoid
 * Push Recovery, Humanoids 2006).
 *
 * @param props.owner The performer as the travel starts.
 * @param props.mass Kilograms of the carrier itself, undefined where they are not measured.
 * @param props.travel How far the carrier goes from the start to the end.
 * @param props.hands The point between the hands at a film second.
 * @returns Null for a carrier without resistance and for a body without measured masses, which has no balance to keep.
 */
export function prepareHaulForce({ push, rig, owner, mass, travel, set, start, end, hands }: {
  readonly push: Extract<IHumanAction.Part, { type: "custodyPush" }>["props"];
  readonly rig: IRig;
  readonly owner: Reader.ISubject;
  readonly mass: number | undefined;
  readonly travel: Vector;
  readonly set: number;
  readonly start: number;
  readonly end: number;
  hands(second: number): Vector;
}): IAutoMovieResult<IBodyLoad.IForce | null, IAutoMovieCompilerFinding, null> {
  const { carrier, direction, resistance } = push;
  const body = owner.bones && massCentre(rig, owner.bones);
  const newtons: number | string = force();
  if (typeof newtons === "string")
    return motionFailure("motion.custody", "reference", carrier, "a resistance of measured masses", newtons, ["resistance"]);
  if (!body || newtons === 0) return { success: true, value: null };
  const ahead: Vector = V.horizontal(V.subtract(hands(start), owner.root.position));
  const way: Vector = V.length(V.horizontal(travel)) > 0 ? V.horizontal(travel) : direction === "push" ? ahead : V.scale(ahead, -1);
  if (V.length(way) === 0) return motionFailure("motion.custody", "reference", carrier, "handles beside the body",
    "The handles lie straight over the body, so nothing tells which way it presses.", ["direction"]);
  const back: Vector = V.scale(V.normalize(way), -newtons);
  const { share } = Sampling.prepareMinimumJerk();
  const rate: number = Math.sqrt(Gravity.STANDARD / body.centre.y);
  return { success: true, value: {
    start: set, acts: start, end,
    at: (second) => ({ newtons: back, point: hands(second) }),
    share: (second) => set < start ? second < start ? share((second - set) / (start - set)) : 1
      : 1 - Math.exp(-rate * Math.max(0, second - start)),
  } };

  /** The newtons along the travel, or what is not known of them. */
  function force(): number | string {
    if (resistance.type === "force") return resistance.newtons;
    const { load, coefficient } = resistance;
    if (typeof coefficient !== "number") return "The resistance coefficient is not resolved.";
    if (mass === undefined) return "The carrier has no measured mass of its own.";
    if (typeof load !== "number" && !body) return "The body whose mass the load is a share of is not measured.";
    return coefficient * Gravity.STANDARD * (mass + (typeof load === "number" ? load : load.share * body!.mass));
  }
}
