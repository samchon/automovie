import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE as M } from "../authored-measures/MEASURE";
import type { ISaggingSpan } from "./ISaggingSpan";
import type { IStandingBodies } from "./IStandingBodies";
import { PART_FRAMES } from "./PART_FRAMES";
import { followingJoint } from "./followingJoint";

type Coupling = NonNullable<
  NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]
>[number];

/**
 * How steeply each quarter of either half climbs from the middle to its support, metres of
 * rise for one of the sag, before its length is counted.
 *
 * An even bar on two supports with a load in its middle lies `3 u - 4 u^3` of the sag under
 * them at the share `u` of its length. These are the differences of that between the eighths.
 */
const BAR: readonly number[] = [0.0859375, 0.2265625, 0.3203125, 0.3671875];

type Axis = readonly [x: number, y: number, z: number];

/** The six ways along the axes of the model, and the turn that brings `+Y` along each. */
const WAYS: readonly {
  readonly way: ISaggingSpan.Way;
  readonly to: Axis;
  readonly turn: IStandingBodies.Turn;
}[] = [
  { way: "+x", to: [1, 0, 0], turn: PART_FRAMES.Y_TO_POS_X_ROLL },
  { way: "-x", to: [-1, 0, 0], turn: PART_FRAMES.Y_TO_NEG_X_ROLL },
  { way: "+y", to: [0, 1, 0], turn: PART_FRAMES.IDENTITY },
  { way: "-y", to: [0, -1, 0], turn: PART_FRAMES.Y_TO_NEG_Y },
  { way: "+z", to: [0, 0, 1], turn: PART_FRAMES.Y_TO_POS_Z },
  { way: "-z", to: [0, 0, -1], turn: PART_FRAMES.Y_TO_NEG_Z },
];

const wayOf = (way: ISaggingSpan.Way): (typeof WAYS)[number] =>
  WAYS.find((row) => row.way === way)!;

/** The turn onto the axis square to two ways, right-handed from the first to the second. */
const square = (first: ISaggingSpan.Way, second: ISaggingSpan.Way): IStandingBodies.Turn => {
  const [a, b] = [wayOf(first).to, wayOf(second).to];
  const across: Axis = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  return WAYS.find(({ to }) => to.every((value, k) => value === across[k]))!.turn;
};

/**
 * Lay a bar or a wire between two supports, rigid or as links that follow its sag.
 *
 * A sagging one is a chain from its middle out to both supports. The middle slides away, and
 * each link comes back in the ratio that the curve of the bar gives it, so its outer ends
 * stay level with their supports and draw into them by the little that the curve is longer.
 * What runs on beyond a support stays where it is.
 *
 * @returns What to add to the body `on`, and the bodies, joints and couplings to add beside it.
 */
export function saggingSpan(span: ISaggingSpan): {
  readonly body: Pick<IStandingBodies.IBody, "solids" | "sites">;
  readonly bodies: Readonly<Record<string, IStandingBodies.IBody>>;
  readonly joints: Readonly<Record<string, IStandingBodies.IJoint>>;
  readonly couplings: readonly Coupling[];
} {
  const { name, on, middle, along, length, overhang, sag, toward = "-y", rod, sites } = span;
  const sides = [
    { side: 1, hand: "Left", way: `+${along}` },
    { side: -1, hand: "Right", way: `-${along}` },
  ] as const;
  const away = (side: 1 | -1, distance: IStandingBodies.Measure): IStandingBodies.Point => {
    const offset: IStandingBodies.Measure = M.times(side, distance);
    return along === "x"
      ? [M.plus(middle[0], offset), middle[1], middle[2]]
      : [middle[0], middle[1], M.plus(middle[2], offset)];
  };
  const support: IStandingBodies.Measure = M.times(0.5, length);
  if (sag === undefined) {
    const reach: IStandingBodies.Measure = M.plus(support, overhang ?? 0);
    return {
      body: {
        solids: {
          [name]: {
            ...rod(M.times(2, reach)),
            at: away(-1, reach),
            turn: wayOf(sides[0].way).turn,
            drawing: span.drawing,
          },
        },
        sites,
      },
      bodies: {},
      joints: {},
      couplings: [],
    };
  }
  const rises: readonly number[] = span.wire === true ? [1] : BAR;
  const link: IStandingBodies.Measure = M.times(0.5 / rises.length, length);
  const leader: string = `${name}Sag`;
  const solids: Record<string, IStandingBodies.Solid> = {};
  const bodies: Record<string, IStandingBodies.IBody> = { [`${name}Middle`]: { sites } };
  const joints: Record<string, IStandingBodies.IJoint> = {
    [leader]: {
      type: "slide",
      parent: on,
      child: `${name}Middle`,
      at: middle,
      turn: wayOf(toward).turn,
      range: [0, sag],
    },
  };
  const couplings: Coupling[] = [];
  for (const { side, hand, way } of sides) {
    const { turn } = wayOf(way);
    if (overhang !== undefined)
      solids[`${name}${hand}End`] = { ...rod(overhang), at: away(side, support), turn };
    // The turn that brings the way out of the middle back against the sag.
    const climb: IStandingBodies.Turn = square(toward, way);
    let parent: string = `${name}Middle`;
    // How steep each link stands at the full sag, where the ends are level with the supports.
    const slopes: readonly IStandingBodies.Measure[] = rises.map((rise) =>
      M.arcsine(M.over(M.times(rise, sag), link)));
    for (const [k, slope] of slopes.entries()) {
      const child: string = `${name}${hand}${k + 1}`;
      const at: IStandingBodies.Point = away(side, M.times(k, link));
      // Degrees for a metre of the sag, over those of the link before it.
      const ratio: IStandingBodies.Measure = M.over(M.less(slope, slopes[k - 1] ?? 0), sag);
      const joint: string = `${child}Bend`;
      bodies[child] = { solids: { [child]: { ...rod(link), at, turn } } };
      joints[joint] = {
        type: "hinge",
        parent,
        child,
        at,
        turn: climb,
        range: [0, M.times(ratio, sag)],
        drive: "follower",
      };
      couplings.push(followingJoint(joint, leader, ratio));
      parent = child;
    }
  }
  return { body: { solids }, bodies, joints, couplings };
}
