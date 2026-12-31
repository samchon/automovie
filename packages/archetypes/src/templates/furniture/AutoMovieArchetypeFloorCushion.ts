import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareFloorCushionPart } from "../../internal/templates/floor-cushion/declareFloorCushionPart";
import { FLOOR_CUSHION_CONSTANTS } from "../../internal/templates/floor-cushion/FLOOR_CUSHION_CONSTANTS";

/** Floor cushions, poufs and bean bags with a back bolster. */
export namespace AutoMovieArchetypeFloorCushion {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  export type Kind = "zabuton" | "pouf" | "beanBag";
  export type Dimension = "width" | "length" | "thickness" | "seam" | "diameter" | "height" | "edgeRadius" | "handleSpan" | "handleReach" | "handleThickness" | "bolsterHeight" | "bolsterDepth" | "mass";
  export type Affordance = "seat" | "edgeGrip" | "backBolster";
  export interface ISlump { readonly up: number; readonly out: number; }
  export interface IProfile { readonly below: readonly ISlump[]; readonly seam: ISlump; readonly above: readonly ISlump[]; }
  export interface IPartParams {
    readonly kind?: Kind;
    readonly width?: Measure;
    readonly length?: Measure;
    readonly thickness?: Measure;
    readonly diameter?: Measure;
    readonly height?: Measure;
    readonly edgeRadius?: Measure;
    readonly handleSpan?: Measure;
    readonly handleReach?: Measure;
    readonly handleThickness?: Measure;
    readonly bolsterHeight?: Measure;
    readonly bolsterDepth?: Measure;
    readonly seam?: Measure;
    readonly sink?: Measure;
    readonly laden?: readonly ISlump[];
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly slump?: IProfile;
    readonly colors?: Readonly<Partial<Record<"cover" | "handle", string>>>;
    readonly build?: Partial<typeof BUILD>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export const PROFILE: Readonly<IProfile> = FLOOR_CUSHION_CONSTANTS.profile;
  export const BUILD = FLOOR_CUSHION_CONSTANTS.build;
  export const REFERENCE = {
    zabuton: { width: 0.55, length: 0.59, thickness: 0.08, seam: 0.012, mass: 1 },
    pouf: { diameter: 0.55, height: 0.35, edgeRadius: 0.1, handleSpan: 0.2, handleReach: 0.06, handleThickness: 0.02, mass: 5 },
    beanBag: { diameter: 0.9, height: 0.3, bolsterHeight: 0.5, bolsterDepth: 0.3, handleSpan: 0.2, handleReach: 0.06, handleThickness: 0.02, mass: 6 },
  } as const;

  /** Declare one floor cushion kind with its authored contacts. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFloorCushionPart(params);
  }
}
