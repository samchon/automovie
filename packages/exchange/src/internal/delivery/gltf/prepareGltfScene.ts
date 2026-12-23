import type { IAutoMovieCompilerFilm } from "@automovie/compiler";
import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOutcome,
  IAutoMovieExportScene,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";

import { ENVIRONMENT_FIELDS } from "../admission/ENVIRONMENT_FIELDS";
import { exportError } from "../admission/exportError";
import { reportExportFields } from "../admission/reportExportFields";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfLight } from "./IGltfLight";
import { fitsGltfProjection } from "./fitsGltfProjection";
import { fitsGltfSpot } from "./fitsGltfSpot";
import { levelGltfTransform } from "./levelGltfTransform";

/**
 * Preserve the staged camera and punctual-light frames in source order.
 *
 * The camera and aimed lights both look along local -Z. Directional light
 * intensity is in lux and point and spot intensity in candela on both sides.
 * Source incidence uses a squared range window and a minimum distance. The
 * extension permits different near and cutoff laws, so local-light radiance
 * is not guaranteed, even when every parameter transfers exactly.
 *
 * @see https://github.com/KhronosGroup/glTF/tree/f6925ecaa292418b810369de31949e898e81a467/extensions/2.0/Khronos/KHR_lights_punctual
 */
export function prepareGltfScene(
  asset: IGltfAsset,
  request: IAutoMovieExportScene,
  scene: IAutoMovieSceneDisplay,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  film: IAutoMovieCompilerFilm,
): void {
  const file: string = `scene.${request.target.format}`;
  const aspect: number | undefined = request.aspectRatio;
  if (request.crop) {
    const result: ReturnType<IAutoMovieCompilerFilm["crop"]> = film.crop(request.crop);
    if (!result.success) {
      for (const finding of result.errors)
        errors.push(exportError("binding", "crop", scene.id, finding.expected, finding.reason, finding.fix));
    } else if (!result.value.whole) asset.crop = { ...result.value.crop };
    if (asset.crop) omit("crop", ["scene", scene.id, "crop"],
      "Standard glTF displays the full projection. Apply the display crop separately.");
  }
  asset.activeCamera = request.camera ?? scene.cameras[0]?.id;
  if (
    request.camera !== undefined &&
    !scene.cameras.some((
    camera: IAutoMovieSceneDisplay["cameras"][number],
  ): boolean => camera.id === request.camera)
  )
    errors.push(exportError("binding", "camera", request.camera, "A staged camera",
      "The active camera is missing.", "Select a camera in this stage."));
  const ratio: number = scene.cameras.length ? Math.fround(aspect ?? 0) : 1;
  // Detect binary32 conversion overflow of the viewport aspect ratio.
  const framed: boolean = ratio > 0 && ratio < Infinity;
  if (!framed)
    errors.push(exportError("binding", "aspectRatio", aspect ?? null, "A positive viewport aspect ratio",
      "The camera framing is ambiguous.", "Supply viewport width divided by height."));
  for (const camera of scene.cameras) {
    const before: number = errors.length;
    const near: number = Math.fround(camera.near);
    const far: number = Math.fround(camera.far);
    // Detect binary32 conversion overflow of camera clip planes.
    if (near <= 0 || near >= far || far === Infinity)
      errors.push(exportError("binding", "camera.clip", camera.id, "Ordered positive finite clip planes",
        "The clip planes do not survive projection precision.", "Choose distinct representable distances."));
    const yfov: number = camera.fovY * Math.PI / 180;
    const radians: number = Math.fround(yfov);
    if (radians <= 0 || radians >= Math.PI)
      errors.push(exportError("binding", "camera.fovY", camera.id, "A field of view between zero and pi",
        "The perspective projection degenerates at recipient precision.", "Choose a representable field of view."));
    if (
      framed &&
      before === errors.length &&
      !fitsGltfProjection(radians, ratio, near, far)
    )
      errors.push(exportError("binding", "camera.projection", camera.id, "A finite perspective matrix",
        "Projection coefficients overflow or collapse.", "Adjust the field of view or clipping distances."));
    const notes: IAutoMovieExportObservation[] = [];
    const matrix: number[] | null = frame(
      camera.transform,
      "camera.transform",
      camera.id,
      notes,
    );
    if (!matrix || !framed || aspect === undefined || before !== errors.length)
      continue;
    const index: number = asset.nodes.length;
    asset.roots.push(index);
    asset.cameraNodes.set(camera.id, `/nodes/${index}`);
    asset.nodes.push({
      name: asset.name("node", camera.id),
      camera: asset.cameras.length,
      matrix,
    });
    asset.cameras.push({
      type: "perspective",
      extras: asset.crop && camera.id === asset.activeCamera
        ? { crop: asset.crop }
        : undefined,
      perspective: {
        aspectRatio: aspect,
        yfov,
        znear: camera.near,
        zfar: camera.far,
      },
    });
    outcomes.push({
      source: ["scene", scene.id, "camera", camera.id],
      feature: "camera",
      status: "preserved",
      destination: { file, pointer: `/nodes/${index}` },
      evidence: [
        {
          type: "unknown",
          metric: "projection-px",
          reason: "Recipient projection has not been measured.",
        },
        ...notes,
      ],
    });
  }
  for (const light of scene.lights) {
    const source: string[] = ["scene", scene.id, "light", light.id];
    if (light.type === "area") {
      omit(
        "area-light",
        source,
        "A finite emitting panel has no punctual equivalent.",
      );
      continue;
    }
    if (!request.target.extensions.includes("KHR_lights_punctual")) {
      omit(
        "light",
        source,
        "The selected recipient lacks KHR_lights_punctual.",
      );
      continue;
    }
    const before: number = errors.length;
    const notes: IAutoMovieExportObservation[] = [];
    const matrix: number[] | null = frame(
      light.transform,
      "light.transform",
      light.id,
      notes,
    );
    const color: number[] = [light.color.r, light.color.g, light.color.b];
    if (
      !color.every((value: number): boolean => value === 0 || (value <= 1 && positive(value)))
    )
      errors.push(exportError("binding", "light.color", light.id, "Representable linear RGB",
        "The light color is outside the recipient domain.", "Use linear components from zero to one."));
    if (
      light.type !== "directional" &&
      light.range !== 0 &&
      !positive(light.range)
    )
      errors.push(exportError("binding", "light.range", light.id, "Zero or a positive representable range",
        "A finite cutoff could become an unlimited light.", "Supply a representable range in metres."));
    if (light.intensity !== 0 && !positive(light.intensity))
      errors.push(exportError("binding", "light.intensity", light.id, "Representable nonnegative intensity",
        "The intensity cannot be represented by the recipient.", "Supply a finite intensity in source units."));
    if (!matrix || before !== errors.length) continue;
    let spot: IGltfLight["spot"];
    if (light.type === "spot") {
      const fraction: number | undefined = request.target.spotPenumbra;
      if (fraction === undefined || fraction <= 0 || fraction > 1) {
        errors.push(exportError("policy", "target.spotPenumbra", fraction ?? null,
          "A positive transition fraction at most one",
          "The source has a hard cone and the recipient requires two different angles.",
          "Select an explicit transition and allow light approximation."));
        continue;
      }
      const outer: number = light.coneAngle * Math.PI / 180;
      const inner: number = outer * (1 - fraction);
      if (!fitsGltfSpot(outer, inner)) {
        errors.push(
          exportError(
            "binding",
            "spot",
            light.id,
            "Distinct inner and outer angles and cosines after narrowing",
            "The transition collapses at shader precision.",
            "Choose a representable cone transition.",
          ),
        );
        continue;
      }
      spot = { innerConeAngle: inner, outerConeAngle: outer };
    }
    const index: number = asset.nodes.length;
    asset.roots.push(index);
    asset.nodes.push({
      name: asset.name("node", light.id),
      matrix,
      extensions: { KHR_lights_punctual: { light: asset.lights.length } },
    });
    asset.lights.push({
      type: light.type,
      color,
      intensity: light.intensity,
      range: light.type !== "directional" && light.range > 0
        ? light.range
        : undefined,
      spot,
    });
    outcomes.push({
      source, feature: "light", status: light.type === "directional" ? "preserved" : "approximated",
      destination: { file, pointer: `/nodes/${index}` },
      evidence: [{
        type: "unknown", metric: "illuminance-lux",
        reason: light.type === "directional" ? "Recipient illumination has not been measured."
          : light.type === "point" ? "Near and range attenuation depend on the recipient."
            : "A smooth cone replaces the hard edge and distance attenuation depends on the recipient.",
      }, ...notes],
    });
  }
  if (scene.environment)
    outcomes.push(
      ...reportExportFields(scene.environment, ENVIRONMENT_FIELDS, [
        "scene",
        scene.id,
        "environment",
      ]),
    );

  function positive(value: number): boolean {
    const encoded: number = Math.fround(value);
    // Detect binary32 conversion overflow of positive glTF scalar fields.
    return encoded > 0 && encoded < Infinity;
  }

  function frame(
    transform: IAutoMovieTransform,
    path: string,
    id: string,
    notes: IAutoMovieExportObservation[],
  ): number[] | null {
    const { x, y, z } = transform.scale;
    const levelled: ReturnType<typeof levelGltfTransform> =
      levelGltfTransform(transform);
    const matrix: number[] | null =
      levelled &&
      AutoMovieGeometryMatrix4.compose(
        levelled.transform.translation,
        levelled.transform.rotation,
        levelled.transform.scale,
      );
    if (levelled) notes.push(...levelled.notes);
    // Detect binary32 conversion overflow in the composed node matrix.
    if (matrix && positive(x) && positive(y) && positive(z) &&
      matrix.every((value: number): boolean => Math.abs(Math.fround(value)) < Infinity)) return matrix;
    errors.push(
      exportError(
        "binding",
        path,
        id,
        "A nonsingular finite recipient frame",
        "The frame collapses or overflows after conversion.",
        "Use a representable transform.",
      ),
    );
    return null;
  }

  function omit(
    feature: AutoMovieExportFeature,
    source: string[],
    reason: string,
  ): void {
    outcomes.push({
      source,
      feature,
      status: "unsupported",
      destination: null,
      evidence: [{ type: "unknown", metric: null, reason }],
    });
  }
}
