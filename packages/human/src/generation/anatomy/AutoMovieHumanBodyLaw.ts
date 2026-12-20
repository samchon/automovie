import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawCalibrate } from "../../internal/body-anatomy/body-law/humanBodyLawCalibrate";
import { humanBodyLawDefine } from "../../internal/body-anatomy/body-law/humanBodyLawDefine";
import { humanBodyLawFootDimensions } from "../../internal/body-anatomy/body-law/humanBodyLawFootDimensions";
import { humanBodyLawHeadInputs } from "../../internal/body-anatomy/body-law/humanBodyLawHeadInputs";
import { humanBodyLawLimbInputs } from "../../internal/body-anatomy/body-law/humanBodyLawLimbInputs";
import { humanBodyLawPrepare } from "../../internal/body-anatomy/body-law/humanBodyLawPrepare";
import { humanBodyLawPrepareSources } from "../../internal/body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanBodyLawRealize } from "../../internal/body-anatomy/body-law/humanBodyLawRealize";
import { humanBodyLawSlider } from "../../internal/body-anatomy/body-law/humanBodyLawSlider";
import { humanBodyLawStart } from "../../internal/body-anatomy/body-law/humanBodyLawStart";
import { humanBodyLawSurface } from "../../internal/body-anatomy/body-law/humanBodyLawSurface";
import { prepareHumanMeasurementReader } from "../../internal/body-anatomy/body-law/prepareHumanMeasurementReader";
import { prepareHumanSurfaceReader } from "../../internal/body-anatomy/body-law/prepareHumanSurfaceReader";

/**
 * The law from the public parameters to the body the generator lofts.
 *
 * Each original is authored in its own local section/parameter frame. Shared
 * anatomical datum and complete boundary descriptors place adjoining sources
 * without acquiring a completed neighbour. Assembly, actual raw lofts and final
 * calibration are separate explicit consumers.
 *
 * An unknown input takes the default `AutoMovieHumanBodyAnatomy.resolve`
 * derives from the person's own inputs and the surveys.
 */
