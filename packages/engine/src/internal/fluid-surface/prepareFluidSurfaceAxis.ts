import type { IFluidSurfaceAxisCell } from "./IFluidSurfaceAxisCell";

/** Store one-sided edge stencils and central interior stencils for an axis. */
export function prepareFluidSurfaceAxis(
  count: number,
  spacing: number,
  origin: number,
  stride: number,
): IFluidSurfaceAxisCell[] {
  const cells: IFluidSurfaceAxisCell[] = [];
  for (let index: number = 0; index < count; ++index) {
    const before: number = index > 0 ? index - 1 : index;
    const after: number = index + 1 < count ? index + 1 : index;
    cells.push({
      offset: index * stride,
      center: origin + (index + 0.5) * spacing,
      uv: count > 1 ? index / (count - 1) : 0,
      before: before * stride,
      after: after * stride,
      span: (after - before) * spacing,
    });
  }
  return cells;
}
