import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareHighChairPart } from "../../internal/templates/high-chair/declareHighChairPart";

/** A child's high chair on splayed legs with an optional tray. */
export namespace AutoMovieArchetypeHighChair {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  export type Dimension = "width" | "depth" | "height" | "seatHeight" | "seatWidth" | "seatDepth" | "leg" | "shell" | "sideHeight" | "trayWidth" | "trayDepth" | "trayThickness" | "trayRoom" | "mass";
  export type Affordance = "seat" | "top";
  export interface IPartParams {
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly seatHeight?: Measure;
    readonly seatWidth?: Measure;
    readonly seatDepth?: Measure;
    readonly leg?: Measure;
    readonly shell?: Measure;
    readonly sideHeight?: Measure;
    readonly tray?: boolean;
    readonly trayWidth?: Measure;
    readonly trayDepth?: Measure;
    readonly trayThickness?: Measure;
    readonly trayRoom?: Measure;
    readonly mass?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export const REFERENCE = { width: 0.56, depth: 0.59, height: 0.9, seatHeight: 0.54, seatWidth: 0.25, seatDepth: 0.22, leg: 0.025, shell: 0.02, sideHeight: 0.18, mass: 7 } as const;
  export const TRAY_REFERENCE = { trayWidth: 0.5, trayDepth: 0.3, trayThickness: 0.015, trayRoom: 0.14 } as const;

  /** Declare a high chair as a part whose sites carry {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHighChairPart(params);
  }
}
