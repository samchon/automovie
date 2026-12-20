import type { IHumanCageTape } from "./IHumanCageTape";
import type { IHumanCageVertex } from "./IHumanCageVertex";

export interface IHumanCage {
  readonly vertices: IHumanCageVertex[];
  readonly faces: number[][];
  readonly loops: Map<string, number[]>;
  readonly tapes: Map<string, IHumanCageTape>;
}
