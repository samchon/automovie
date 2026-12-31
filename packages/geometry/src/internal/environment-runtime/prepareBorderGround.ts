import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGroundSlope } from "../graded-ground/IGroundSlope";
import { boundGroundTriangle } from "../graded-ground/boundGroundTriangle";
import { groundClipDistance } from "../graded-ground/groundClipDistance";
import { prepareGradedGround } from "../graded-ground/prepareGradedGround";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";

/**
 * Prepare the ground of one height rule for questions along a border.
 *
 * Its readers answer about a stretch of the border between two neighbouring stations of
 * `terrainBorderStations`, so a stretch lies within one cell of a lattice.
 */
export function prepareBorderGround(
  rule: IAutoMovieHeightRule,
): prepareBorderGround.IReader {
  if (rule.kind === "graded") {
    const ground = prepareGradedGround(rule);
    const clip: number = groundClipDistance(rule.extent);
    return {
      height: (x, z) => ground.at(x, z).value,
      probe: (x, z, inward) => {
        const slope: IGroundSlope = ground.at(x, z);
        const { value: height, across, sides } = slope;
        if (!sides) return { height, climb: slope };
        // A crease that runs along the border has one climb on each side of it.
        return {
          height,
          climb: across ? sides[inward.x * across.x + inward.z * across.z > 0 ? 1 : 0]! : null,
        };
      },
      // The bound holds in the whole right triangle over the stretch, and so on the stretch,
      // which is its long side.
      stray: (from, to) => {
        const dx: number = (to.x - from.x) / 2;
        const dz: number = (to.z - from.z) / 2;
        return boundGroundTriangle(ground, [
          from.x, from.z, to.x, to.z, from.x + dx - dz, from.z + dz + dx,
        ], clip);
      },
      tolerance: rule.tolerance,
    };
  }
  const ground = prepareGroundRule(rule);
  return {
    height: ground.height,
    probe: (x, z) => {
      const { height, normal } = ground.sample(x, z);
      return {
        height,
        climb: normal && { x: -normal.x / normal.y, z: -normal.z / normal.y },
      };
    },
    // A line through one cell of a lattice climbs as a parabola, which is farthest from its
    // chord at the middle.
    stray: rule.kind === "heightfield"
      ? (from, to) => Math.abs(
          ground.height((from.x + to.x) / 2, (from.z + to.z) / 2) -
          (ground.height(from.x, from.z) + ground.height(to.x, to.z)) / 2,
        )
      : () => 0,
    tolerance: Infinity,
  };
}

export namespace prepareBorderGround {
  /** A world place in the plan, or a direction in it. */
  export type IPlace = Pick<IGroundSlope, "x" | "z">;

  /** The ground of one side of a border. */
  export interface IReader {
    /** Height at a place, metres. */
    readonly height: (x: number, z: number) => number;

    /**
     * Read the height with the climb for each metre along `+X` and `+Z`, taken from the side
     * that the plan direction `inward` leads to. The climb is null where the ground has none.
     */
    readonly probe: (
      x: number,
      z: number,
      inward: IPlace,
    ) => { readonly height: number; readonly climb: IPlace | null };

    /** Greatest height between the ground and the straight line over a stretch, metres. */
    readonly stray: (from: IPlace, to: IPlace) => number;

    /**
     * Greatest stray of a stretch whose ends and middle tell its height, metres. A graded
     * ground may stray as far as a mesh drawn from it. Any other ground is a parabola there,
     * which the three places fix.
     */
    readonly tolerance: number;
  }
}
