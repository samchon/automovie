import type { IAutoMovieRig, IAutoMovieRigCoupling, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieRigSite, IAutoMovieVector3 } from "@automovie/interface";

const [ORIGIN, UPRIGHT] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }] as const;

/**
 * A body on wheels that run along its `+X`.
 *
 * Each wheel turns on the hinge `hub-<id>`, whose axis is `+Z`, and its site is `tread-<id>`. One
 * with a trail hangs on the upright hinge `fork-<id>`, behind whose axis it runs. No hinge has a
 * range.
 */
export function drawCart(wheels: readonly drawCart.IWheel[], couplings: readonly IAutoMovieRigCoupling[] = []): IAutoMovieRig {
  const links: IAutoMovieRigLink[] = [{ id: "bed", mass: null, solids: [] }];
  const joints: IAutoMovieRigJoint[] = [];
  const sites: IAutoMovieRigSite[] = [];
  const join = (id: string, parent: string, child: string, position: IAutoMovieVector3, direction: IAutoMovieVector3): void => {
    joints.push({
      id, parent, child, frame: { position, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction, range: null, rest: 0 }] },
    });
  };
  for (const { id, radius, at = ORIGIN, trail } of wheels) {
    if (trail !== undefined) {
      links.push({ id: `arm-${id}`, mass: null, solids: [] });
      join(`fork-${id}`, "bed", `arm-${id}`, at, { x: 0, y: 1, z: 0 });
    }
    links.push({
      id: `wheel-${id}`, mass: null,
      solids: [{
        id: `tyre-${id}`, kind: "cylinder", material: "rubber", radius, halfLength: radius / 5,
        transform: { position: ORIGIN, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
      }],
    });
    join(`hub-${id}`, trail === undefined ? "bed" : `arm-${id}`, `wheel-${id}`, trail === undefined ? at : { x: -trail, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    sites.push({
      id: `tread-${id}`, on: { type: "link", id: `wheel-${id}`, frame: { position: ORIGIN, rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } },
      surface: { type: "solid", solid: `tyre-${id}` }, rolls: { x: 1, y: 0, z: 0 },
    });
  }
  return {
    type: "rig", id: "cart", location: { file: "carts.ts", line: 1, column: 1 },
    materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links, joints, sites, couplings,
  };
}
export namespace drawCart {
  /** One wheel. */
  export interface IWheel {
    /** Its name. */
    readonly id: string;

    /** Metres. */
    readonly radius: number;

    /** Its hub in the bed, or the hinge of its fork. Absent, the origin. */
    readonly at?: IAutoMovieVector3;

    /** Metres by which it runs behind the hinge of its fork. Absent, it has none. */
    readonly trail?: number;
  }
}
