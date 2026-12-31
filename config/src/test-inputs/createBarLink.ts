import type { IVector } from "./IVector.ts";
import type { TurnBy } from "./TurnBy.ts";

/**
 * A link whose solid is a capsule along one bar in its YZ plane.
 *
 * Its moment of inertia is `mass (gyration length)^2` about both axes square to
 * the bar and `mass radius^2 / 2` about the bar.
 */
export function createBarLink(turnBy: TurnBy, props: {
  readonly id: string;
  readonly from: IVector;
  readonly to: IVector;
  readonly radius: number;
  readonly material: string;
  /** Kilograms. `null` where nobody knows it. */
  readonly mass: number | null;
  /** Share of the bar from `from` to the centre of mass. */
  readonly centre: number;
  /** Radius of gyration about the centre, share of the bar. */
  readonly gyration: number;
}) {
  const { id, from, to, radius, material, mass, centre, gyration } = props;
  const rise: number = to.y - from.y;
  const ahead: number = to.z - from.z;
  const length: number = Math.hypot(rise, ahead);
  const place = (share: number): IVector => ({ x: from.x, y: from.y + share * rise, z: from.z + share * ahead });
  function inertia(kg: number) {
    const arm = gyration * length;
    const across = kg * (arm * arm);
    const less = across - (kg * (radius * radius)) / 2;
    const y = rise / length;
    const z = ahead / length;
    return {
      mass: kg, centre: place(centre),
      moments: { x: across, y: across - less * (y * y), z: across - less * (z * z) },
      products: { x: (-less * rise * ahead) / (length * length), y: 0, z: 0 },
    };
  }
  return {
    id,
    mass: mass === null ? null : inertia(mass),
    solids: [{
      kind: "capsule" as const, id: `${id}Solid`, material, radius, halfLength: Math.max(0, length / 2 - radius),
      transform: { position: place(0.5), rotation: turnBy("x", (Math.atan2(ahead, rise) * 180) / Math.PI) },
    }],
  };
}
