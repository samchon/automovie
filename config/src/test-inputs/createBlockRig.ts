import type { IVector } from "./IVector.ts";
import { origin } from "./origin.ts";

/** A thing without joints: one even box around its origin. */
export function createBlockRig(props: {
  readonly id: string;
  readonly half: IVector;
  /** Kilograms. `null` for a thing that never moves. */
  readonly mass: number | null;
  readonly sites: readonly {
    readonly id: string;
    readonly frame: ReturnType<typeof origin>;
    /** Half the sides of its flat patch. Absent, the site is a point. */
    readonly patch?: { readonly x: number; readonly z: number };
  }[];
}) {
  const { id, half, mass, sites } = props;
  const transform = origin();
  function moments(kg: number) {
    const share = kg / 3;
    const { x, y, z } = half;
    const xx = x * x;
    const yy = y * y;
    const zz = z * z;
    return { x: share * (yy + zz), y: share * (zz + xx), z: share * (xx + yy) };
  }
  return {
    type: "rig" as const, id,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [{
      id: `${id}Body`,
      mass: mass === null ? null : {
        mass, centre: transform.position, moments: moments(mass),
        products: { x: 0, y: 0, z: 0 },
      },
      solids: [{ kind: "box" as const, id: `${id}Solid`, material: "surface", halfExtents: half, transform }],
    }],
    sites: sites.map(({ id: site, frame, patch }) => ({
      id: site, material: "surface", on: { type: "link" as const, id: `${id}Body`, frame },
      surface: patch === undefined ? { type: "point" as const } : {
        type: "patch" as const,
        outline: [{ x: -patch.x, z: -patch.z }, { x: patch.x, z: -patch.z }, { x: patch.x, z: patch.z }, { x: -patch.x, z: patch.z }],
      },
    })),
  };
}
