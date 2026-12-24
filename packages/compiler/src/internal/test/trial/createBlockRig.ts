import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** A thing without joints: one even box around its origin. */
export function createBlockRig(props: {
  readonly id: string;
  readonly half: IAutoMovieVector3;
  /** Kilograms. `null` for a thing that never moves. */
  readonly mass: number | null;
  readonly sites: readonly {
    readonly id: string;
    readonly frame: IAutoMovieRigidTransform;
    /** Half the sides of its flat patch. Absent, the site is a point. */
    readonly patch?: { readonly x: number; readonly z: number };
  }[];
}): IAutoMovieRig {
  const { id, half, mass, sites } = props;
  const share: number = (mass ?? 0) / 3;
  return {
    type: "rig", id, location: TRIAL_LOCATION,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [{
      id: `${id}Body`,
      mass: mass === null ? null : {
        mass, centre: TRIAL_ORIGIN.position,
        moments: {
          x: share * (half.y ** 2 + half.z ** 2),
          y: share * (half.z ** 2 + half.x ** 2),
          z: share * (half.x ** 2 + half.y ** 2),
        },
        products: { x: 0, y: 0, z: 0 },
      },
      solids: [{ kind: "box", id: `${id}Solid`, material: "surface", halfExtents: half, transform: TRIAL_ORIGIN }],
    }],
    sites: sites.map(({ id: site, frame, patch }) => ({
      id: site, material: "surface", on: { type: "link", id: `${id}Body`, frame },
      surface: patch === undefined ? { type: "point" } : {
        type: "patch",
        outline: [{ x: -patch.x, z: -patch.z }, { x: patch.x, z: -patch.z }, { x: patch.x, z: patch.z }, { x: -patch.x, z: patch.z }],
      },
    })),
  };
}
