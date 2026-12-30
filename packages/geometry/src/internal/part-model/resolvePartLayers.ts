import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
  IAutoMoviePartLayer,
  IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { holdsChoice } from "../family/holdsChoice";
import { expandTubeIntervals } from "../model-form/expandTubeIntervals";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { roundCounts } from "../primitive-meshing/roundCounts";
import type { IResolvedPartLayers } from "./IResolvedPartLayers";
import { bindPartPayload } from "./bindPartPayload";

type CoverMassItem = IResolvedPartLayers["coverMasses"][number];

/**
 * Validate and resolve inside-out `IAutoMoviePartLayer` declarations (`"coat"` and `"cover"`)
 * for one part leaf (#8822).
 *
 * - Reports duplicate `order` collisions on overlapping targets and unknown face references
 *   without letting an invalid coat erase a valid physical cover.
 * - Accumulates radial prefixes for whole-part physical `"cover"` layers (`r0 -> r0 + t1 -> ...`),
 *   computing exact annular shell volume and inertia without double-counting the core.
 * - Splits face-targeted paint zones / face layers into disjoint drawing meshes with metric UVs.
 */
export function resolvePartLayers<TShape extends IAutoMovieModelShape>(props: {
  readonly shape: TShape;
  readonly baseSubstance: string | null;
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

      if (!(bound.order >= 0) || bound.order === Infinity) {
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
        if (!(bound.thickness > 0) || bound.thickness === Infinity) {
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

  // Accumulate radial prefixes for whole-part physical covers (`r0 -> r0 + t1 -> ...`).
  let exposedSubstance: string | null = baseSubstance;
  let totalCoverThickness: number = 0;
  let expandedShape: IAutoMovieModelShape = shape;
  const coverMasses: CoverMassItem[] = [];

  if (wholeCovers.length > 0) {
    for (const entry of wholeCovers) {
      totalCoverThickness += entry.layer.thickness;
      exposedSubstance = entry.layer.substance;
    }
    if (shape.type === "cylinder") {
      let rIn: number = shape.radius;
      const len: number = shape.height;
      for (const { layer, path } of wholeCovers) {
        const rOut: number = rIn + layer.thickness;
        const vol: number = Math.PI * len * (rOut - rIn) * (rOut + rIn);
        if (!drawnOnly && vol > 0) {
          const density: number = substanceDensity(layer.substance);
          const mass: number = density * vol;
          const r2Sum: number = rIn * rIn + rOut * rOut;
          const iy: number = 0.5 * r2Sum;
          const ixz: number = (3 * r2Sum + len * len) / 12;
          if (mass > 0 && mass < Infinity) {
            coverMasses.push({
              substance: layer.substance,
              thickness: layer.thickness,
              innerRadius: rIn,
              outerRadius: rOut,
              volume: vol,
              mass,
              unitInertia: { x: ixz, y: iy, z: ixz },
              path,
            });
          }
        }
        rIn = rOut;
      }
      expandedShape = { ...shape, radius: rIn };
    } else if (shape.type === "capsule") {
      let rIn: number = shape.radius;
      const len: number = shape.height;
      for (const { layer, path } of wholeCovers) {
        const rOut: number = rIn + layer.thickness;
        const cylVol: number = Math.PI * len * (rOut - rIn) * (rOut + rIn);
        const capVol: number = (4 / 3) * Math.PI * (rOut * rOut * rOut - rIn * rIn * rIn);
        const vol: number = cylVol + capVol;
        if (!drawnOnly && vol > 0) {
          const density: number = substanceDensity(layer.substance);
          const mass: number = density * vol;
          const r2Sum: number = rIn * rIn + rOut * rOut;
          const iy: number = 0.5 * r2Sum;
          const ixz: number = (3 * r2Sum + len * len) / 12;
          if (mass > 0 && mass < Infinity) {
            coverMasses.push({
              substance: layer.substance,
              thickness: layer.thickness,
              innerRadius: rIn,
              outerRadius: rOut,
              volume: vol,
              mass,
              unitInertia: { x: ixz, y: iy, z: ixz },
              path,
            });
          }
        }
        rIn = rOut;
      }
      expandedShape = { ...shape, radius: rIn };
    } else if (shape.type === "tube") {
      const stations = issues.attempt("model.form", [...layersPath.slice(0, -1), "element", "shape", "stations"],
        () => expandTubeIntervals(shape.stations)) ?? [];
      let prefix: number = 0;
      for (const { layer, path } of wholeCovers) {
        const nextPrefix: number = prefix + layer.thickness;
        let vol: number = 0;
        let maxR: number = 0;
        let minY: number = Infinity;
        let maxY: number = -Infinity;
        for (let si: number = 0; si + 1 < stations.length; ++si) {
          const s0 = stations[si]!;
          const s1 = stations[si + 1]!;
          const h: number = Math.abs(s1.y - s0.y);
          if (s0.y < minY) minY = s0.y;
          if (s1.y < minY) minY = s1.y;
          if (s0.y > maxY) maxY = s0.y;
          if (s1.y > maxY) maxY = s1.y;
          const rIn0: number = s0.outer + prefix;
          const rIn1: number = s1.outer + prefix;
          const rOut0: number = s0.outer + nextPrefix;
          const rOut1: number = s1.outer + nextPrefix;
          if (rOut0 > maxR) maxR = rOut0;
          if (rOut1 > maxR) maxR = rOut1;
          const outerFrustum: number =
            (Math.PI * h * (rOut0 * rOut0 + rOut0 * rOut1 + rOut1 * rOut1)) / 3;
          const innerFrustum: number =
            (Math.PI * h * (rIn0 * rIn0 + rIn0 * rIn1 + rIn1 * rIn1)) / 3;
          vol += Math.max(0, outerFrustum - innerFrustum);
        }
        if (!drawnOnly && vol > 0) {
          const density: number = substanceDensity(layer.substance);
          const mass: number = density * vol;
          const span: number = Math.max(0, maxY - minY);
          const rInMean: number = Math.max(0, maxR - layer.thickness);
          const r2Sum: number = rInMean * rInMean + maxR * maxR;
          const iy: number = 0.5 * r2Sum;
          const ixz: number = (3 * r2Sum + span * span) / 12;
          if (mass > 0 && mass < Infinity) {
            coverMasses.push({
              substance: layer.substance,
              thickness: layer.thickness,
              innerRadius: rInMean,
              outerRadius: maxR,
              volume: vol,
              mass,
              unitInertia: { x: ixz, y: iy, z: ixz },
              path,
            });
          }
        }
        prefix = nextPrefix;
      }
      if (stations.length) expandedShape = {
        ...shape,
        stations: stations.map((st) => ({
          ...st,
          outer: st.outer + totalCoverThickness,
        })),
      };
    } else if (shape.type === "sphere") {
      let rIn: number = shape.radius;
      for (const { layer, path } of wholeCovers) {
        const rOut: number = rIn + layer.thickness;
        const rIn3: number = rIn * rIn * rIn;
        const rOut3: number = rOut * rOut * rOut;
        const vol: number = (4 / 3) * Math.PI * (rOut3 - rIn3);
        if (!drawnOnly && vol > 0) {
          const density: number = substanceDensity(layer.substance);
          const mass: number = density * vol;
          const rIn5: number = rIn3 * rIn * rIn;
          const rOut5: number = rOut3 * rOut * rOut;
          const unitI: number = 0.4 * ((rOut5 - rIn5) / (rOut3 - rIn3));
          if (mass > 0 && mass < Infinity) {
            coverMasses.push({
              substance: layer.substance,
              thickness: layer.thickness,
              innerRadius: rIn,
              outerRadius: rOut,
              volume: vol,
              mass,
              unitInertia: { x: unitI, y: unitI, z: unitI },
              path,
            });
          }
        }
        rIn = rOut;
      }
      expandedShape = { ...shape, radius: rIn };
    } else if (shape.type === "box") {
      let w: number = shape.width;
      let h: number = shape.height;
      let d: number = shape.depth;
      for (const { layer, path } of wholeCovers) {
        const nw: number = w + 2 * layer.thickness;
        const nh: number = h + 2 * layer.thickness;
        const nd: number = d + 2 * layer.thickness;
        const vol: number = nw * nh * nd - w * h * d;
        if (!drawnOnly && vol > 0) {
          const density: number = substanceDensity(layer.substance);
          const mass: number = density * vol;
          const ix: number = (nh * nh + nd * nd) / 12;
          const iy: number = (nw * nw + nd * nd) / 12;
          const iz: number = (nw * nw + nh * nh) / 12;
          if (mass > 0 && mass < Infinity) {
            coverMasses.push({
              substance: layer.substance,
              thickness: layer.thickness,
              innerRadius: 0,
              outerRadius: totalCoverThickness,
              volume: vol,
              mass,
              unitInertia: { x: ix, y: iy, z: iz },
              path,
            });
          }
        }
        w = nw;
        h = nh;
        d = nd;
      }
      expandedShape = { ...shape, width: w, height: h, depth: d };
    }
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
    totalCoverThickness,
    coverMasses,
    ...(wholeLook !== undefined ? { wholeLook } : {}),
    faceVisuals,
    splitMeshByGroups,
    splitPrimitiveByGroups,
  };
}

function substanceDensity(substance: string): number {
  const entry = Object.hasOwn(COMMON_MATERIALS, substance)
    ? COMMON_MATERIALS[substance]
    : undefined;
  const acoustic = entry?.acoustic;
  if (
    typeof acoustic === "object" &&
    acoustic !== null &&
    acoustic.type === "substance" &&
    acoustic.density > 0
  ) {
    return acoustic.density;
  }
  if (typeof acoustic !== "string") return 0;
  switch (acoustic) {
    case "metal":
      return 7850;
    case "wood":
      return 700;
    case "plastic":
      return 1200;
    case "glass":
      return 2500;
    case "stone":
      return 2400;
    case "soft":
      return 1150;
  }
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
  for (let i: number = 0; i < sides; ++i) {
    const next: number = (i + 1) % sides;
    indices.push(topCenter, topCenter + 1 + next, topCenter + 1 + i);
  }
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
  for (let i: number = 0; i < sides; ++i) {
    const next: number = (i + 1) % sides;
    indices.push(bottomCenter, bottomCenter + 1 + i, bottomCenter + 1 + next);
  }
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
