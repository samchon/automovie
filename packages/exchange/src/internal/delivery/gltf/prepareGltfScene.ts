import type { IAutoMovieCompilerFilm } from "@automovie/compiler";
import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  IAutoMovieCameraProjection,
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOutcome,
  IAutoMovieExportScene,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";

import { ENVIRONMENT_FIELDS } from "../admission/ENVIRONMENT_FIELDS";
import { EXPORT_FALLBACKS } from "../admission/EXPORT_FALLBACKS";
import { exportError } from "../admission/exportError";
import { reportExportFields } from "../admission/reportExportFields";
import { GLTF_FLOAT } from "./GLTF_FLOAT";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfCamera } from "./IGltfCamera";
import type { IGltfLight } from "./IGltfLight";
import { fitsGltfProjection } from "./fitsGltfProjection";
import { fitsGltfSpot } from "./fitsGltfSpot";
import { levelGltfTransform } from "./levelGltfTransform";
import { writeGltfPanel } from "./writeGltfPanel";

/**
 * Preserve the staged camera and punctual-light frames in source order.
 *
 * The camera and aimed lights both look along local -Z. Directional light
 * intensity is in lux and point and spot intensity in candela on both sides.
 * Source incidence uses a squared range window and a minimum distance. The
 * extension permits different near and cutoff laws, so local-light radiance
 * is not guaranteed, even when every parameter transfers exactly. An area light
 * has no punctual form and becomes a glowing panel of its size.
 *
 * A camera or light that no recipient could place is left out and told. A number of a
 * light beyond the range of its field is written at the nearest limit and told. A
 * panorama, a shifted frame and the pattern of a light have no glTF form, so the
 * nearest plain camera or light is written and told.
 *
 * @reference [glTF KHR_lights_punctual](https://github.com/KhronosGroup/glTF): punctual light extension
 */
