import {
  IAutoMovieColor,
  IAutoMovieLight,
  IAutoMovieLightBase,
  IAutoMovieQuaternion,
  IAutoMovieStageLight,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieCameraClearanceEnvelope,
  type IAutoMovieCameraClearanceSphere,
  type IAutoMovieCameraDepthPrecisionConstraint,
  type IAutoMovieFog,
  type IAutoMovieLightShadow,
  type IAutoMovieStageSetPiece,
  type IAutoMovieViolationAppendRangeItemsSink,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { describeInvalidValue } from "../internal/validation-diagnostics/describeInvalidValue";
import { validateColor } from "../internal/validation-diagnostics/validateColor";
import { UP } from "../internal/vectors/vector3/UP";
import { AutoMovieCoreMath } from "../math/AutoMovieCoreMath";
import { AutoMovieCoreMatrix4 } from "../math/AutoMovieCoreMatrix4";
import { AutoMovieCoreQuaternion } from "../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreTransform } from "../math/AutoMovieCoreTransform";
import { AutoMovieCoreVector3 } from "../math/AutoMovieCoreVector3";
import { AutoMovieCoreText } from "../text/AutoMovieCoreText";

/** Public operations for Auto Movie Engine Staging. */
export namespace AutoMovieCoreStaging {
  /**
   * Read a staged light's kind, defaulting to directional.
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
   * Deep-copy an accepted camera-clearance envelope.
   *
   * Centres and radii remain in metres. `null` is preserved.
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
   * Lower a light placement accepted by `validateLightPlacementShape`.
   *
   * The light points along local −Z. Defaults are the origin, neutral white, unlimited range and a 45-degree spot cone where applicable. Vectors, colour and shadow objects are shared.
   *
   * @param input The accepted staging light placement.
   * @returns The scene light of the placement's kind.
   */
  export function lowerLightPlacement(
    input: IAutoMovieStageLight.IInput,
  ): IAutoMovieLight {
    const light: IAutoMovieStageLight =
      input.type === undefined ? { ...input, type: "directional" } : input;
    const transform: IAutoMovieTransform = AutoMovieCoreTransform.of(
      light.position ?? { x: 0, y: 0, z: 0 },
      light.direction === undefined
        ? identityRotation()
        : AutoMovieCoreMath.rotationBetween(FORWARD, light.direction),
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
   * Compose the staged piece's column-major world matrix in TRS order.
   *
   * @param piece The staged set piece.
   * @returns A new sixteen-number matrix, column-major.
   */
  export function setPieceMatrix(piece: IAutoMovieStageSetPiece): number[] {
    const transform: IAutoMovieTransform = setPieceTransform(piece);
    return AutoMovieCoreMatrix4.compose(
      transform.translation,
      transform.rotation,
      transform.scale,
    );
  }

  /**
   * Resolve a staged scale to per-axis multipliers.
   *
   * Omission means unit scale. A vector is shared with the caller. `stageScene` validates positivity.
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
   * Resolve a staged piece's world transform.
   *
   * Use the authored rotation, otherwise turn about world +Y by `facingDeg` from +Z. Stage validation forbids both inputs together. Position, authored rotation and vector scale are shared.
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
        piece.rotation ?? AutoMovieCoreQuaternion.prepareAxisAngle(UP)(piece.facingDeg ?? 0),
      scale: setPieceScale(piece.scale),
    };
  }

  /**
   * Report camera-clearance spheres with nonpositive radii.
   *
   * Radii use metres. The optional parent-rig sphere is checked when present.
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
   * Report invalid staged depth-precision requirements.
   *
   * Require an integer from 1 through 53 bits and a positive maximum spacing in metres.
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
   * Report invalid staged fog density and colour.
   *
   * Extinction per metre must be nonnegative. Colour must meet the canonical linear RGBA contract.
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
    validateColor(fog.color, `${path}.color`, out);
  }

  /**
   * Report parameters invalid for the staged light's kind.
   *
   * Require finite nonzero directions on aimed lights and finite positions on positioned lights. Report direction or position on any other kind, and range, cone, or extents outside their applicable kinds.
   *
   * Intensity and range are nonnegative. A spot cone is in `(0, 90]` degrees, and area extents are positive. Area lights cannot cast shadows. Shadow settings require explicit casting, a positive safe-integer map size and ordered positive clip depths.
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
          `${AutoMovieCoreText.withArticle(type)} light is aimed and needs a direction`,
          light.direction,
        );
    } else if (!aimed)
      out.push(
        "type",
        `${path}.direction`,
        `a point light radiates in every direction and takes no direction`,
        light.direction,
      );
    else if (AutoMovieCoreVector3.length(light.direction) === 0)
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
          `${AutoMovieCoreText.withArticle(type)} light stands somewhere in the world and needs a position`,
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
          `${AutoMovieCoreText.withArticle(type)} light has no distance falloff and takes no range`,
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
          `only a spot light has a cone; ${AutoMovieCoreText.withArticle(type)} light takes no coneAngle`,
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
      validateColor(light.color, `${path}.color`, out);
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
    const directional: IAutoMovieLightShadow.IDirectional | undefined = shadow.directional;
    if (directional !== undefined) {
      const name: string = `${path}.shadow.directional`;
      if (type !== "directional" || light.castShadow !== true)
        out.push("type", name, "requires a shadow-casting directional light", directional);
      for (const axis of ["x", "y", "z"] as const) {
        const coordinate: number = directional?.anchor?.[axis];
        if (!Number.isFinite(coordinate))
          out.push("range", `${name}.anchor.${axis}`, "expected finite world metres", coordinate);
      }
      for (const edge of ["left", "right", "bottom", "top"] as const)
        if (!Number.isFinite(directional?.[edge]))
          out.push("range", `${name}.${edge}`, "expected finite camera metres", directional?.[edge]);
      if (directional?.left >= directional?.right)
        out.push("range", `${name}.right`, "right must exceed left", directional.right);
      if (directional?.bottom >= directional?.top)
        out.push("range", `${name}.top`, "top must exceed bottom", directional.top);
    }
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
    if (!(near > 0 && Number.isFinite(near)))
      out.push(
        "range",
        `${path}.shadow.near`,
        "shadow near must be greater than zero",
        near,
      );
    if (!(far > near && Number.isFinite(far)))
      out.push(
        "range",
        `${path}.shadow.far`,
        "shadow far must be greater than near",
        far,
      );
  }
}
