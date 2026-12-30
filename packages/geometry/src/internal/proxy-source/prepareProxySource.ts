import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { prepareRenderModelInventory } from "../render-inventory/measureRenderModel";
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
  const { cost: fullCost, bounds } = prepareRenderModelInventory(model);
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
    rawMinUses >= 2 &&
    rawMinUses < Infinity &&
    expectedUses >= rawMinUses &&
    expectedUses < Infinity
  ) {
    // Profitable reuse budget.
  } else {
    return reject("unprofitable", -totalProxyBytes);
  }
  // Proxy byte sum can overflow to Infinity when any component is non-representable.
  if (
    estimatedBakeBytes >= 0 &&
    estimatedAtlasBytes >= 0 &&
    estimatedUploadBytes >= 0 &&
    totalProxyBytes > 0 &&
    totalProxyBytes < Infinity
  ) {
    // Admissible positive total proxy cost.
  } else {
    return reject("cost_unprofitable", -Infinity);
  }
  if (request.referenceGeometryBytes !== undefined) {
    if (
      request.referenceGeometryBytes >= 0 &&
      request.referenceGeometryBytes < Infinity
    ) {
      // Admissible reference geometry byte size.
    } else {
      return reject("cost_unprofitable", -Infinity);
    }
  }

  const refBytes: number =
    request.referenceGeometryBytes !== undefined
      ? Math.min(fullCost.geometryBytes, request.referenceGeometryBytes)
      : fullCost.geometryBytes;
  // A rounded sum and a rounded product can reverse a narrow saving.
  // Compare the original estimates, then round the reported difference.
  const savings = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(toMotionKeyFraction(expectedUses), toMotionKeyFraction(refBytes)),
    addMotionKeyFractions(
      addMotionKeyFractions(toMotionKeyFraction(estimatedBakeBytes), toMotionKeyFraction(estimatedAtlasBytes)),
      toMotionKeyFraction(estimatedUploadBytes),
    ),
  );
  const amortizedSavingsBytes: number = roundMotionKeyFraction(savings);
  if (savings.numerator <= 0n || !(amortizedSavingsBytes > 0 && amortizedSavingsBytes < Infinity)) {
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
