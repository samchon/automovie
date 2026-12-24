import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand as Hand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide as Side } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { posedDigit } from "../hand/posedDigit";
import { workPlay } from "../work/workPlay";

/** Walk by listed steps with the tip of a held cane on the far side of every landing foot. */
export function caneWalk(props: caneWalk.IProps): IAutoMovieMotionHumanPlay {
  const { cane, hand, lead, steps, aheadMetres, touching, style, seconds, probe, manner } = props;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    { name: "start", length: seconds.ready, fixed: true },
  ];
  // The feet stand on both sides of the first place, at the height of the floor.
  const entered: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    y: { from: { type: "site", site: "soleLeft" } },
  };
  const tip = (
    of: IAutoMovieMotionFrameTarget,
    side: AutoMovieHumanSide | "middle",
    up: number,
  ): IAutoMovieMotionFrameTarget => {
    const sign: number = side === "middle" ? 0 : side === "left" ? 1 : -1;
    return {
      type: "proportional",
      of,
      axes: "of",
      x: {
        shares: { shoulderHalfWidth: sign },
        metres: sign * style.marginMetres / 2,
      },
      z: { metres: aheadMetres },
      ...(up === 0 ? {} : { y: { metres: up } }),
    };
  };
  const at = (
    time: string,
    target: IAutoMovieMotionFrameTarget,
    touch: boolean,
  ): Stage => ({
    type: "goal", start: time, end: time, ...(touch ? { touch: true } : {}),
    goal: {
      effector: { type: "held", prop: cane, site: "tip" }, target, align: "contact",
      // The point is met and the shaft leans as the hand asks.
      freedom: { type: "cone", axis: { x: 0, y: 1, z: 0 }, from: 0, to: style.slant },
    },
  });

  const arc: number = touching ? style.arcMetres : 0;
  // Both feet are down for a share of the step, and the tip is in the middle halfway through the rest.
  const support: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: seconds.step,
    share: style.support,
  };
  const half: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: { type: "split", of: seconds.step, lead: support, take: "rest" },
    share: 1 / 2,
  };
  const landing = (index: number): AutoMovieHumanSide => index % 2 === 0
    ? lead
    : Side.other(lead);
  const stages: Stage[] = [at("leave1", tip(entered, lead, 0), true)];
  for (const [index, place] of steps.entries()) {
    const k: number = index + 1;
    const last: boolean = k === steps.length;
    phases.push(
      { name: `leave${k}`, length: half, fixed: true },
      { name: `cross${k}`, length: half, fixed: true },
      {
        name: `strike${k}`,
        length: !last
          ? support
          : probe === undefined
            ? seconds.settle
            : probe.seconds,
        fixed: true,
      },
    );
    stages.push(
      at(
        `cross${k}`,
        tip(
          {
            type: "between",
            a: steps[index - 1] ?? entered,
            b: place,
            axes: "b",
          },
          "middle",
          arc,
        ),
        arc === 0,
      ),
      at(`strike${k}`, tip(place, Side.other(landing(index)), 0), true),
    );
  }
  if (probe !== undefined) {
    const raised: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: probe.target,
      axes: "of",
      y: { metres: probe.liftMetres },
    };
    const tapped: IAutoMovieMotionHumanPhases.Length = {
      type: "part",
      of: probe.seconds,
      share: 1 / 2,
    };
    phases.push(
      { name: "tap1", length: tapped, fixed: true },
      { name: "lift", length: tapped, fixed: true },
      { name: "tap2", length: seconds.settle, fixed: true },
    );
    stages.push(
      at("tap1", probe.target, true),
      at("lift", raised, false),
      at("tap2", probe.target, true),
    );
  }
  return workPlay({
    name: "whiteCaneSweepWalk", decisive: "strike1", ...(manner === undefined ? {} : { manner }),
    base: Base.footwork<string>({
      start: "start", end: "end", lift: { stature: style.lift },
      steps: steps.map((place, index) => {
        const side: AutoMovieHumanSide = landing(index);
        return {
          side, point: "sole", leave: `leave${index + 1}`, time: `strike${index + 1}`,
          target: { type: "proportional", of: place, axes: "of", x: { shares: { hipHalfWidth: side === "left" ? style.stance : -style.stance } } },
        };
      }),
    }),
    beats: [{
      phases,
      operations: [
        Reach.arm<string>({ side: hand, start: "start", stages }),
        // The index finger lies along the shaft and the others stay on the handle.
        Hand.sequence<string>({
          side: hand, prop: cane, start: "start", keys: [{ time: "leave1", digits: [posedDigit("index", style.index)], stop: true }],
        }),
      ],
    }],
  });
}

/** Companion types of {@link caneWalk}. */
export namespace caneWalk {
  /** The sizes of the walk and the sweep. */
  export interface IStyle {
    /** Metres the sweep is wider than the shoulders, both sides together. */
    readonly marginMetres: number;

    /** Metres the tip clears the floor in the middle of an arc from touch to touch. */
    readonly arcMetres: number;

    /** The share of a step with both feet down. */
    readonly support: number;

    /** Hip half-widths of a foot from the middle of the way. */
    readonly stance: number;

    /** The height of a step, a share of the stature. */
    readonly lift: number;

    /** Degrees of the index finger along the shaft, from the knuckle to the tip. */
    readonly index: readonly [number, number, number];

    /** Degrees the shaft may lean from upright. */
    readonly slant: number;
  }

  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    readonly cane: string;
    readonly hand: AutoMovieHumanSide;
    readonly lead: AutoMovieHumanSide;
    readonly steps: readonly IAutoMovieMotionFrameTarget[];
    readonly aheadMetres: number;

    /** Whether the tip leaves the floor between its two sides. */
    readonly touching: boolean;
    readonly style: IStyle;
    readonly seconds: { readonly ready: number; readonly step: number; readonly settle: number };
    readonly probe?: { readonly target: IAutoMovieMotionFrameTarget; readonly liftMetres: number; readonly seconds: number };
  }
}

type Stage = IAutoMovieMotionHumanReach.IStage<string>;
