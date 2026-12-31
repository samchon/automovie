import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFloorCushionPart } from "../../internal/templates/floor-cushion/declareFloorCushionPart";

/** Floor cushions, poufs and bean bags with a back bolster. */
export namespace AutoMovieArchetypeFloorCushion {
  export type Kind = "zabuton" | "pouf" | "beanBag";
  export type Dimension = "width" | "length" | "thickness" | "seam" | "diameter" | "height" | "edgeRadius" | "handleSpan" | "handleReach" | "handleThickness" | "bolsterHeight" | "bolsterDepth" | "mass";
  export type Affordance = "seat" | "edgeGrip" | "backBolster";
  export interface ISlump { readonly up: number; readonly out: number; }
  export interface IProfile { readonly below: readonly ISlump[]; readonly seam: ISlump; readonly above: readonly ISlump[]; }
  export type IPartParams = Record<string, unknown>;
  export type IParams = Record<string, unknown>;
  export const PROFILE: Readonly<IProfile> = {
    below: [{ up: 0, out: 0.8 }],
    seam: { up: 0.42, out: 0.96 },
    above: [{ up: 0.5, out: 1 }, { up: 1, out: 0.64 }],
  };
  export const BUILD = { handleFree: 0.6, pinch: 0.46, back: 0.25 } as const;
  export const REFERENCE = {
    zabuton: { width: 0.55, length: 0.59, thickness: 0.08, seam: 0.012, mass: 1 },
    pouf: { diameter: 0.55, height: 0.35, edgeRadius: 0.1, handleSpan: 0.2, handleReach: 0.06, handleThickness: 0.02, mass: 5 },
    beanBag: { diameter: 0.9, height: 0.3, bolsterHeight: 0.5, bolsterDepth: 0.3, handleSpan: 0.2, handleReach: 0.06, handleThickness: 0.02, mass: 6 },
  } as const;

  /** Declare one floor cushion kind with its authored contacts. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFloorCushionPart(params);
  }
}
