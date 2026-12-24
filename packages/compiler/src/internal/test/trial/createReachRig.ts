import type { IAutoMovieRig } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/**
 * An arm of hinges at equal distances along Z, each with one coordinate `turn`, and the point `tip`
 * at its end. The hinges are named `h0`, `h1` and so on, from the root on.
 *
 * @param axes The axis about which each hinge turns.
 * @param length Metres from one hinge to the next, and from the last one to the tip.
 * @param rest Degrees at which each hinge rests.
 */
export function createReachRig(id: string, axes: readonly ("x" | "y")[], length: number, rest: number): IAutoMovieRig {
  return {
    type: "rig", id, location: TRIAL_LOCATION,
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "root", mass: null, solids: [] }, ...axes.map((_, index) => ({ id: `h${index}Link`, mass: null, solids: [] }))],
    joints: axes.map((axis, index) => ({
      id: `h${index}`, parent: index === 0 ? "root" : `h${index - 1}Link`, child: `h${index}Link`,
      frame: index === 0 ? TRIAL_ORIGIN : { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: length } },
      motion: {
        type: "axes",
        axes: [{
          id: "turn", motion: "turn", direction: { x: axis === "x" ? 1 : 0, y: axis === "y" ? 1 : 0, z: 0 },
          range: { least: -170, most: 170 }, rest,
        }],
      },
    })),
    sites: [{
      id: "tip", material: "steel", surface: { type: "point" },
      on: { type: "link", id: `h${axes.length - 1}Link`, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: length } } },
    }],
  };
}
