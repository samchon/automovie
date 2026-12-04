import { glide } from "./types/glide";

export function slide(x: number): number {
  return glide((x + 1) / 2);
}
