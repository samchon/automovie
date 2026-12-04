import { GLIDE } from "../GLIDE";

export function glide(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > 0.5) return 1 - glide(1 - x);
  const level: number = 1 / (1 - GLIDE);
  if (x >= GLIDE) return level * (GLIDE / 2 + x - GLIDE);
  const u: number = x / GLIDE;
  return level * GLIDE * u * u * u * (1 - u / 2);
}
