import type { IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";

import { turnBy } from "./turnBy";

/**
 * A link whose solid is a capsule along one bar in its YZ plane.
 *
 * Its moment of inertia is `mass (gyration length)^2` about both axes square to
 * the bar and `mass radius^2 / 2` about the bar.
 */
export function createBarLink(props: {
  readonly id: string;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly material: string;
  /** Kilograms. `null` where nobody knows it. */
  readonly mass: number | null;
  /** Share of the bar from `from` to the centre of mass. */
  readonly centre: number;
  /** Radius of gyration about the centre, share of the bar. */
  readonly gyration: number;
}): IAutoMovieRigLink {
  const { id, from, to, radius, material, mass, centre, gyration } = props;
  const rise: number = to.y - from.y;
  const ahead: number = to.z - from.z;
  const length: number = Math.hypot(rise, ahead);
  const place = (share: number): IAutoMovieVector3 => ({ x: from.x, y: from.y + share * rise, z: from.z + share * ahead });
  const across: number = (mass ?? 0) * (gyration * length) ** 2;
  const less: number = across - ((mass ?? 0) * radius ** 2) / 2;
  return {
    id,
    mass: mass === null ? null : {
      mass, centre: place(centre),
      moments: { x: across, y: across - less * (rise / length) ** 2, z: across - less * (ahead / length) ** 2 },
      products: { x: (-less * rise * ahead) / length ** 2, y: 0, z: 0 },
    },
    solids: [{
      kind: "capsule", id: `${id}Solid`, material, radius, halfLength: Math.max(0, length / 2 - radius),
      transform: { position: place(0.5), rotation: turnBy("x", (Math.atan2(ahead, rise) * 180) / Math.PI) },
    }],
  };
}
