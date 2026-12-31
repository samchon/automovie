import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";
import type { IAutoMovieGeneratorInputs } from "./IAutoMovieGeneratorInputs";

/**
 * Open registry mapping model product names with restricted source requirements
 * to their allowed declaration `type` tag(s).
 *
 * Any product name absent from this interface accepts any general model source
 * or compiled publication. A generator package extends `IAutoMovieGeneratorInputs`,
 * `IAutoMovieModelProducts` and this interface by module augmentation so
 * `IAutoMovieCompilerModel.ISubject` narrows its products without editing
 * `@automovie/interface`:
 *
 *     declare module "@automovie/interface" {
 *       interface IAutoMovieModelProducts {
 *         readonly gaitProfile: IGaitProfile;
 *       }
 *       interface IAutoMovieModelProductSubjects {
 *         readonly gaitProfile: "horse";
 *       }
 *     }
 */
export interface IAutoMovieModelProductSubjects {
  readonly rollingBands: "part-model";
  readonly relations: "part-model";
  readonly fits: "part-model";
  readonly anthropometry: "human";
  readonly tailorMeasurements: "human";
  readonly bodySections: "human";
  readonly measure: "human";
  readonly bodyMeasure: "human";
  readonly skeleton: "human";
  readonly humanoid: "human";
  readonly site: "human";
  readonly polygon: "human";
  readonly polygonBind: "human";
  readonly polygonModules: "human";
  readonly skinPreparation: "skin";
  readonly skin: "skin";
  readonly appearance: "skin";
  readonly rig: Exclude<keyof IAutoMovieGeneratorInputs, "garment" | "dressing">;
  readonly cut: "garment";
  readonly wearer:
    | "model"
    | "part-model"
    | "supplied-model"
    | Exclude<keyof IAutoMovieGeneratorInputs, "garment">;
  readonly wearerSkin: IAutoMovieModelProductSubjects["wearer"];
  readonly garmentMeasurements: "dressing";
  readonly section: IAutoMovieModelProductSubjects["wearer"];
  readonly layers: "dressing";
  readonly fit: "dressing";
  readonly fittedLayers: "dressing";
  readonly dressed: "dressing";
}

export namespace IAutoMovieModelProductSubjects {
  /** Declaration `type` tag admitted as a product subject entry. */
  export type Tag = IAutoMovieDeclaration["type"];
}
