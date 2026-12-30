import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/** Keep the physical evaluator with the in-process sketch, outside its serialized rows. */
export function attachHumanProfile(
  sketch: IHumanSkinSketch,
  profile: IHumanSkinSketch["profile"],
): IHumanSkinSketch {
  if (profile) Object.defineProperty(sketch, "profile", { value: profile });
  return sketch;
}