export namespace AutoMovieHumanBodyLaw {
  /**
   * Resolve the exact production limb inputs without generating a body. This
   * lets source-curve checks read the same identity/units as calibration.
   */
  export function limbInputs(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanBodyLaw.ILimbInputs {
    return humanBodyLawLimbInputs(humanBodyAnatomyPrepare(params));
  }

  /**
   * Resolve direct common anatomical definitions and explicit original
   * factories. Required neck constraints remain inside this call; requesting a
   * head, trunk constraint, raw chain or production assembly owns its
   * additional work.
   *
   * @param params Public input.
   * @returns Common local boundary/world frame and explicit family requests; no
   *   completed head, whole bind or tree.
   */
  export function prepareSources(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanBodySources.IOriginal {
    return humanBodyLawPrepareSources(params);
  }

  /**
   * Complete production metadata from the same common context; head and whole
   * bind records are explicitly requested here.
   */
  export function prepare(
    params: IAutoMovieHumanParameters,
    original?: IAutoMovieHumanBodySources.IOriginal,
  ): IAutoMovieResult<IAutoMovieHumanBodyPreparation.IOutput, IAutoMovieGeometryError, null> {
    return humanBodyLawPrepare(params, original);
  }

  /**
   * Compose the complete production definition from one canonical preparation.
   * Regional exceptions remain original failures; callers observing only an
   * independent source use prepareSources and its actual original factories
   * instead.
   */
  export function define(
    params: IAutoMovieHumanParameters,
    prepared?: IAutoMovieHumanBodyPreparation.IOutput,
  ): IAutoMovieResult<IAutoMovieHumanBodyLaw.IDefinition, IAutoMovieGeometryError, null> {
    return humanBodyLawDefine(params, prepared);
  }

  /**
   * Realize the neutral surface, including both eyelid pockets, in metres
   * with +X forward, +Y up and +Z left. The material coordinates retain
   * their source owners. Register the mesh before preparing a skin rig.
   * The reference retains the source grid. The master uses the same
   * anatomical definition with a separate display grid and a ceiling of
   * 100,000 body vertices before removal of unreferenced rows.
   *
   * @throws Error if the body or any of its joins or trims was rejected.
   */
  export function surface(
    body: IAutoMovieHumanBodyLaw.IDefinition,
    detail: "reference" | "master" = "reference",
  ): IAutoMovieConstructionRealization.IMesh {
    return humanBodyLawSurface(body, detail);
  }

  /**
   * Prepare a reader for repeated neutral surface measurements. Pass plain
   * measurement records. Equal body, head and extremity data reuse the last
   * successful mesh across view, pose and appearance edits. Each result owns
   * its arrays. Release the reader to release its retained mesh.
   *
   * @throws Error when the calibrated body's joins or trims fail.
   */
  export function prepareSurface(): (
    params: IAutoMovieHumanParameters,
  ) => IAutoMovieResult<IAutoMovieConstructionRealization.IMesh, IAutoMovieGeometryError, null> {
    return prepareHumanSurfaceReader(humanBodyLawRealize);
  }

  /**
   * Prepare repeated cuts of the neutral body without publishing a mesh.
   * The whole outline and the torso use the same floor. A selected cut
   * includes the trunk and its breast and gluteal surfaces and blends.
   * All returned dimensions are in millimetres. The first read assembles
   * the surface so joins and fairing contribute to the measured contour.
   *
   * @throws Error when the calibrated body's joins or trims fail.
   */
  export function prepareSections(): (
    params: IAutoMovieHumanParameters,
  ) => IAutoMovieResult<AutoMovieGeometryMeshExtract.IUpright, IAutoMovieGeometryError, null> {
    return prepareHumanMeasurementReader<AutoMovieGeometryMeshExtract.IUpright>((
      params,
    ) => {
      const result: ReturnType<typeof humanBodyLawRealize> = humanBodyLawRealize(params);
      if (!result.success) return result;
      const sections = AutoMovieGeometryMeshExtract.prepareUpright(result.value, (
        owner,
      ) =>
        owner === "trunk" || /^(?:blend\.)?(?:breast|gluteal)\.(?:left|right)(?:\.trunk)?$/u.test(owner));
      return { ...result, value: sections };
    }, (reader) => ({ ...reader }));
  }

  /**
   * Complete the normal calibration by realizing its exact shared source
   * definition.
   */
  export function calibrate(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieResult<IAutoMovieHumanBodyLaw.IOutput, IAutoMovieGeometryError, null> {
    return humanBodyLawCalibrate(
      humanBodyLawStart(humanBodyAnatomyPrepare(params)),
    );
  }

  /**
   * Resolve the same foot dimensions as construction, in world millimetres,
   * without generating skin.
   */
  export function footDimensions(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanFootConstruction.IInputs {
    return humanBodyLawFootDimensions(params);
  }

  /**
   * A shape prior's coordinate, derived from the person's measures: the shape
   * priors were fitted on three coordinates with no published definition, which
   * are no longer inputs. `masculineFeminine` is the end of the person's sex
   * ({@link AutoMovieHumanBodyAnatomy.sexCoordinate}), `fat` the adiposity the
   * measured fat percentage implies
   * ({@link AutoMovieHumanBodyAnatomy.adiposity}), and `muscularity` the priors'
   * mean body, zero: no published measure of lean mass is an input, and the
   * limbs' muscle follows their measured girths.
   *
   * @param params Public input.
   * @param name The coordinate.
   * @returns Its value, -1 to 1.
   */
  export function slider(
    params: IAutoMovieHumanParameters,
    name: "fat" | "muscularity" | "masculineFeminine",
  ): number {
    return humanBodyLawSlider(params, name);
  }

  /**
   * The head's inputs of a person, as {@link calibrate} builds the head: the
   * head identity, stature, neck length (the control, else its default from the
   * cervicale height), infrathyroid girth, base tape and three resolved neck
   * landmark heights, common ankle-relative C7 and the sex and fat sliders.
   * These direct inputs need no crotch/leg construction. Front neck X is a
   * dependent point of the shared base-path family, not a supplied section
   * maximum. Named heights do not assert a horizontal base section. The
   * standalone head and body consume this same generating input boundary.
   *
   * @param params Public input.
   * @returns The head construction's inputs, world mm.
   */
  export function headInputs(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanHeadInputs {
    return humanBodyLawHeadInputs(humanBodyAnatomyPrepare(params));
  }
}
