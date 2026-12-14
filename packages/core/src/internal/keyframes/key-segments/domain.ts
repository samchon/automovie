import type { Refusal } from "./Refusal";

export function domain(axis: string, value: number): Refusal {
  return {
    success: false,
    type: "domain",
    axis,
    value,
    feasible: null,
    fix: "Use values, tangents and key spacing with a finite curve and finite proof fields.",
  };
}
