import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { measureModelLocalBounds } from "../render-inventory/measureModelLocalBounds";
import { measureRenderModel } from "../render-inventory/measureRenderModel";
import type { IProxySourceDescriptor } from "./IProxySourceDescriptor";
import type { IProxySourceRequest } from "./IProxySourceRequest";

/**
 * Prepare a camera-independent invalidation digest, conservative bounds, and
 * total-cost profitability decision for a baked image proxy (#8764).
 *
 * Refuses single/low-use cases, skinned or morph-animated models, invalid/non-positive
 * cost estimates, and cases where total proxy cost (`bake + atlas + upload`) fails to
 * beat full or reduced geometry.
 */
export function prepareProxySource(
  request: IProxySourceRequest,
): IProxySourceDescriptor {
  const {
    model,
    expectedUses,
    estimatedBakeBytes,
    estimatedAtlasBytes,
    estimatedUploadBytes = 0,
  } = request;
  const rawMinUses: number = request.minUses ?? 4;
  const fullCost = measureRenderModel(model, null);
  const bounds = measureModelLocalBounds(model);
  const depthThickness: number = 2 * bounds.sphere.radius;
  const totalProxyBytes: number =
    estimatedBakeBytes + estimatedAtlasBytes + estimatedUploadBytes;
  const digest: string = digestSha256Bytes(
    encodePlainContent({
      id: model.id,
      materials: model.materials,
      parts: model.parts.map((part) => ({
        id: part.id,
        material: part.material,
        attachedBone: part.attachedBone,
        transform: part.transform,
        geometry: part.geometry,
      })),
    }).bytes,
  );

  const reject = (
    reason: IProxySourceDescriptor["reason"],
    amortizedSavingsBytes: number,
  ): IProxySourceDescriptor => ({
    eligible: false,
    reason,
    digest,
    bounds,
    depthThickness,
    fullTriangles: fullCost.triangles,
    fullGeometryBytes: fullCost.geometryBytes,
    estimatedTotalProxyBytes: totalProxyBytes,
    amortizedSavingsBytes,
  });

  if (model.parts.length === 0 || fullCost.triangles === 0) {
    return reject("empty_model", -totalProxyBytes);
  }
  const hasDynamicDeformation: boolean = model.parts.some(
    (part) =>
      part.attachedBone !== null ||
      (part.geometry.type === "mesh" &&
        (part.geometry.mesh.skin !== null ||
          (part.geometry.mesh.targets?.length ?? 0) > 0)),
  );
  if (hasDynamicDeformation) {
    return reject("dynamic_deformation", -totalProxyBytes);
  }
  // Single-use or invalid minUses (< 2) is unconditionally unprofitable.
  if (
    !Number.isFinite(rawMinUses) ||
    rawMinUses < 2 ||
    !Number.isFinite(expectedUses) ||
    expectedUses < rawMinUses
  ) {
    return reject("unprofitable", -totalProxyBytes);
  }
  if (
    !Number.isFinite(estimatedBakeBytes) ||
    !Number.isFinite(estimatedAtlasBytes) ||
    !Number.isFinite(estimatedUploadBytes) ||
    !Number.isFinite(totalProxyBytes) ||
    estimatedBakeBytes < 0 ||
    estimatedAtlasBytes < 0 ||
    estimatedUploadBytes < 0 ||
    totalProxyBytes <= 0
  ) {
    return reject("cost_unprofitable", -Infinity);
  }
  if (
    request.referenceGeometryBytes !== undefined &&
    (!Number.isFinite(request.referenceGeometryBytes) ||
      request.referenceGeometryBytes < 0)
  ) {
    return reject("cost_unprofitable", -Infinity);
  }

  const refBytes: number =
    request.referenceGeometryBytes !== undefined
      ? Math.min(fullCost.geometryBytes, request.referenceGeometryBytes)
      : fullCost.geometryBytes;
  const amortizedSavingsBytes: number = expectedUses * refBytes - totalProxyBytes;
  if (amortizedSavingsBytes <= 0) {
    return reject("cost_unprofitable", amortizedSavingsBytes);
  }

  return {
    eligible: true,
    reason: "eligible",
    digest,
    bounds,
    depthThickness,
    fullTriangles: fullCost.triangles,
    fullGeometryBytes: fullCost.geometryBytes,
    estimatedTotalProxyBytes: totalProxyBytes,
    amortizedSavingsBytes,
  };
}
