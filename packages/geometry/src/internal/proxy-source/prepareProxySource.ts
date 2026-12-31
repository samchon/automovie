import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { prepareRenderModelInventory } from "../render-inventory/prepareRenderModelInventory";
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
  const minUses: number = request.minUses ?? 4;
  const { cost: fullCost, bounds, repeats } = prepareRenderModelInventory(model);
  const referenceBytes: number = request.referenceGeometryBytes ?? fullCost.geometryBytes;
  const depthThickness: number = 2 * bounds.sphere.radius;
  const totalProxyBytes: number =
    estimatedBakeBytes + estimatedAtlasBytes + estimatedUploadBytes;
  // A repeated part has the content of its representative. Naming that one array for all of
  // its copies lets the encoder hash each distinct array once.
  const digest: string = digestSha256Bytes(
    encodePlainContent({
      id: model.id,
      materials: model.materials,
      parts: model.parts.map((part, i) => ({
        id: part.id,
        material: part.material,
        attachedBone: part.attachedBone,
        transform: part.transform,
        geometry: model.parts[repeats[i]!]!.geometry,
      })),
    }, undefined, new Map()).bytes,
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
  // One use never repays a bake, whatever minimum the caller states. The exact
  // product below needs a representable number of uses.
  const reusable: boolean =
    minUses >= 2 && expectedUses >= minUses && expectedUses < Infinity;
  if (!reusable) return reject("unprofitable", -totalProxyBytes);
  // The sum of three representable estimates can still overflow.
  const priced: boolean =
    estimatedBakeBytes >= 0 &&
    estimatedAtlasBytes >= 0 &&
    estimatedUploadBytes >= 0 &&
    totalProxyBytes > 0 &&
    totalProxyBytes < Infinity &&
    referenceBytes >= 0;
  if (!priced) return reject("cost_unprofitable", -Infinity);

  // A rounded sum and a rounded product can reverse a narrow saving.
  // Compare the original estimates, then round the reported difference.
  const savings = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(
      toMotionKeyFraction(expectedUses),
      toMotionKeyFraction(Math.min(fullCost.geometryBytes, referenceBytes)),
    ),
    addMotionKeyFractions(
      addMotionKeyFractions(toMotionKeyFraction(estimatedBakeBytes), toMotionKeyFraction(estimatedAtlasBytes)),
      toMotionKeyFraction(estimatedUploadBytes),
    ),
  );
  const amortizedSavingsBytes: number = roundMotionKeyFraction(savings);
  // A saving that rounds to zero or overflows cannot be reported as a number of bytes.
  if (amortizedSavingsBytes <= 0 || amortizedSavingsBytes === Infinity)
    return reject("cost_unprofitable", amortizedSavingsBytes);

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
