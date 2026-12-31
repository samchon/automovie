import type {
  AutoMovieAcousticMaterial,
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
  IAutoMovieModelSubstance,
  IAutoMoviePartLayer,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { holdsChoice } from "../family/holdsChoice";
import { cap } from "../loft/engineLoftTopology/cap";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { roundCounts } from "../primitive-meshing/roundCounts";
import type { IResolvedPartLayers } from "./IResolvedPartLayers";
import { bindPartPayload } from "./bindPartPayload";
import { coverShape } from "./coverShape";

/**
 * Validate and resolve inside-out `IAutoMoviePartLayer` declarations (`"coat"` and `"cover"`)
 * for one part leaf (#8822).
 *
 * - Reports duplicate `order` collisions on overlapping targets and unknown face references
 *   without letting an invalid coat erase a valid physical cover.
 * - Grows the shape by each whole-part `"cover"` from the inside outward and gives the shapes
 *   between which each cover lies. A cover that cannot grow the part is told.
 * - Splits face-targeted paint zones / face layers into disjoint drawing meshes with metric UVs.
 */
export function resolvePartLayers<TShape extends IAutoMovieModelShape>(props: {
  readonly shape: TShape;
  readonly baseSubstance: string | null;

  /** The substance that the element itself states, which a cover may name too. */
  readonly ownSubstance?: IAutoMovieModelSubstance | undefined;
  readonly layers:
    | readonly IAutoMovieModelDeclaration.IBind<IAutoMoviePartLayer, string>[]
    | undefined;
  readonly choices: Readonly<Record<string, string>>;
  readonly values: Readonly<Record<string, number>>;
  readonly units: Readonly<Record<string, string>>;
  readonly knownFaces: ReadonlySet<string> | null;
  readonly issues: ModelIssues;
  readonly layersPath: readonly (string | number)[];
  readonly drawnOnly: boolean;
}): IResolvedPartLayers<TShape> {
  const {
    shape,
    baseSubstance,
    ownSubstance,
    layers,
    choices,
    values,
    units,
    knownFaces,
    issues,
    layersPath,
    drawnOnly,
  } = props;

  const wholeCovers: { readonly layer: IAutoMoviePartLayer.ICover; readonly path: readonly (string | number)[] }[] = [];
  const wholeVisuals: IAutoMoviePartLayer[] = [];
  const faceBuckets: Map<string, IAutoMoviePartLayer[]> = new Map();
  const seenOrderByTarget: Map<string, Set<number>> = new Map();

  if (layers !== undefined && layers.length > 0) {
    for (let i: number = 0; i < layers.length; ++i) {
      const raw = layers[i]!;
      const layerPath: readonly (string | number)[] = [...layersPath, i];
      if (
        raw.when !== undefined &&
        !holdsChoice(choices, raw.when, (fault) => {
          issues.errors.push(fault.finding("model.bind", layerPath));
        })
      )
        continue;
      const bound: IAutoMoviePartLayer | undefined = issues.attempt(
        "model.bind",
        layerPath,
        (): IAutoMoviePartLayer =>
          bindPartPayload<IAutoMoviePartLayer>(raw, values, units),
      );
      if (!bound) continue;

      if (bound.order < 0 || bound.order === Infinity) {
        issues.tell(
          "model.drawing",
          "range",
          [...layerPath, "order"],
          `Layer order must be finite and nonnegative; received ${bound.order}.`,
          bound.order,
        );
        continue;
      }

      if (bound.type === "cover") {
        if (bound.thickness <= 0 || bound.thickness === Infinity) {
          issues.tell(
            "model.mass",
            "range",
            [...layerPath, "thickness"],
            `Physical cover thickness must be positive and finite; received ${bound.thickness}.`,
            bound.thickness,
          );
          continue;
        }
        if (!bound.substance || !bound.substance.trim()) {
          issues.tell(
            "model.mass",
            "range",
            [...layerPath, "substance"],
            "Physical cover requires a non-empty substance identifier.",
            bound.substance,
          );
          continue;
        }
      }

      const targets: string[] = [];
      if (bound.faces === undefined || bound.faces.length === 0) {
        targets.push("*");
      } else {
        for (let f: number = 0; f < bound.faces.length; ++f) {
          const faceName: string = bound.faces[f]!;
          if (knownFaces !== null && !knownFaces.has(faceName)) {
            issues.tell(
              "model.drawing",
              "reference",
              [...layerPath, "faces", f],
              `Layer references unknown face "${faceName}".`,
              faceName,
            );
            continue;
          }
          targets.push(faceName);
        }
        if (targets.length === 0) continue;
      }

      let orderConflict: boolean = false;
      for (const target of targets) {
        let usedOrders = seenOrderByTarget.get(target);
        if (!usedOrders) {
          usedOrders = new Set();
          seenOrderByTarget.set(target, usedOrders);
        }
        if (usedOrders.has(bound.order)) {
          issues.tell(
            "model.drawing",
            "conflict",
            [...layerPath, "order"],
            `Duplicate layer order ${bound.order} on target "${target}".`,
            bound.order,
          );
          orderConflict = true;
        } else {
          usedOrders.add(bound.order);
        }
      }
      if (orderConflict) continue;

      if (targets.length === 1 && targets[0] === "*") {
        wholeVisuals.push(bound);
        if (bound.type === "cover") {
          wholeCovers.push({ layer: bound, path: layerPath });
        }
      } else {
        if (bound.type === "cover")
          issues.tell(
            "model.form",
            "unsupported",
            [...layerPath, "faces"],
            "A cover adds thickness and mass to a whole part only, so on named faces it is just drawn.",
            targets.join(", "),
          );
        for (const faceName of targets) {
          let list = faceBuckets.get(faceName);
          if (!list) {
            list = [];
            faceBuckets.set(faceName, list);
          }
          list.push(bound);
        }
      }
    }
  }

  wholeCovers.sort((a, b) => a.layer.order - b.layer.order);
  wholeVisuals.sort((a, b) => a.order - b.order);

  const faceVisuals: Map<string, IAutoMoviePartLayer> = new Map();
  for (const [faceName, list] of faceBuckets) {
    list.sort((a, b) => a.order - b.order);
    faceVisuals.set(faceName, list[list.length - 1]!);
  }

  let exposedSubstance: string | null = baseSubstance;
  // Each cover lies on what the ones below it leave outside. The stations of a tube stay those
  // that are declared, so a finding of the covered form names them by their own index.
  let expandedShape: IAutoMovieModelShape = shape;
  const coverMasses: IResolvedPartLayers<TShape>["coverMasses"][number][] = [];
  for (const { layer, path } of wholeCovers) {
    const outside: IAutoMovieModelShape | null = coverShape(expandedShape, layer.thickness);
    if (outside === null) {
      issues.tell(
        "model.form",
        "unsupported",
        path,
        `A cover adds thickness and mass to a box, sphere, capsule, cylinder or tube, not to a shape of type "${shape.type}".`,
        shape.type,
      );
      continue;
    }
    const density: number | undefined = drawnOnly
      ? undefined
      : coverDensity(layer.substance, ownSubstance, issues, [...path, "substance"]);
    if (density !== undefined)
      coverMasses.push({
        inside: expandedShape as TShape, outside: outside as TShape, density, path,
      });
    exposedSubstance = layer.substance;
    expandedShape = outside;
  }

  let wholeLook: IResolvedPartLayers["wholeLook"];
  if (wholeVisuals.length > 0) {
    let color: string | undefined;
    let roughness: number | undefined;
    let opacity: number | undefined;
    let emissive: IAutoMoviePartLayer.ICoat["emissive"] | undefined;
    let decal: true | undefined;
    let image: IAutoMoviePartLayer.IImage | undefined;
    for (const layer of wholeVisuals) {
      if (layer.color !== undefined) color = layer.color;
      if (layer.roughness !== undefined) roughness = layer.roughness;
      if (layer.opacity !== undefined) opacity = layer.opacity;
      if (layer.emissive !== undefined) emissive = layer.emissive;
      if (layer.type === "coat" && layer.decal === true) decal = true;
      if (layer.image !== undefined) image = layer.image;
    }
    if (
      color !== undefined ||
      roughness !== undefined ||
      opacity !== undefined ||
      emissive !== undefined ||
      decal !== undefined ||
      image !== undefined
    ) {
      wholeLook = {
        ...(color !== undefined ? { color } : {}),
        ...(roughness !== undefined ? { roughness } : {}),
        ...(opacity !== undefined ? { opacity } : {}),
        ...(emissive !== undefined ? { emissive } : {}),
        ...(decal !== undefined ? { decal } : {}),
        ...(image !== undefined ? { image } : {}),
      };
    }
  }

  const splitMeshByGroups: IResolvedPartLayers<TShape>["splitMeshByGroups"] = (
    mesh,
    faceGroups,
    baseMaterial,
    partName,
  ) => {
      const hasOverride: boolean = faceGroups.some(
        (g) =>
          g.zoneId !== undefined ||
          g.color !== undefined ||
          g.material !== undefined ||
          faceVisuals.has(g.face),
      );
      if (!hasOverride || !mesh.indices || mesh.indices.length === 0) return null;

      interface IBucket {
        readonly groupKey: string;
        readonly material: IAutoMovieMaterial | null;
        readonly face: string | null;
        readonly zoneId?: string;
        readonly band?: readonly [number, number];
        readonly positions: number[];
        readonly normals: number[];
        readonly uvs: number[];
        readonly indices: number[];
      }
      const buckets: Map<string, IBucket> = new Map();
      const totalIdx: number = mesh.indices.length;
      const assigned: Uint8Array = new Uint8Array(totalIdx / 3);

      const getBucket = (
        groupKey: string,
        material: IAutoMovieMaterial | null,
        face: string | null,
        zoneId?: string,
        band?: readonly [number, number],
      ): IBucket => {
        let bucket = buckets.get(groupKey);
        if (!bucket) {
          bucket = {
            groupKey,
            material,
            face,
            ...(zoneId !== undefined ? { zoneId } : {}),
            ...(band !== undefined ? { band } : {}),
            positions: [],
            normals: [],
            uvs: [],
            indices: [],
          };
          buckets.set(groupKey, bucket);
        }
        return bucket;
      };

      const pushTri = (
        bucket: IBucket,
        tri: number,
      ): void => {
        const i0: number = mesh.indices![3 * tri]!;
        const i1: number = mesh.indices![3 * tri + 1]!;
        const i2: number = mesh.indices![3 * tri + 2]!;
        const baseV: number = bucket.positions.length / 3;
        for (const vi of [i0, i1, i2]) {
          const px: number = mesh.positions[3 * vi]!;
          const py: number = mesh.positions[3 * vi + 1]!;
          const pz: number = mesh.positions[3 * vi + 2]!;
          bucket.positions.push(px, py, pz);
          if (mesh.normals) {
            bucket.normals.push(
              mesh.normals[3 * vi]!,
              mesh.normals[3 * vi + 1]!,
              mesh.normals[3 * vi + 2]!,
            );
          }
          if (mesh.uvs) {
            // Keep mesh.uvs in raw surface metres so coordinateSource="surface-metres"
            // matches material.baseColorTexture.transform and Render band clipping directly.
            bucket.uvs.push(mesh.uvs[2 * vi]!, mesh.uvs[2 * vi + 1]!);
          }
        }
        bucket.indices.push(baseV, baseV + 1, baseV + 2);
      };

      for (const group of faceGroups) {
        const faceLayer: IAutoMoviePartLayer | undefined = faceVisuals.get(group.face);
        const overrideColor: string | undefined = faceLayer?.color ?? group.color;
        const overrideMat: string | undefined =
          (faceLayer?.type === "coat" ? faceLayer.material : faceLayer?.substance) ??
          group.material;
        const overrideRoughness: number | undefined = faceLayer?.roughness;
        const overrideOpacity: number | undefined = faceLayer?.opacity;
        const overrideEmissive: IAutoMovieColor | undefined = faceLayer?.emissive;
        const overrideImage: IAutoMoviePartLayer.IImage | undefined = faceLayer?.image;
        if (
          overrideColor === undefined &&
          overrideMat === undefined &&
          overrideRoughness === undefined &&
          overrideOpacity === undefined &&
          overrideEmissive === undefined &&
          overrideImage === undefined
        ) {
          continue;
        }
        const resolvedMat: IAutoMovieMaterial | null = materializeOverride(
          baseMaterial,
          partName,
          group.zoneId ?? group.face,
          overrideMat,
          overrideColor,
          overrideRoughness,
          overrideOpacity,
          overrideEmissive,
          overrideImage,
        );
        const bucketKey: string = `${group.zoneId ?? group.face}:${resolvedMat?.id ?? "default"}`;
        const bucket = getBucket(
          bucketKey,
          resolvedMat,
          group.face,
          group.zoneId,
          overrideImage?.band,
        );
        const triStart: number = Math.floor(group.start / 3);
        const triEnd: number = Math.min(assigned.length, Math.floor((group.start + group.count) / 3));
        for (let tri: number = triStart; tri < triEnd; ++tri) {
          if (assigned[tri] === 1) continue;
          assigned[tri] = 1;
          pushTri(bucket, tri);
        }
      }

      // Remaining faces without zone/face overrides stay in the base material group.
      let baseBucket: IBucket | undefined;
      for (let tri: number = 0; tri < assigned.length; ++tri) {
        if (assigned[tri] === 1) continue;
        baseBucket ??= getBucket("base", baseMaterial, null);
        pushTri(baseBucket, tri);
      }

      const result = [];
      for (const bucket of buckets.values()) {
        if (bucket.indices.length === 0) continue;
        result.push({
          groupKey: bucket.groupKey,
          material: bucket.material,
          face: bucket.face,
          ...(bucket.zoneId !== undefined ? { zoneId: bucket.zoneId } : {}),
          ...(bucket.band !== undefined ? { band: bucket.band } : {}),
          mesh: {
            positions: bucket.positions,
            normals: mesh.normals ? bucket.normals : null,
            uvs: mesh.uvs ? bucket.uvs : null,
            indices: bucket.indices,
            skin: null,
          },
        });
      }
      return result.length > 0 ? result : null;
  };

  const splitPrimitiveByGroups: IResolvedPartLayers<TShape>["splitPrimitiveByGroups"] = (
    primitive,
    baseMaterial,
    partName,
  ) => {
    if (primitive.type !== "cylinder" || faceVisuals.size === 0) return null;
    if (!faceVisuals.has("side") && !faceVisuals.has("top") && !faceVisuals.has("bottom"))
      return null;
    const { mesh, faceGroups } = buildUnwrappedCylinder(primitive);
    return splitMeshByGroups(mesh, faceGroups, baseMaterial, partName);
  };

  return {
    shape: expandedShape as TShape,
    exposedSubstance,
    coverMasses,
    ...(wholeLook !== undefined ? { wholeLook } : {}),
    faceVisuals,
    splitMeshByGroups,
    splitPrimitiveByGroups,
  };
}

/**
 * Chosen densities by what a material sounds as, kg/m³, near those of steel, hardwood,
 * polycarbonate, soda-lime glass, concrete and rubber.
 */
const CLASS_DENSITIES: Readonly<Record<Extract<AutoMovieAcousticMaterial, string>, number>> = {
  metal: 7850,
  wood: 700,
  plastic: 1200,
  glass: 2500,
  stone: 2400,
  soft: 1150,
};

/** The stated density of a substance, or that of its class with a warning. */
function coverDensity(
  id: string,
  own: IAutoMovieModelSubstance | undefined,
  issues: ModelIssues,
  path: readonly (string | number)[],
): number | undefined {
  const known: IAutoMovieModelSubstance | undefined = own?.id === id
    ? own
    : Object.hasOwn(COMMON_MATERIALS, id) ? COMMON_MATERIALS[id] : undefined;
  const acoustic: AutoMovieAcousticMaterial | undefined = known?.acoustic;
  const stated: number | undefined = known?.density?.value ??
    (typeof acoustic === "object" && acoustic.type === "substance" ? acoustic.density : undefined);
  if (stated !== undefined) return stated;
  if (typeof acoustic !== "string") {
    issues.tell(
      "model.mass",
      "reference",
      path,
      `The density of "${id}" is not known, so this cover weighs nothing.`,
      id,
    );
    return undefined;
  }
  const density: number = CLASS_DENSITIES[acoustic];
  issues.warn(
    "model.mass",
    "missing",
    path,
    `"${id}" states no density, so this cover weighs ${density} kg/m³, as its class "${acoustic}" does.`,
    id,
    "Name the substance that the element states, with its measured density.",
  );
  return density;
}

function materializeOverride(
  base: IAutoMovieMaterial | null,
  partName: string,
  tag: string,
  materialId?: string,
  colorHex?: string,
  roughness?: number,
  opacity?: number,
  emissive?: IAutoMovieColor,
  image?: IAutoMoviePartLayer.IImage,
): IAutoMovieMaterial {
  let baseColor: IAutoMovieColor =
    base?.baseColor ?? { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: "#808080" };
  if (colorHex !== undefined) {
    try {
      baseColor = AutoMovieGeometryMath.srgbHexToLinearColor(colorHex);
    } catch {
      // Keep base color when hex is malformed (already reported by caller/bind).
    }
  }
  const id: string = JSON.stringify([
    materialId ?? base?.id ?? partName,
    tag,
    colorHex ?? baseColor.hex ?? null,
    roughness ?? base?.roughness ?? 0.5,
    opacity ?? base?.opacity ?? 1,
    image?.id ?? null,
    ...(base?.metallic ? [base.metallic] : []),
  ]);
  const scaleU: number =
    image === undefined
      ? 1
      : typeof image.scaleMeters === "number"
        ? image.scaleMeters
        : image.scaleMeters[0];
  const scaleV: number =
    image === undefined
      ? 1
      : typeof image.scaleMeters === "number"
        ? image.scaleMeters
        : image.scaleMeters[1];
  return {
    id,
    name: `${partName}:${tag}`,
    baseColor,
    metallic: base?.metallic ?? 0,
    roughness: roughness ?? base?.roughness ?? 0.5,
    emissive: emissive ?? base?.emissive ?? null,
    opacity: opacity ?? base?.opacity ?? 1,
    baseColorTexture: image
      ? {
          asset: image.id,
          texCoord: 0,
          coordinateSource: "surface-metres",
          colorSpace: "srgb",
          transform: {
            scale: { x: 1 / scaleU, y: 1 / scaleV },
            offset: {
              x: -(image.offsetMeters?.[0] ?? 0) / scaleU,
              y: -(image.offsetMeters?.[1] ?? 0) / scaleV,
            },
            rotationDeg: image.rotationDeg ?? 0,
          },
        }
      : (base?.baseColorTexture ?? null),
  };
}

/**
 * Tessellate a cylinder with seam-duplicated unwrapped surface-metre UVs
 * `(u = R * theta, v = y + height / 2)` on `"side"` plus planar `"top"` and `"bottom"` caps.
 */
function buildUnwrappedCylinder(
  shape: Extract<IAutoMoviePrimitiveShape, { readonly type: "cylinder" }>,
): {
  readonly mesh: IAutoMovieMesh;
  readonly faceGroups: readonly {
    readonly face: string;
    readonly start: number;
    readonly count: number;
  }[];
} {
  const r: number = shape.radius;
  const h: number = shape.height;
  const halfH: number = h / 2;
  const sides: number = roundCounts(shape).sides;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Side wall: (sides + 1) columns so the seam at theta = 0 and theta = 2*pi has distinct UVs.
  const sideStart: number = 0;
  for (let i: number = 0; i <= sides; ++i) {
    const theta: number = (2 * Math.PI * i) / sides;
    const c: number = i === sides ? 1 : cosBinary64(theta);
    const s: number = i === sides ? 0 : sinBinary64(theta);
    const x: number = r * c;
    const z: number = r * s;
    const u: number = r * theta;
    // Bottom ring (v = 0)
    positions.push(x, -halfH, z);
    normals.push(c, 0, s);
    uvs.push(u, 0);
    // Top ring (v = h)
    positions.push(x, halfH, z);
    normals.push(c, 0, s);
    uvs.push(u, h);
  }
  for (let i: number = 0; i < sides; ++i) {
    const b0: number = 2 * i;
    const t0: number = b0 + 1;
    const b1: number = b0 + 2;
    const t1: number = b0 + 3;
    indices.push(b0, t0, b1, b1, t0, t1);
  }
  const sideCount: number = indices.length - sideStart;

  // Top cap (+Y)
  const topStart: number = indices.length;
  const topCenter: number = positions.length / 3;
  positions.push(0, halfH, 0);
  normals.push(0, 1, 0);
  uvs.push(0, 0);
  for (let i: number = 0; i < sides; ++i) {
    const theta: number = (2 * Math.PI * i) / sides;
    const x: number = r * cosBinary64(theta);
    const z: number = r * sinBinary64(theta);
    positions.push(x, halfH, z);
    normals.push(0, 1, 0);
    uvs.push(x, z);
  }
  cap(indices, Array.from({ length: sides }, (_, i) => topCenter + 1 + i), topCenter, true);
  const topCount: number = indices.length - topStart;

  // Bottom cap (-Y)
  const bottomStart: number = indices.length;
  const bottomCenter: number = positions.length / 3;
  positions.push(0, -halfH, 0);
  normals.push(0, -1, 0);
  uvs.push(0, 0);
  for (let i: number = 0; i < sides; ++i) {
    const theta: number = (2 * Math.PI * i) / sides;
    const x: number = r * cosBinary64(theta);
    const z: number = r * sinBinary64(theta);
    positions.push(x, -halfH, z);
    normals.push(0, -1, 0);
    uvs.push(x, z);
  }
  cap(indices, Array.from({ length: sides }, (_, i) => bottomCenter + 1 + i), bottomCenter, false);
  const bottomCount: number = indices.length - bottomStart;

  return {
    mesh: { positions, normals, uvs, indices, skin: null },
    faceGroups: [
      { face: "side", start: sideStart, count: sideCount },
      { face: "top", start: topStart, count: topCount },
      { face: "bottom", start: bottomStart, count: bottomCount },
    ],
  };
}
