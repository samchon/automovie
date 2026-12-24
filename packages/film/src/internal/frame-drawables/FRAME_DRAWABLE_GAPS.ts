import type { IFrameDrawableGap } from "./IFrameDrawableGap";

export const FRAME_DRAWABLE_GAPS = {
  prototype: {
    metrics: ["triangles", "vertices", "geometryBytes"],
    status: "not-run",
    reason: (count: number, first: string): string =>
      `${count} planting cluster(s) state no drawn prototype cost, starting with "${first}"`,
    remedy:
      "pass the vertex and triangle counts of one plant's wood and leaves, as its mesh plan states them, in the subject's plantings list",
  },
  solver: {
    metrics: ["fluidCells", "fluidParticles"],
    status: "unsupported",
    reason: (count: number): string =>
      `${count} declared water body/bodies carry no solver-proved cost, so this metric has no analysis behind it`,
    remedy:
      "bind each water body to its shallow-water domain, or supply its solver-derived cell and particle cost, or remove the declared water bodies",
  },
  cost: {
    metrics: ["triangles", "vertices", "drawCalls", "instanceSlots", "geometryBytes"],
    status: "not-run",
    reason: (count: number, first: string): string =>
      `${count} drawable(s) state no cost, starting with "${first}"`,
    remedy: "state what each draws in the `cost` of its record in the subject's drawables list",
  },
} as const satisfies Readonly<Record<string, IFrameDrawableGap>>;
