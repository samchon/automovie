import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/**
 * An axle that carries a wheel on the hinge `hub`, without a range.
 *
 * The axis of the wheel runs along `+Z` of the world at rest. The site `tread` is its whole
 * tyre, and its own `+X` lies along that axis.
 */
export function drawWheel({ kind, radius, offset = ORIGIN, rolls = true }: drawWheel.IProps): IAutoMovieRig {
  const [still, half]: readonly [IAutoMovieRigidTransform["rotation"], number] = [{ x: 0, y: 0, z: 0, w: 1 }, Math.SQRT1_2];
  // A cylinder stands along its own +Y, and a quarter turn about +X lays it along the axis.
  const tyre = { id: "tyre", material: "rubber", transform: { position: ORIGIN, rotation: { x: half, y: 0, z: 0, w: half } } } as const;
  return {
    type: "rig", id: "cart", location: { file: "wheels.ts", line: 1, column: 1 },
    materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "axle", mass: null, solids: [] }, {
      id: "wheel", mass: null,
      solids: [
        kind === "sphere" ? { ...tyre, kind, radius }
          : kind === "cylinder" ? { ...tyre, kind, radius, halfLength: radius / 5 }
            : { ...tyre, kind, halfExtents: { x: radius, y: radius, z: radius } },
      ],
    }],
    joints: [{
      id: "hub", parent: "axle", child: "wheel", frame: { position: ORIGIN, rotation: still },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    }],
    sites: [{
      id: "tread", on: { type: "link", id: "wheel", frame: { position: offset, rotation: { x: 0, y: -half, z: 0, w: half } } },
      surface: { type: "solid", solid: "tyre" }, ...(rolls ? { rolls: { x: 1, y: 0, z: 0 } } : {}),
    }],
  };
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

export namespace drawWheel {
  /** The shape of the wheel. */
  export interface IProps {
    /** Its solid. A box is a cube. */
    readonly kind: "cylinder" | "sphere" | "box";

    /** Metres from its middle to the ground: the radius, or half an edge of the cube. */
    readonly radius: number;

    /** Origin of the site in the wheel, metres. Absent, the middle. */
    readonly offset?: IAutoMovieVector3;

    /** Whether the site says that it rolls about the axis. Absent, it does. */
    readonly rolls?: boolean;
  }
}
