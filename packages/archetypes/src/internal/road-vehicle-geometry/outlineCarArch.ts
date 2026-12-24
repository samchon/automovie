import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { CAR_ARCH_SEGMENTS } from "./CAR_ARCH_SEGMENTS";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

/**
 * A wheel arch's edge in the car's side view, from its rear foot over the wheel
 * to its front foot. The feet stand on the cabin floor.
 */
export function outlineCarArch(
  l: ICarLayout,
  end: "front" | "rear",
  grown: number = 0,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  CarDimension
>[] {
  const radius = sum(l.arch.radius, grown);
  const x = l.arch[end];
  return [
    { x: difference(x, radius), y: l.floor },
    {
      center: { x, y: l.arch.height },
      radii: { x: radius, y: radius },
      from: 180,
      to: 0,
      segments: CAR_ARCH_SEGMENTS,
    },
    { x: sum(x, radius), y: l.floor },
  ];
}
