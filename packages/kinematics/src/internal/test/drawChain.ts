import type {
  IAutoMovieRig,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointMotion,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A rig of links in one line: `base`, then `link-1` and so on, each on its own `joint-1` and
 * so on, with the site `tip` at the end of the last one.
 *
 * At rest the chain stands along `+Y` over the origin of `base`, where its first joint lies.
 */
export function drawChain(id: string, joints: readonly drawChain.IJoint[], { sites = [], ...more }: Partial<IAutoMovieRig> = {}): IAutoMovieRig {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  return {
    type: "rig", id, location: { file: "drawn.ts", line: 1, column: 1 }, materials: [{ id: "steel", friction: 0.4 }], ...more,
    links: [{ id: "base", mass: null, solids: [] }, ...joints.map(({ solids = [] }, index) => ({ id: `link-${index + 1}`, mass: null, solids }))],
    joints: joints.map(({ direction = { x: 1, y: 0, z: 0 }, motion, freedom }, index) => ({
      id: `joint-${index + 1}`, parent: index === 0 ? "base" : `link-${index}`, child: `link-${index + 1}`,
      frame: { position: { x: 0, y: joints[index - 1]?.length ?? 0, z: 0 }, rotation: still },
      motion: motion ?? { type: "axes", axes: [{ id: "turn", motion: "turn", direction, range: { least: -170, most: 170 }, rest: 0, ...freedom }] },
    })),
    sites: [{
      id: "tip", surface: { type: "point" },
      on: { type: "link", id: `link-${joints.length}`, frame: { position: { x: 0, y: joints.at(-1)!.length, z: 0 }, rotation: still } },
    }, ...sites],
  };
}
export namespace drawChain {
  /** One link and the joint on which it hangs. */
  export interface IJoint {
    /** From its own joint to the next one or to the tip, metres. */
    readonly length: number;

    /** Unit axis of the hinge. Absent, `+X`. */
    readonly direction?: IAutoMovieVector3;

    /** What differs from a hinge at rest at 0 that turns by 170 degrees to both sides. */
    readonly freedom?: Partial<IAutoMovieRigFreedom>;

    /** Another joint in place of the hinge. */
    readonly motion?: IAutoMovieRigJointMotion;

    /** Solids of the link. Their material is `steel`. */
    readonly solids?: readonly IAutoMovieRigSolid[];
  }
}
