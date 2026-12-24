import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartInput,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import type { IExerciseLoad } from "./IExerciseLoad";

/**
 * Hold a weight through a set.
 *
 * A weight in one hand, or one in each, rides the hand that holds it, so the arms' own
 * movement carries it. A weight in both hands follows `path` and takes both hands along;
 * without a path it rides the guiding hand and the other hand keeps its grip.
 *
 * @param load What each hand holds.
 * @param path Where a weight in both hands is, and what it rides on in between.
 * @returns The parts and the operands to add to a play whose base is the body's own.
 */
export function exerciseLoad(
  load: IExerciseLoad | undefined,
  path?: exerciseLoad.IPath,
): exerciseLoad.IHeld {
  if (load === undefined) return { parts: [], operands: {} };
  if ("props" in load) return {
    parts: [part("weightLeft", "custodyCarry"), part("weightRight", "custodyCarry")],
    operands: {
      weightLeft: AutoMovieMotionHumanCustody.prepareCarry({
        prop: load.props.left, sides: ["left"], start: "start", end: "end",
      }),
      weightRight: AutoMovieMotionHumanCustody.prepareCarry({
        prop: load.props.right, sides: ["right"], start: "start", end: "end",
      }),
    },
  };
  if ("hand" in load) return {
    parts: [part("weight", "custodyCarry")],
    operands: { weight: AutoMovieMotionHumanCustody.prepareCarry({
      prop: load.prop, sides: [load.hand], start: "start", end: "end",
    }) },
  };
  const { prop, grips, lead = "left" } = load;
  const other = AutoMovieMotionHumanSide.other(lead);
  if (path === undefined) return {
    parts: [part("weight", "custodyCarry")],
    // @todo Waits for a held thing that keeps an attitude while two hands that hold it move:
    //   `orientation: "upright"` is refused. It then replaces the guiding hand's own turn.
    operands: { weight: AutoMovieMotionHumanCustody.prepareCarry({
      prop, sides: [lead, other], start: "start", end: "end",
    }) },
  };
  const middle: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: { type: "site", entity: prop, site: grips.left },
    b: { type: "site", entity: prop, site: grips.right },
  };
  return {
    parts: [part("weight", "custodyMove")],
    operands: { weight: AutoMovieMotionHumanCustody.move<string>({
      prop, lead,
      // @todo Waits for a path that follows any named moving frame between its keys, too.
      //   Today a performer's own site or link is read at the keys only, and any other
      //   frame is refused. The frame here then holds the weight in place on the way.
      frame: path.frame,
      path: path.keys.map(({ time, at }) => ({
        time,
        // The weight itself is where the middle between its grips comes to the place.
        pose: at === "entered" ? { type: "root", entity: prop }
          : { type: "kept", of: { type: "root", entity: prop }, from: middle, to: at },
      })),
      // @todo Waits for a held path that the body helps to reach: a non-empty `recourse` is
      //   refused. `["lower", "lean"]` then brings the hands of any body to the floor.
      recourse: [],
      support: { side: other, site: grips[other], freedom: { type: "fixed" } },
    }) },
  };
}

/** Companion types of {@link exerciseLoad}. */
export namespace exerciseLoad {
  /** The way of a weight held in both hands. */
  export interface IPath {
    /** What the weight rides on between the keys, such as the back or the shoulders. */
    readonly frame: IAutoMovieMotionFrameTarget;

    /** Its places in the order of the clock. */
    readonly keys: readonly IKey[];
  }

  export interface IKey {
    /** The instant. */
    readonly time: string;

    /**
     * The place of the middle between the grips: +X along the handle to the performer's
     * left and +Y out of the handle toward the palms. `entered` is where the weight was as
     * the set began.
     */
    readonly at: IAutoMovieMotionFrameTarget | "entered";
  }

  /** The additions to a play. */
  export interface IHeld {
    /** To add to the law's parts. */
    readonly parts: readonly IAutoMovieMotionHumanPartInput[];

    /** To add to the binding's operands. */
    readonly operands: Readonly<Record<string, IAutoMovieMotionHumanOperand<string>>>;
  }
}

function part(
  name: string,
  operation: "custodyCarry" | "custodyMove",
): IAutoMovieMotionHumanPartInput {
  return { type: "input", name, operation, over: ["base"] };
}
