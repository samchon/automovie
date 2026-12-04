import { AutoMovieIngestExternalModel } from "@automovie/ingest";
import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { throwsError } from "../../../../../test/src/features/internal/predicates";
import type { ExternalModelMatrixObject } from "./ExternalModelMatrixObject";
import { acceptsHumanoid } from "./acceptsHumanoid";
import { aliasHumanoid } from "./aliasHumanoid";
import { baseDocument } from "./baseDocument";
import { floatWeightHumanoid } from "./floatWeightHumanoid";
import { humanoidChanged } from "./humanoidChanged";
import { humanoidShapeFailures } from "./humanoidShapeFailures";
import { normalizedFloatWeightHumanoid } from "./normalizedFloatWeightHumanoid";
import { offsetHumanoid } from "./offsetHumanoid";
import { rejects } from "./rejects";
import { rejectsHumanoidPayload } from "./rejectsHumanoidPayload";
import { unsignedShortHumanoid } from "./unsignedShortHumanoid";
import { vrmFacts } from "./vrmFacts";

/**
 * Register humanoid/VRM cases plus negative FLOAT influence cancellation refusal.
 */
export function externalModelValidationFacts3(): [string, () => boolean][] {
  return [
    [
      "humanoidNeedsHips",
      (): boolean =>
        rejects(
          humanoidChanged(["nodes", 1, "name"], "Spine"),
          "requires a skin and a normalized hips",
          "gltf-humanoid-v1",
        ),
    ],
    [
      "skinBindingNeedsMesh",
      (): boolean =>
        rejects(
          humanoidChanged(["nodes", 0, "mesh"], undefined),
          "binds a skin without a render mesh",
          "gltf-humanoid-v1",
        ),
    ],
    [
      "humanoidNeedsBoundPrimitive",
      (): boolean =>
        rejects(
          humanoidChanged(["nodes", 0, "skin"], undefined),
          "complete skin binding",
          "gltf-humanoid-v1",
        ),
    ],
    [
      "humanoidNeedsJointAttribute",
      (): boolean =>
        rejects(
          humanoidChanged(
            ["meshes", 0, "primitives", 0, "attributes", "JOINTS_0"],
            undefined,
          ),
          "attributes.JOINTS_0",
          "gltf-humanoid-v1",
        ),
    ],
    [
      "humanoidNeedsWeightAttribute",
      (): boolean =>
        rejects(
          humanoidChanged(
            ["meshes", 0, "primitives", 0, "attributes", "WEIGHTS_0"],
            undefined,
          ),
          "attributes.WEIGHTS_0",
          "gltf-humanoid-v1",
        ),
    ],
    ...humanoidShapeFailures(),
    [
      "humanoidJointMustStayInsideSkin",
      (): boolean =>
        rejectsHumanoidPayload((payload: Buffer): void => {
          payload[36] = 1;
        }, "cites joint 1 outside skin"),
    ],
    [
      "humanoidNeedsPositiveWeight",
      (): boolean =>
        rejectsHumanoidPayload(
          (payload: Buffer): Buffer => payload.fill(0, 48, 60),
          "has no positive skin weight",
        ),
    ],
    [
      "skinAccessorCannotBeSparse",
      (): boolean =>
        rejects(
          humanoidChanged(["accessors", 1, "sparse"], {
            count: 1,
            indices: { bufferView: 1, componentType: 5121 },
            values: { bufferView: 1 },
          }),
          "Skin accessor 1 may not use sparse overrides",
          "gltf-humanoid-v1",
        ),
    ],
    [
      "humanoidU16Accessors",
      (): boolean => acceptsHumanoid(unsignedShortHumanoid()),
    ],
    [
      "humanoidFloatWeights",
      (): boolean => acceptsHumanoid(floatWeightHumanoid()),
    ],
    [
      "humanoidNegativeFloatWeightCannotBeCancelled",
      (): boolean => {
        const fixture: {
          document: ExternalModelMatrixObject;
          payload: Buffer;
        } = floatWeightHumanoid();
        // The sum is exactly one; it cannot certify each component's sign.
        fixture.payload.writeFloatLE(-0.25, 48);
        fixture.payload.writeFloatLE(1.25, 52);
        return rejects(
          fixture.document,
          "vertex 0 component 0 has negative skin weight -0.25",
          "gltf-humanoid-v1",
          (uri: string): Uint8Array | null =>
            uri === "human.bin" ? fixture.payload : null,
        );
      },
    ],
    [
      "humanoidNormalizedFloatWeights",
      (): boolean => acceptsHumanoid(normalizedFloatWeightHumanoid()),
    ],
    [
      "humanoidOffsetDefaults",
      (): boolean => acceptsHumanoid(offsetHumanoid()),
    ],
    [
      "humanoidIgnoresUnmappedAliases",
      (): boolean => acceptsHumanoid(aliasHumanoid()),
    ],
    [
      "pathWithoutExtension",
      (): boolean =>
        throwsError(
          (): IAutoMovieExternalModelInspection =>
            AutoMovieIngestExternalModel.inspectBytes({
              path: "public/models/matrix",
              bytes: Buffer.from(JSON.stringify(baseDocument()), "utf8"),
              profile: "gltf-static-v1",
            }),
          "must end in .gltf, .glb, or .vrm",
        ),
    ],
    ...vrmFacts(),
  ];
}
