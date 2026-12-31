import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartLaws,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { modelResult } from "../internal/model-runtime/modelResult";
import { bindPartLaws } from "../internal/part-laws/bindPartLaws";
import { checkPartFits } from "../internal/part-laws/checkPartFits";
import { checkPartRelations } from "../internal/part-laws/checkPartRelations";
import { partAcoustic } from "../internal/part-laws/partAcoustic";
import { partBeams } from "../internal/part-laws/partBeams";
import { partFrictions } from "../internal/part-laws/partFrictions";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";

/** Bind one active occurrence and read individual laws from a compiled snapshot. */
export namespace AutoMovieGeometryPartLaws {
  type Result<T> = IAutoMovieResult<
    T,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    T | null
  >;

  /** Rest products in model coordinates or the generator's bone-local data. */
  export type Carrier = IRest | IGenerated;

  export interface IRest {
    readonly joints: IAutoMovieModelProducts["joints"];
    readonly affordances: IAutoMovieModelProducts["affordances"];
    /** Solids by carrier path. Omit for a fixed mount. */
    readonly solids?: IAutoMovieModelProducts["solids"];
    /** Occurrence paths for carriers whose solid keys are opaque ids. */
    readonly features?: IAutoMovieModelProducts["features"];
  }

  export interface IGenerated {
    readonly carrier: IAutoMovieCompilerModelProvider.ICarrier;
  }

  /** Solved bindings and the declaration with its equations consumed. */
  export interface IBinding<Unit extends string = AutoMovieModelUnit> {
    readonly use: IAutoMoviePartUse;
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, Unit | AutoMovieModelUnit>>;
  }

  /** Active laws retained without sampling a pose or evaluating a material. */
  export interface IScope {
    /** Uniform size of this occurrence in the assembled model. */
    readonly beamScale?: number;
    readonly path: readonly string[];
    readonly source: readonly (string | number)[];
    readonly laws: IAutoMoviePartLaws;
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
    readonly choices: Readonly<Record<string, string>>;
  }

  /** Solve after draw selection and before binding child dimensions. */
  export function bind<Unit extends string = AutoMovieModelUnit>(
    use: IAutoMoviePartUse,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, Unit>>,
    choices: Readonly<Record<string, string>>,
  ): Result<IBinding<Unit>> {
    return modelResult("model.bind", (issues) =>
      bindPartLaws(use, values, units, choices, [], issues));
  }

  /** Check declared poses or the model's joint samples, retaining violated relations. */
  export function relations(
    compiled: IAutoMovieGeometryPartCompiled,
  ): Result<IAutoMovieModelProducts["relations"]> {
    return modelResult("model.relation", (issues) => checkPartRelations(compiled, issues));
  }

  /** Resolve contact depths at rest and check overlap at joint samples. */
  export function fits(
    compiled: IAutoMovieGeometryPartCompiled,
  ): Result<IAutoMovieModelProducts["fits"]> {
    return modelResult("model.fit", (issues) => checkPartFits(compiled, issues));
  }

  /** Read measured friction pairs keyed by resolved part id. */
  export function frictions(
    compiled: IAutoMovieGeometryPartCompiled,
  ): Result<IAutoMovieModelProducts["frictions"]> {
    return modelResult("model.friction", (issues) => partFrictions(compiled, issues));
  }

  /** Read wind-loaded beams in SI units. */
  export function beams(
    compiled: IAutoMovieGeometryPartCompiled,
  ): Result<IAutoMovieModelProducts["beams"]> {
    return modelResult("model.beams", (issues) => partBeams(compiled, issues));
  }

  /** Read the root occurrence's impact class. */
  export function acoustic(
    compiled: IAutoMovieGeometryPartCompiled,
  ): Result<IAutoMovieModelProducts["acoustic"]> {
    return modelResult("model.acoustic", (issues) => partAcoustic(compiled, issues));
  }
}
