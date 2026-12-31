import type { IHumanTexturePaint } from "./IHumanTexturePaint";

/** Unchanged layers of the preceding paint on the same bound skin and chart layout. */
export interface IHumanPaintRevision {
  readonly paint: IHumanTexturePaint;
  readonly eyes: boolean;
  readonly sclera: boolean;
  readonly grain: boolean;
  readonly relief: boolean;
  readonly gloss: boolean;
  readonly marks: boolean;
}
