import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { supportedPlay } from "../play/supportedPlay";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Walk behind a frame on wheels that never leave the floor, and squeeze both brakes to stop. */
export function rollatorWalk(
  props: rollatorWalk.IProps,
): IAutoMovieMotionHumanPlay {
  const { rollator, route, style, seconds, retain, manner } = props;
  return supportedPlay({
    name: "crutchAndWalkerNuances", decisive: "stop", ...(manner === undefined ? {} : { manner }),
    phases: [
      { name: "reach", length: seconds.reach, fixed: true, event: false },
      {
        // The walk decides its own seconds, and the last of them are under the brakes.
        name: "roll", fixed: true,
        length: { type: "split", of: { type: "operation", operation: { type: "input", name: "support" } }, lead: seconds.brake, exact: true, take: "rest" },
      },
      { name: "brake", length: seconds.brake, fixed: true },
      { name: "stop", length: seconds.settle, fixed: true },
    ],
    base: Base.travel<string>({ armSwing: 0, ...route, start: "roll", end: "stop" }),
    work: [
      Custody.push<string>({
        carrier: rollator, direction: "push", set: "start", start: "roll", end: "stop",
        handles: SIDES.map((side) => ({ side, site: `${side}Grip` })),
        resistance: { type: "weight", load: { share: style.weight }, coefficient: style.rolling },
        ...(retain ? {} : { release: "end" }),
      }),
      ...SIDES.map((side) => Mechanism.drive<string>({
        prop: rollator, articulation: `${side}BrakeLever`,
        keys: [{ time: "brake", travel: 0 }, { time: "stop", travel: style.squeeze, stop: true }, { time: "end", travel: 0, stop: true }],
      })),
    ],
  });
}

/** Companion types of {@link rollatorWalk}. */
export namespace rollatorWalk {
  /** The weight on the frame and the squeeze of its brakes. */
  export interface IStyle {
    /** The share of the walker's weight that rests on the handles. */
    readonly weight: number;

    /** The rolling resistance coefficient of the wheels on the floor. @minimum 0 */
    readonly rolling: number;

    /** Degrees each brake lever is squeezed. */
    readonly squeeze: number;
  }

  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    readonly rollator: string;
    readonly route: IAutoMovieMotionHumanBase.IRoute;
    readonly style: IStyle;

    /** Whether the hands stay on the handles at the end. */
    readonly retain: boolean;
    readonly seconds: { readonly reach: number; readonly brake: number; readonly settle: number };
  }
}
