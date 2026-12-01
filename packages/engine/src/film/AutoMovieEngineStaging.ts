import type {
  IAutoMovieCameraClearanceEnvelope,
  IAutoMovieCameraDepthPrecisionConstraint,
  IAutoMovieFog,
  IAutoMovieStageSetPiece,
  IAutoMovieViolationAppendRangeItemsSink,
  IAutoMovieViolationAppendSink,
  IAutoMovieCameraClearanceSphere,
  IAutoMovieLightShadow,
} from "@automovie/interface";
import {
  IAutoMovieLight,
  IAutoMovieStageLight,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieColor,
  IAutoMovieLightBase,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { describeInvalidValue } from "../validation/internal/describeInvalidValue";
import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/** Public operations for Auto Movie Engine Staging. */
export namespace AutoMovieEngineStaging {
  /**
   * A light placement's kind: its declared `type`, or `"directional"`, the
   * sun-like parallel source, when it is omitted.
   *
   * @param light The staging light placement.
   * @returns The declared kind or the directional default.
   */
  export function lightTypeOf(
    light: IAutoMovieStageLight.IInput,
  ): IAutoMovieLight["type"] {
    return light.type === undefined ? "directional" : light.type;
  }

  /**
   * Copy an accepted camera-clearance envelope onto the resolved scene camera.
   *
   * The body sphere and the optional parent-rig sphere keep their centres in
   * metres and radii in metres; `null` stays `null`. The copy is deep, so a
   * caller that later mutates the staging write cannot change the composed
   * scene. Precondition: `validateCameraClearanceEnvelope` accepted it.
   *
   * @param envelope The validated staging envelope.
   * @returns A fresh envelope with the same spheres.
   */
  export function lowerCameraClearanceEnvelope(
    envelope: IAutoMovieCameraClearanceEnvelope,
  ): IAutoMovieCameraClearanceEnvelope {
    return {
      body: {
        center: { ...envelope.body.center },
        radius: envelope.body.radius,
      },
      parentRig:
        envelope.parentRig === null
          ? null
          : {
              center: { ...envelope.parentRig.center },
              radius: envelope.parentRig.radius,
            },
    };
  }

  /**
   * Lower one accepted light placement into the scene light it describes.
   *
   * The node transform translates to `position`, or the origin for a light
   * without one, and turns by the shortest-arc rotation that puts local `-Z` on
   * `direction`, or the identity for a light without one, such as a point
   * light, which radiates every way. An omitted color is neutral white with `a:
   * null`, the light-slot convention {@link IAutoMovieColor} documents.
   * `castShadow` and `shadow` are copied when present. A point or spot light's
   * omitted `range` becomes `0`, which the light model reads as unlimited
   * range, and a spot's omitted `coneAngle` becomes 45 degrees. An area light
   * takes the `width` and `height` the placement must state: a panel has no
   * default size, because an unstated width is an author who has not decided
   * how big the window is.
   *
   * Precondition: `validateLightPlacementShape` accepted the placement, so its
   * type is supported, an aimed light has a direction, and an area light has
   * both extents. The vectors, color and shadow are the placement's own
   * objects.
   *
   * @param input The accepted staging light placement.
   * @returns The scene light of the placement's kind.
   */
  export function lowerLightPlacement(
    input: IAutoMovieStageLight.IInput,
  ): IAutoMovieLight {
    const light: IAutoMovieStageLight =
      input.type === undefined ? { ...input, type: "directional" } : input;
    const transform: IAutoMovieTransform = AutoMovieEngineTransform.of(
      light.position ?? { x: 0, y: 0, z: 0 },
      light.direction === undefined
        ? identityRotation()
        : AutoMovieEngineKinematics.aimRotation(FORWARD, light.direction),
    );
    const color: IAutoMovieColor = light.color ?? {
      r: 1,
      g: 1,
      b: 1,
      a: null,
      hex: null,
    };
    const base: IAutoMovieLightBase = {
      id: light.node,
      transform,
      color,
      intensity: light.intensity,
      ...(light.castShadow === undefined ? {} : { castShadow: light.castShadow }),
      ...(light.shadow === undefined ? {} : { shadow: light.shadow }),
    };
    if (light.type === "point")
      return { ...base, type: light.type, range: light.range ?? 0 };
    if (light.type === "spot")
      return {
        ...base,
        type: light.type,
        range: light.range ?? 0,
        coneAngle: light.coneAngle ?? DEFAULT_CONE_ANGLE,
      };
    if (light.type === "area")
      return {
        ...base,
        type: light.type,
        width: light.width,
        height: light.height,
      };
    return { ...base, type: "directional" };
  }

  /**
   * The column-major world matrix one staged set piece is drawn under.
   *
   * It composes {@link setPieceTransform}, the transform `stageScene` lowers a
   * set piece onto: translation `position`, rotation `rotation` when given and
   * otherwise a turn of `facingDeg` degrees about world +Y, `0` when that is
   * omitted too, and {@link setPieceScale}'s scale. Composed as `T · R · S` the
   * way the renderer composes it, a prop's declared boxes measured under it
   * land where the prop is drawn.
   *
   * @param piece The staged set piece.
   * @returns A new sixteen-number matrix, column-major.
   */
  export function setPieceMatrix(piece: IAutoMovieStageSetPiece): number[] {
    const transform: IAutoMovieTransform = setPieceTransform(piece);
    return AutoMovieEngineMatrix4.compose(
      transform.translation,
      transform.rotation,
      transform.scale,
    );
  }

  /**
   * A set piece's optional size multiplier as the node transform's scale.
   *
   * Omitted keeps the model's authored size, a number scales uniformly, and a
   * vector scales per axis and is returned as given. One forged primitive can
   * therefore stand in for a wall, a step and a table top, the same box at
   * three sizes. The result is not validated here: `stageScene` refuses a
   * non-positive axis.
   *
   * @param scale The authored multiplier, or `undefined`.
   * @returns The per-axis scale.
   */
  export function setPieceScale(
    scale: number | IAutoMovieVector3 | undefined,
  ): IAutoMovieVector3 {
    if (scale === undefined) return { x: 1, y: 1, z: 1 };
    if (typeof scale === "number") return { x: scale, y: scale, z: scale };
    return scale;
  }

  /**
   * The world transform a staged set piece's node carries.
   *
   * Translation is `position`. Rotation is the authored unit `rotation` when
   * present, else a turn of `facingDeg` degrees about world up, `0` facing `+Z`
   * when that is omitted too. Scale is {@link setPieceScale}'s reading of the
   * optional size multiplier. `stageScene` refuses a piece that states both
   * `rotation` and `facingDeg`, so the precedence only decides input that
   * reaches this helper unvalidated.
   *
   * @param piece The staged set piece.
   * @returns A transform that shares `position`, an authored `rotation` and a
   *   vector `scale` with the piece rather than copying them.
   */
  export function setPieceTransform(
    piece: IAutoMovieStageSetPiece,
  ): IAutoMovieTransform {
    return {
      translation: piece.position,
      rotation:
        piece.rotation ?? AutoMovieEngineQuaternion.fromAxisAngle(UP, piece.facingDeg ?? 0),
      scale: setPieceScale(piece.scale),
    };
  }

  /**
   * Validate one camera-clearance envelope before it reaches the resolved
   * scene.
   *
   * The `body` sphere and a non-null `parentRig` sphere each need a `radius`
   * greater than zero, in metres. Violations go to `out` at
   * `<path>.body.radius` and `<path>.parentRig.radius`.
   *
   * @param value The authored envelope.
   * @param path Violation path of the envelope.
   * @param out Collector the violations are appended to.
   */
  export function validateCameraClearanceEnvelope(
    value: IAutoMovieCameraClearanceEnvelope,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    validateSphere(value.body, `${path}.body`, out);
    if (value.parentRig !== null)
      validateSphere(value.parentRig, `${path}.parentRig`, out);
  }

  /**
   * Validate a staged camera's depth-precision requirement before it reaches
   * the resolved scene.
   *
   * `minimumDepthBits` must be a positive integer small enough that `2^bits -
   * 1`, the largest zero-based depth code, is a safe integer, so at most 53,
   * and `maximumStepMeters`, the largest accepted gap between adjacent
   * representable depths, must be greater than zero. Violations go to `out` at
   * `<path>.minimumDepthBits` and `<path>.maximumStepMeters`.
   *
   * @param value The authored requirement.
   * @param path Violation path of the requirement.
   * @param out Collector the violations are appended to.
   */
  export function validateCameraDepthPrecision(
    value: IAutoMovieCameraDepthPrecisionConstraint,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const bits: number = value.minimumDepthBits;
    if (bits <= 0 || bits > 53)
      out.push(
        "range",
        `${path}.minimumDepthBits`,
        "minimum depth bits must produce an exact positive safe-integer maximum code index",
        bits,
      );
    const maximumStep: number = value.maximumStepMeters;
    if (maximumStep <= 0)
      out.push(
        "range",
        `${path}.maximumStepMeters`,
        "maximum adjacent depth step must be greater than zero metres",
        maximumStep,
      );
  }

  /**
   * Validate the staged atmosphere, the only check a fog gets before
   * `stageScene` lowers it verbatim into the scene and the renderer's fog law
   * reads it.
   *
   * {@link IAutoMovieFog} carries two facts and both are checked: an extinction
   * density, per metre, that must be at least zero, since a negative one has no
   * extinction meaning; and a canonical linear color with nullable alpha and a
   * matching optional sRGB label, checked by validateColor. Density has no
   * upper bound: a dense fog is a look, not a mistake. Violations go to `out`
   * at `<path>.density`, `<path>.color` and `<path>.color.<channel>`.
   *
   * @param fog The authored fog.
   * @param path Violation path of the fog.
   * @param out Collector the violations are appended to.
   */
  export function validateFogPlacement(
    fog: IAutoMovieFog,
    path: string,
    out: IAutoMovieViolationAppendRangeItemsSink,
  ): void {
    if (fog.density < 0)
      out.push(
        "range",
        `${path}.density`,
        `fog density must be >= 0, but was ${describeInvalidValue(fog.density)}`,
        fog.density,
      );
    AutoMovieEngineValidation.validateColor(fog.color, `${path}.color`, out);
  }

  /**
   * The staging light contract, per kind: each placement takes exactly the
   * parameters its `type` can act on, so `stageScene` can lower it to the scene
   * light that kind names without guessing.
   *
   * - Every light has nonnegative intensity.
   * - An aimed light (`directional`, `spot`, `area`) needs a finite non-zero
   *   `direction`, and a `point` light must not carry one, since it radiates
   *   every way.
   * - A positioned light (`point`, `spot`, `area`) needs a finite `position`, and
   *   a `directional` light must not carry one, since it is infinitely
   *   distant.
   * - `range` belongs to the two punctual falloff kinds and must be at least
   *   zero; `coneAngle` belongs to `spot` alone, within `(0, 90]`; `width` and
   *   `height` belong to `area` alone and must be positive, and both are
   *   reported when both are wrong.
   * - `color`, when given, follows validateColor's canonical linear RGBA rule,
   *   including nullable alpha and an optional matching sRGB hex label.
   * - `castShadow` is refused on an `area` light, which renders no shadow map,
   *   and when `true` requires `shadow`; `shadow` requires `castShadow: true`
   *   and carries a positive safe-integer `mapSize`, a positive `near` and a
   *   `far` beyond it.
   *
   * A parameter that cannot act is refused rather than ignored, because
   * silently dropping a `coneAngle` on a point light stages a light that is not
   * the one authored.
   */
  export function validateLightPlacementShape(
    light: IAutoMovieStageLight.IInput,
    path: string,
    out: IAutoMovieViolationAppendRangeItemsSink,
  ): void {
    if (light.intensity < 0)
      out.push(
        "range",
        `${path}.intensity`,
        `intensity must be >= 0, but was ${describeInvalidValue(light.intensity)}`,
        light.intensity,
      );
    const type: IAutoMovieLight["type"] = lightTypeOf(light);
    const aimed: boolean = type !== "point";
    const positioned: boolean = type !== "directional";
    // Distance falloff is narrower than "has a position": an area panel stands
    // somewhere and still takes no range, because its falloff follows from the
    // panel's own extent.
    const falloff: boolean = type === "point" || type === "spot";

    if (light.direction === undefined) {
      if (aimed)
        out.push(
          "type",
          `${path}.direction`,
          `${AutoMovieEngineText.withArticle(type)} light is aimed and needs a direction`,
          light.direction,
        );
    } else if (!aimed)
      out.push(
        "type",
        `${path}.direction`,
        `a point light radiates in every direction and takes no direction`,
        light.direction,
      );
    else if (AutoMovieEngineVector3.length(light.direction) === 0)
      out.push(
        "range",
        `${path}.direction`,
        `direction must be a non-zero vector`,
        light.direction,
      );

    if (light.position === undefined) {
      if (positioned)
        out.push(
          "type",
          `${path}.position`,
          `${AutoMovieEngineText.withArticle(type)} light stands somewhere in the world and needs a position`,
          light.position,
        );
    } else if (!positioned)
      out.push(
        "type",
        `${path}.position`,
        `a directional light is infinitely distant and takes no position`,
        light.position,
      );

    if (light.range !== undefined) {
      if (!falloff)
        out.push(
          "type",
          `${path}.range`,
          `${AutoMovieEngineText.withArticle(type)} light has no distance falloff and takes no range`,
          light.range,
        );
      else if (light.range < 0)
        out.push(
          "range",
          `${path}.range`,
          `light range must be >= 0 (0 = infinite), but was ${describeInvalidValue(light.range)}`,
          light.range,
        );
    }

    if (light.coneAngle !== undefined) {
      if (type !== "spot")
        out.push(
          "type",
          `${path}.coneAngle`,
          `only a spot light has a cone; ${AutoMovieEngineText.withArticle(type)} light takes no coneAngle`,
          light.coneAngle,
        );
      else if (light.coneAngle <= 0 || light.coneAngle > 90)
        out.push(
          "range",
          `${path}.coneAngle`,
          `spot coneAngle must be within (0, 90], but was ${describeInvalidValue(light.coneAngle)}`,
          light.coneAngle,
        );
    }

    validateLightExtent(light, type, path, out);
    if (light.color !== undefined)
      AutoMovieEngineValidation.validateColor(light.color, `${path}.color`, out);
    validateLightShadow(light, type, path, out);
  }

  /*
   * A light aims its local `-Z`, the glTF camera and light convention.
   */
  const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

  /*
   * A spot's cone half-angle in degrees when the placement leaves it out.
   */
  const DEFAULT_CONE_ANGLE: number = 45;

  /*
   * A fresh identity rotation, so no two lights share one object.
   */
  function identityRotation(): IAutoMovieQuaternion {
    return {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    };
  }

  /*
   * World up, the axis `facingDeg` turns about.
   */
  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /*
   * One clearance sphere: a positive radius.
   */
  function validateSphere(
    sphere: IAutoMovieCameraClearanceSphere,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    if (sphere.radius <= 0)
      out.push(
        "range",
        `${path}.radius`,
        "camera clearance radius must be greater than zero",
        sphere.radius,
      );
  }

  /*
   * The panel's extent: required exactly on an `area` light, refused elsewhere.
   *
   * Both axes are checked, not just the first missing one, so an author who typed
   * neither is told both rather than being walked through the same placement one
   * recompile at a time.
   */
  function validateLightExtent(
    light: IAutoMovieStageLight.IInput,
    type: IAutoMovieLight["type"],
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const axes: readonly ("width" | "height")[] = ["width", "height"];
    for (const axis of axes) {
      const value: number | undefined = light[axis];
      if (value === undefined) {
        if (type === "area")
          out.push(
            "type",
            `${path}.${axis}`,
            `an area light is a rectangular panel and needs a ${axis}`,
            value,
          );
      } else if (type !== "area")
        out.push(
          "type",
          `${path}.${axis}`,
          `only an area light has extent; a ${type} light takes no ${axis}`,
          value,
        );
      else if (value <= 0)
        out.push(
          "range",
          `${path}.${axis}`,
          `area ${axis} must be greater than zero, but was ${describeInvalidValue(value)}`,
          value,
        );
    }
  }

  /*
   * `castShadow` and `shadow`: a flag refused on an area light, and settings
   * present exactly when the flag is `true`, with a positive `near` and `far`
   * beyond it.
   */
  function validateLightShadow(
    light: IAutoMovieStageLight.IInput,
    type: IAutoMovieLight["type"],
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    // A rectangular area source is integrated analytically, so `three.js` renders
    // no shadow map for it. Accepting the flag would stage a light that says it
    // occludes and never does; the correction is a spot or directional key
    // beside the panel. The refusal replaces the shadow-settings demand rather
    // than joining it: asking an author to tune a map that will never be
    // rendered is worse advice than none.
    if (light.castShadow !== undefined && type === "area") {
      out.push(
        "type",
        `${path}.castShadow`,
        "an area light is analytically integrated and casts no shadow map; use a punctual key light for occlusion",
        light.castShadow,
      );
      return;
    }
    if (light.shadow === undefined) {
      if (light.castShadow === true)
        out.push(
          "type",
          `${path}.shadow`,
          "a shadow-casting light requires deterministic shadow settings",
          light.shadow,
        );
      return;
    }
    if (light.castShadow !== true)
      out.push(
        "type",
        `${path}.shadow`,
        "shadow settings require castShadow to be true",
        light.shadow,
      );
    const shadow: IAutoMovieLightShadow = light.shadow;
    const mapSize: number = shadow.mapSize;
    if (mapSize <= 0)
      out.push(
        "range",
        `${path}.shadow.mapSize`,
        "shadow mapSize must be positive",
        mapSize,
      );
    const near: number = shadow.near;
    const far: number = shadow.far;
    if (near <= 0)
      out.push(
        "range",
        `${path}.shadow.near`,
        "shadow near must be greater than zero",
        near,
      );
    if (far <= near)
      out.push(
        "range",
        `${path}.shadow.far`,
        "shadow far must be greater than near",
        far,
      );
  }
}
