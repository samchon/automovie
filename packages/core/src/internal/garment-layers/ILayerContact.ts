import type { AutoMovieCoreGarmentLayers as Layers } from "../../garment/AutoMovieCoreGarmentLayers";

export interface ILayerContact extends Layers.IContact {
  readonly driver: string;
  readonly driven: string;
  readonly sign: number;
  readonly distance: number;
  readonly friction: number;
  readonly held: ReadonlySet<number>;
}
