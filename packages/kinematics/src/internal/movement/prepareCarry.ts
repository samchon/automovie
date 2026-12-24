import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Preserve the measured grip offset and freeze the released world frame. */
export function prepareCarry(
  holder: (time: number) => Frame | null,
  placement: Frame,
  take: number,
  release: number,
): ((time: number) => Frame) | null {
  if (!(take < release)) return null;
  const first = holder(take);
  const last = holder(release);
  if (!first || !last) return null;
  const offset = Rigid.prepareRelative(first)(placement);
  const placed = Rigid.prepareCompose(last)(offset);
  return (time) => {
    if (time <= take || time >= release) {
      const frame = time <= take ? placement : placed;
      return {
        position: { ...frame.position },
        rotation: { ...frame.rotation },
      };
    }
    return Rigid.prepareCompose(holder(time)!)(offset);
  };
}
