import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { HUMAN_CAPTURE_BODY_VIEWS } from "../HUMAN_CAPTURE_BODY_VIEWS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "../HUMAN_CAPTURE_POSE_MATRIX";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureBodyFrame } from "../IHumanCaptureBodyFrame";
import type { IHumanCapturePoseEntry } from "../IHumanCapturePoseEntry";
import { buildHumanCaptureActionMatrix } from "../buildHumanCaptureActionMatrix";
import { buildHumanCaptureBodyMatrix } from "../buildHumanCaptureBodyMatrix";
import type { IHumanVisemeScene } from "../viseme/IHumanVisemeScene";

/**
 * Draw an opaque sports set on a private, single-instance figure.
 * Keep the existing skin materials' deformation hooks. Their template is
 * exclusively owned by this draw scene and disposed with it.
 *
 * `underwear` and `report-dressed` first turn every surface into a matte
 * mannequin. `dressed` keeps the surfaces its caller painted and mounted.
 * `underwear` draws its own neutral, seated and sprint frames; the others
 * draw the report's frames.
 */
export function buildHumanUnderwearMatrix(
  input: Omit<IHumanVisemeScene, "mouth">,
  centre: THREE.Vector3,
  size: number,
  mount: (
    prepared: IAutoMovieHumanPreparedSkin,
    instance: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => { update(): void; dispose(): void },
  protocol: "report-dressed" | "underwear" | "dressed" = "underwear",
): IHumanCaptureActionScene {
  const { root, instance, prepared } = input;
  root.visible = false;
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof THREE.SkinnedMesh))
    throw new Error("A posed body mesh is required for the garment inspection.");
  const frames: IHumanCaptureBodyFrame[] = [];
  function add(name: string, ...views: number[]): void {
    const entryIndex: number = HUMAN_CAPTURE_POSE_MATRIX.findIndex(
      (entry: IHumanCapturePoseEntry): boolean => entry.name === name,
    );
    if (entryIndex < 0) throw new Error(`Missing garment pose ${name}.`);
    for (const index of views)
      frames.push({
        entryIndex,
        entry: HUMAN_CAPTURE_POSE_MATRIX[entryIndex]!,
        view: HUMAN_CAPTURE_BODY_VIEWS[index]!,
        region: null,
      });
  }
  if (protocol === "underwear") {
    add("neutral", 0, 1, 4, 5);
    add("seated-90-90", 4);
    add("athletic-sprint-compound", 4);
    add("seated-90-90", 2);
    add("athletic-sprint-compound", 5);
  }

  if (protocol !== "dressed") instance.model.object.traverse((
    object: THREE.Object3D,
  ): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const material: unknown = object.material;
    if (!(material instanceof THREE.MeshStandardMaterial))
      throw new Error("Expected a physical mannequin surface.");
    material.color.setHex(0xb9bec4);
    material.emissive.setHex(0);
    material.vertexColors = false;
    material.roughness = 1;
    material.metalness = 0;
    material.map = null;
    if (material instanceof THREE.MeshPhysicalMaterial)
      material.transmission = 0;
    material.needsUpdate = true;
  });
  const garment: ReturnType<typeof mount> = mount(prepared, instance, {
    bottom: "boxerBriefs",
    top: "bra",
    color: "#145c78",
  });
  const onPlaced = (): void => {
    if (!body.matrixWorld.equals(instance.model.object.matrixWorld))
      throw new Error("The garment requires body vertices in model space.");
    garment.update();
    for (const name of ["underwear.bra", "underwear.boxerBriefs"]) {
      const piece: THREE.Object3D | undefined = instance.model.object.getObjectByName(
        name,
      );
      if (!(piece instanceof THREE.Mesh) || !piece.visible ||
          !(piece.material instanceof THREE.Material) ||
          !piece.material.visible || piece.material.transparent || piece.material.opacity !== 1 ||
          !piece.geometry.getAttribute("position")?.count)
        throw new Error(`Missing opaque garment surface ${name}.`);
    }
  };
  try {
    const matrix: IHumanCaptureActionScene = protocol === "underwear"
      ? buildHumanCaptureBodyMatrix(input, { frames, onPlaced }, centre, size)
      : buildHumanCaptureActionMatrix(
          { ...input, mouth: prepared.mouth },
          "report",
          centre,
          size,
          onPlaced,
        );
    let disposed: boolean = false;
    return {
      ...matrix,
      async seek(seconds: number): Promise<void> {
        if (disposed) throw new Error("Disposed garment inspection.");
        root.visible = false;
        await matrix.seek(seconds);
        if (!disposed) root.visible = true;
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        try {
          garment.dispose();
        } finally {
          input.dispose();
        }
      },
    };
  } catch (error) {
    garment.dispose();
    throw error;
  }
}
