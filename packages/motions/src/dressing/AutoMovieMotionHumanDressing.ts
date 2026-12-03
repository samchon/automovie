import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";

/** Action templates for dressing. */
export namespace AutoMovieMotionHumanDressing {
  /**
   * Close or open one button or zip on a fixed rigid prop.
   *
   * For a button, bind a spherical collider and its outward working face to
   * an independent slider. The same prop supplies a stationary circular
   * aperture with +Y toward the hand. Closing ends at the upper stop and
   * opening at the lower. The stroke must carry the sphere clear across the
   * aperture within the rigid film tolerance.
   *
   * A flat button already oriented edge-on uses a slider-owned box and two
   * named face centres, as in `AutoMovieMotionHumanHand.fasten`. Its opening
   * is a rectangular aperture on the stationary placket material.
   * A turning flat button also names the hinge and stop angles in `fastener.turn`.
   * The hand follows the coupled rotation and translation through the opening.
   *
   * For a zip, name the independent slider and two opposed sites riding it,
   * thumb first. The stroke follows the chain as in YKK's usage guidance.
   * Closing ends at the lower stop and opening at the upper. `travel` sets an
   * absolute endpoint in metres within the stops.
   *
   * The direction defaults to `close` and the working hand to the right.
   * `steady` lets the other index finger brace a stationary site during the
   * stroke. The brace may belong to a second fixed rigid prop.
   * The approach uses Fitts's law for the entry wrist's distance to the
   * working face. The return uses free transport over that distance. Skill
   * sets both times, and tempo scales them and the supplied positive stroke
   * duration. The seed leaves the pinch and slider path fixed.
   *
   * `stroke` and `pinched` mark contact. `relax` and the decisive `fastened`
   * mark stroke completion and release. The hands return by `end`. An
   * inertialized cut into another act is available from `relax`.
   *
   * Worn or deforming material requires live garment geometry and clearance.
   * Use {@link separatingZip} for a fixed one-way retainer and pin.
   *
   * @param context The occurrence with the fastener, direction, stroke duration
   *   and optional working hand and brace.
   * @returns The prepared action, including the persistent slider drive.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `phases[1].length` for
   *   negative duration, `at` for zero stroke time, `fastener.travel` for
   *   a slider outside its stops or `fastener.turn` for an invalid hinge stroke.
   *   `affordance` on `fastener.button`,
   *   `fastener.opening`, `fastener.pull`, `fastener.articulation` or `steady`
   *   for incompatible fixtures, sites or clearance. `reach` on `fastener`
   *   when a hand cannot reach the pinch or either endpoint of the stroke.
   * @throws {Error} When a timing target names a missing entity, link or site.
   * @see https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx
   * @mechanics delegated
   */
  export function fasten(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
  ): IAutoMovieMotionHumanPrepared {
    const { fastener, direction, steady, duration } = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const pinched: IAutoMovieMotionFrameTargetSite =
      fastener.type === "zip" ? fastener.pull[0] : fastener.button;
    const reach: number = AutoMovieMotionHumanFrame.prepareDistance(context, {
      from: { type: "link", link: `${side}Hand` },
      to: pinched,
    })(0);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "stroke" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: 0 },
          event: false,
        },
        { name: "stroke", length: duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "fasten",
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.fasten(context, {
          phases,
          side,
          fastener,
          ...(direction === undefined ? {} : { direction }),
          ...(steady === undefined ? {} : { steady }),
          start: "start",
          time: "stroke",
          holdEnd: "relax",
          end: "end",
        }),
      ],
      decisive: "fastened",
    });
  }

  /** The fixed zipper's geometry, direction and authored phase lengths. */
  export interface ISeparatingZip
    extends Omit<
      IAutoMovieMotionHumanHand.ISeparatingZip,
      "phases" | "start" | "first" | "transfer" | "finish"
    > {
    /** Seconds to reach the first fastener. */
    approach: number;

    /** Seconds for the first slider to reach its stop. */
    firstStroke: number;

    /** Seconds for the second slider to reach its stop. */
    secondStroke: number;

    /** Seconds to hold the final pinches. */
    settle: number;
  }

  /**
   * Close or separate the two halves of a straight zipper on a fixed prop.
   *
   * On closing, `pinHeld` starts insertion, `pinSeated` starts the pull,
   * and `zipClosed` marks the closed stop. On opening, `pullHeld` starts
   * the pull, `pullReturned` starts extraction, and `pinRemoved` marks the
   * withdrawn stop. All phase lengths are authored in seconds.
   *
   * @param context The occurrence with retainer, pin, pull and timing.
   * @returns The prepared strokes and the held endpoint.
   * @throws {AutoMovieMotionHumanRefusal} For incompatible geometry, timing,
   *   entry state or reach, as in `AutoMovieMotionHumanHand.separatingZip`.
   * @mechanics delegated
   */
  export function separatingZip(
    context: IAutoMovieMotionHumanActionContext<ISeparatingZip>,
  ): IAutoMovieMotionHumanPrepared {
    const { approach, firstStroke, secondStroke, settle, ...zip }: ISeparatingZip =
      context.params;
    const decisive: string = zip.direction === "close"
      ? "zipClosed"
      : "pinRemoved";
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "first", length: firstStroke, fixed: true, event: false },
        { name: "transfer", length: secondStroke, fixed: true, event: false },
        { name: "finish", length: settle, fixed: true, event: false },
      ],
      names: { end: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "fasten",
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.separatingZip(context, {
          ...zip,
          phases,
          start: "start",
          first: "first",
          transfer: "transfer",
          finish: "finish",
        }),
      ],
      decisive,
    });
  }
}