export function prepareGltfScene(
  asset: IGltfAsset,
  request: IAutoMovieExportScene,
  scene: IAutoMovieSceneDisplay,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  film: IAutoMovieCompilerFilm,
): void {
  /** The largest and the smallest normal binary32 number. */
  const { largest, smallest } = GLTF_FLOAT;
  const file: string = `scene.${request.target.format}`;
  const aspect: number | undefined = request.aspectRatio;
  if (request.crop) {
    const result: ReturnType<IAutoMovieCompilerFilm["crop"]> = film.crop(
      request.crop,
    );
    if (!result.success) {
      for (const finding of result.errors)
        errors.push(exportError("binding", "crop", scene.id, finding.expected,
          `${finding.reason} The full picture is written.`, finding.fix));
    } else {
      for (const finding of result.warnings ?? [])
        errors.push(exportError("binding", "crop", scene.id, finding.expected, finding.reason, finding.fix));
      if (!result.value.whole) asset.crop = { ...result.value.crop };
    }
    if (asset.crop) omit("crop", ["scene", scene.id, "crop"],
      "Standard glTF displays the full projection. Apply the display crop separately.");
  }
  const staged: boolean = request.camera === undefined || scene.cameras.some((
    camera: IAutoMovieSceneDisplay["cameras"][number],
  ): boolean => camera.id === request.camera);
  if (!staged)
    errors.push(exportError("binding", "camera", request.camera!, "A staged camera",
      "The active camera is missing. The first one of the stage takes its place.", "Select a camera in this stage."));
  asset.activeCamera =
    (staged ? request.camera : undefined) ?? scene.cameras[0]?.id;
  for (const camera of scene.cameras) {
    const before: number = errors.length;
    const near: number = Math.fround(camera.near);
    const far: number = Math.fround(camera.far);
    // Detect binary32 conversion overflow of camera clip planes.
    if (near <= 0 || near >= far || far === Infinity)
      errors.push(exportError("binding", "camera.clip", camera.id, "Ordered positive finite clip planes",
        "The clip planes do not survive projection precision. The camera is left out.", "Choose distinct representable distances."));
    const projection: IAutoMovieCameraProjection = camera.projection ??
      { type: "perspective" };
    const yfov: number = camera.fovY * Math.PI / 180;
    const radians: number = Math.fround(yfov);
    const ymag: number | null = projection.type === "orthographic"
      ? projection.height / 2
      : null;
    const xmag: number = (ymag ?? 1) * (aspect ?? 1);
    if (ymag !== null) {
      if (
        before === errors.length &&
        ![ymag, xmag, 1 / ymag, 1 / xmag, 2 / (far - near)].every(positive)
      )
        errors.push(exportError("binding", "camera.projection", camera.id, "A finite orthographic matrix",
          "Projection coefficients overflow or collapse. The camera is left out.", "Adjust the height of the picture or the clipping distances."));
    } else if (radians <= 0 || radians >= Math.PI)
      errors.push(exportError("binding", "camera.fovY", camera.id, "A field of view between zero and pi",
        "The perspective projection degenerates at recipient precision. The camera is left out.", "Choose a representable field of view."));
    if (
      ymag === null &&
      aspect !== undefined &&
      before === errors.length &&
      !fitsGltfProjection(radians, Math.fround(aspect), near, far)
    )
      errors.push(exportError("binding", "camera.projection", camera.id, "A finite perspective matrix",
        "Projection coefficients overflow or collapse. The camera is left out.", "Adjust the field of view or clipping distances."));
    const notes: IAutoMovieExportObservation[] = [];
    const matrix: number[] | null = frame(
      camera.transform,
      "camera.transform",
      camera.id,
      notes,
    );
    if (!matrix || aspect === undefined || before !== errors.length) continue;
    const index: number = asset.nodes.length;
    asset.roots.push(index);
    asset.cameraNodes.set(camera.id, `/nodes/${index}`);
    asset.nodes.push({
      name: asset.name("node", camera.id),
      camera: asset.cameras.length,
      matrix,
    });
    const extras: IGltfCamera["extras"] = asset.crop && camera.id === asset.activeCamera
      ? { crop: asset.crop }
      : undefined;
    const clip: { znear: number; zfar: number } = {
      znear: camera.near,
      zfar: camera.far,
    };
    asset.cameras.push(
      ymag === null
        ? {
            type: "perspective",
            extras,
            perspective: { aspectRatio: aspect, yfov, ...clip },
          }
        : {
            type: "orthographic",
            extras,
            orthographic: { xmag, ymag, ...clip },
          },
    );
    const lost: string | null = projection.type === "panorama"
      ? "glTF has no panorama. The camera is written as a perspective one with its field of view."
      : projection.shiftX || projection.shiftY
        ? "glTF has no shift of the frame. The camera is written without it."
        : null;
    if (lost !== null)
      errors.push(exportError("binding", "camera.projection", camera.id, "A centred perspective or orthographic projection",
        lost, "Draw the picture with the renderer, or stage a centred camera for the file."));
    outcomes.push({
      source: ["scene", scene.id, "camera", camera.id],
      feature: "camera",
      status: lost === null ? "preserved" : "approximated",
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
  if (
    asset.activeCamera !== undefined &&
    !asset.cameraNodes.has(asset.activeCamera)
  )
    asset.activeCamera = asset.cameraNodes.keys().next().value;
  for (const light of scene.lights) {
    const source: string[] = ["scene", scene.id, "light", light.id];
    if (
      light.type !== "area" &&
      !request.target.extensions.includes("KHR_lights_punctual")
    ) {
      omit(
        "light",
        source,
        "The selected recipient lacks KHR_lights_punctual.",
      );
      continue;
    }
    const notes: IAutoMovieExportObservation[] = [];
    const matrix: number[] | null = frame(
      light.transform,
      "light.transform",
      light.id,
      notes,
    );
    const tint: number[] = [light.color.r, light.color.g, light.color.b];
    const color: number[] = tint.map((value: number): number =>
      Math.min(1, Math.max(0, value)),
    );
    if (
      color.some((value: number, axis: number): boolean => value !== tint[axis])
    )
      errors.push(exportError("binding", "light.color", light.id, "Representable linear RGB",
        "The light color is outside the recipient domain. It is written at the nearest limit.", "Use linear components from zero to one."));
    let range: number | undefined;
    if (
      light.type !== "directional" &&
      light.type !== "area" &&
      light.range !== 0
    ) {
      // The smallest normal binary32 number keeps a tiny cutoff from meaning none.
      if (light.range > 0 && light.range < Infinity)
        range = Math.min(largest, Math.max(smallest, light.range));
      if (range !== light.range)
        errors.push(exportError("binding", "light.range", light.id, "Zero or a positive representable range",
          range === undefined
            ? "The cutoff is no distance. The light is written without one."
            : "The cutoff does not fit the recipient's number. It is written at the nearest limit.",
          "Supply a representable range in metres."));
    }
    if (light.intensity !== 0 && !positive(light.intensity)) {
      errors.push(
        exportError(
          "binding",
          "light.intensity",
          light.id,
          "Representable nonnegative intensity",
          "The intensity cannot be represented by the recipient. The light is left out.",
          "Supply a finite intensity in source units.",
        ),
      );
      continue;
    }
    if (!matrix) continue;
    if (light.type === "area") {
      if (!positive(light.width / 2) || !positive(light.height / 2)) {
        errors.push(
          exportError(
            "binding",
            "light.size",
            light.id,
            "A positive representable width and height",
            "The panel has no area at recipient precision. The light is left out.",
            "Supply both sizes in metres.",
          ),
        );
        continue;
      }
      const strong: boolean = request.target.extensions.includes(
        "KHR_materials_emissive_strength",
      );
      const mesh: number | null = writeGltfPanel(asset, light, color, strong);
      if (mesh === null) {
        errors.push(
          exportError(
            "capacity",
            "limits.outputBytes",
            request.limits.outputBytes,
            "Room for the panel of an area light",
            "The panel exceeds the output capacity. The light is left out.",
            "Provide sufficient byte capacity.",
          ),
        );
        continue;
      }
      const index: number = asset.nodes.length;
      asset.roots.push(index);
      asset.nodes.push({ name: asset.name("node", light.id), matrix, mesh });
      outcomes.push({
        source,
        feature: "area-light",
        status: "approximated",
        destination: { file, pointer: `/nodes/${index}` },
        evidence: [
          {
            type: "unknown",
            metric: "illuminance-lux",
            reason: strong
              ? "The panel glows with its luminance. It lights other surfaces only where the recipient traces emitters."
              : "The panel glows up to one nit without KHR_materials_emissive_strength. It lights other surfaces only where the recipient traces emitters.",
          },
          ...notes,
        ],
      });
      continue;
    }
    let spot: IGltfLight["spot"];
    if (light.type === "spot") {
      const fraction: number = request.target.spotPenumbra ??
        EXPORT_FALLBACKS.spotPenumbra;
      const stated: number = light.coneAngle * Math.PI / 180;
      const outer: number = Math.min(stated, Math.PI / 2);
      if (outer !== stated)
        errors.push(exportError("binding", "light.coneAngle", light.id, "At most 90 degrees from the axis",
          "A glTF cone opens to a half space. The light is written with that.", "Use a point light for a wider one."));
      const inner: number = outer * (1 - fraction);
      if (!fitsGltfSpot(outer, inner)) {
        errors.push(
          exportError(
            "binding",
            "spot",
            light.id,
            "Distinct inner and outer angles and cosines after narrowing",
            "The transition collapses at shader precision. The light is left out.",
            "Choose a representable cone transition.",
          ),
        );
        continue;
      }
      spot = { innerConeAngle: inner, outerConeAngle: outer };
    }
    if (light.type !== "directional")
      for (const part of ["distribution", "picture"] as const)
        if (light[part] !== undefined)
          errors.push(exportError("binding", `light.${part}`, light.id, "A light alike in every direction it reaches",
            `A punctual light has no ${part}. The light is written without it.`, "Light the recipient's scene with a pattern of its own."));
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
      range,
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
        "The frame collapses or overflows after conversion. It is left out.",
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
