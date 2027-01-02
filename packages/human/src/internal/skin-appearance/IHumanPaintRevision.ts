import type { IHumanTexturePaint } from "./IHumanTexturePaint";

/** Unchanged layers of the preceding paint on the same bound skin. */
export interface IHumanPaintRevision {
  readonly paint: IHumanTexturePaint;
  readonly eyes: boolean;
  readonly grain: boolean;
  readonly tone: boolean;
}
