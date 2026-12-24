import { AutoMovieArchetypePullUpBar, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import type { barFeatures } from "../feature/barFeatures";
import { socialActCase } from "./socialActCase";

/**
 * A concrete landing overhead with a pipe along its edge. Whoever hangs from the pipe has
 * free air before the body and a floor to climb onto.
 */
export namespace raisedLedge {
  /** The prop of the pipe. */
  export const PIPE: string = "apparatus";

  /** The prop of the landing. */
  export const LANDING: string = "landing";

  /** The pipe as a target of the hands. */
  export const RIM = { type: "site", entity: PIPE, site: "bar" } as const satisfies IAutoMovieMotionFrameTargetSite;

  export const GYM_BAR: barFeatures.GymBar = {
    location: here(),
    kind: "gym",
    height: 2.07,
    length: 1.15,
    diameter: 0.031,
    upright: 0.03,
    mass: 27.5,
  };

  export const STAY: barFeatures.HangingEntry = {
    grip: "overhand",
    width: 0.6,
    mount: { reach: 0.4, lift: 0.3, shrug: 0.8 },
    out: 0.8,
    back: 0.7,
    ...AutoMovieMotionHumanBar.PULLS.overhand,
  };

  /** The slab: its thickness, its way along and away from the edge, and the gap of the fingers behind the pipe. */
  const SLAB = { thick: 0.2, length: 2, deep: 1.2, gap: 0.06, mass: 1150 } as const;

  /** The pipe, which runs along `X` over the origin. */
  export function pipe(): IAutoMovieMotionPerformance.IProp {
    return socialActCase.fixture(PIPE, AutoMovieArchetypePullUpBar.create(GYM_BAR), socialActCase.at(0, 0, 0));
  }

  /** The landing behind the pipe, its floor level with it and its edge toward `-Z`. */
  export function landing(): IAutoMovieMotionPerformance.IProp {
    return socialActCase.fixture(LANDING, AutoMovieArchetypeWall.create({
      location: here(), id: LANDING, kind: "low",
      height: SLAB.thick, length: SLAB.length, thickness: SLAB.deep, mass: SLAB.mass,
    }), socialActCase.at(0, GYM_BAR.height - SLAB.thick, SLAB.gap + SLAB.deep / 2, 180));
  }

  /**
   * A place on the landing's floor, metres to the left of who faces it and in from its
   * edge, toes away from the edge.
   */
  export function onTop(x: number, inward: number): IAutoMovieMotionFrameTargetOffset {
    return {
      type: "offset",
      of: { type: "site", entity: LANDING, site: "top" },
      // The edge's frame faces out over the drop, so the sole turns half round from it.
      transform: { position: { x, y: 0, z: inward }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      axes: "world",
    };
  }

  /** The two hands on the pipe. */
  export function grips(): ReturnType<typeof AutoMovieMotionHumanBar.grips> {
    return AutoMovieMotionHumanBar.grips({ bar: RIM, grip: STAY.grip, width: STAY.width });
  }

  /** Take the pipe, pull up once and stay hanging from it. */
  export function hung(): AutoMovieMotionHumanChainCore {
    return AutoMovieMotionHumanChain.subject("a").play({
      id: "takeRim",
      location: here(),
      ...AutoMovieMotionHumanBar.pullUp({ ...STAY, bar: RIM, count: 1 }),
    });
  }
}
