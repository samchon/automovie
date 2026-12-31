import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { ISaggingSpan } from "./ISaggingSpan";
import type { IStandingBodies } from "./IStandingBodies";
import { PART_FRAMES } from "./PART_FRAMES";

/** Orient a rod or slide whose local axis is +Y. */
const AXES = {
  "+x": PART_FRAMES.Y_TO_POS_X_ROLL,
  "-x": PART_FRAMES.Y_TO_NEG_X_ROLL,
  "+y": PART_FRAMES.IDENTITY,
  "-y": PART_FRAMES.Y_TO_NEG_Y,
  "+z": PART_FRAMES.Y_TO_POS_Z,
  "-z": PART_FRAMES.Y_TO_NEG_Z,
} as const;

/**
 * Lay a bar or wire between its supports. The middle carries the slide and
 * the span that follows it. Extensions beyond the supports stay on the frame.
 */
export function saggingSpan(span: ISaggingSpan): {
  readonly body: Pick<IStandingBodies.IBody, "solids" | "sites">;
  readonly bodies: Readonly<Record<string, IStandingBodies.IBody>>;
  readonly joints: Readonly<Record<string, IStandingBodies.IJoint>>;
  readonly bends: readonly IAutoMoviePartAssembly.IBend[];
} {
  const { name, on, middle, along, length, overhang, sag, toward = "-y", rod, sites } = span;
  const sides = [
    { side: 1, hand: "Left", way: `+${along}` },
    { side: -1, hand: "Right", way: `-${along}` },
  ] as const;
  const away = (side: 1 | -1, distance: IStandingBodies.Measure): IStandingBodies.Point => {
    const offset: IStandingBodies.Measure = MEASURE.times(side, distance);
    return along === "x"
      ? [MEASURE.plus(middle[0], offset), middle[1], middle[2]]
      : [middle[0], middle[1], MEASURE.plus(middle[2], offset)];
  };
  const support: IStandingBodies.Measure = MEASURE.times(0.5, length);
  if (sag === undefined) {
    const reach: IStandingBodies.Measure = MEASURE.plus(support, overhang ?? 0);
    return {
      body: {
        solids: {
          [name]: {
            ...rod(MEASURE.times(2, reach)),
            at: away(-1, reach),
            turn: AXES[sides[0].way],
            drawing: span.drawing,
          },
        },
        sites,
      },
      bodies: {},
      joints: {},
      bends: [],
    };
  }
  const leader: string = `${name}Sag`;
  const solids: Record<string, IStandingBodies.Solid> = {};
  const center = `${name}Middle`;
  const bodies: Record<string, IStandingBodies.IBody> = {
    [center]: {
      sites,
      solids: {
        [name]: {
          ...rod(length),
          at: away(-1, support),
          turn: AXES[sides[0].way],
          drawing: span.drawing,
        },
      },
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {
    [leader]: {
      type: "slide",
      parent: on,
      child: center,
      at: middle,
      turn: AXES[toward],
      range: [0, sag],
    },
  };
  if (overhang !== undefined)
    for (const { side, hand, way } of sides)
      solids[`${name}${hand}End`] = {
        ...rod(overhang),
        at: away(side, support),
        turn: AXES[way],
      };
  return {
    body: { solids },
    bodies,
    joints,
    bends: [{ part: `${center}/${name}`, by: leader, form: span.wire ? "linear" : "cubic" }],
  };
}
