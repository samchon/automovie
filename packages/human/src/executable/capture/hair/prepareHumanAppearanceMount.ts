import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowBinding } from "../../../internal/brow-appearance/IHumanBrowBinding";
import type { IHumanBrowProfile } from "../../../internal/brow-appearance/IHumanBrowProfile";
import { prepareHumanBrowAppearance } from "../../../internal/brow-appearance/prepareHumanBrowAppearance";
import { listHumanScalpHairRefusals } from "../../../internal/scalp-hair";
import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowPainter } from "../hair-material/IHumanBrowPainter";
import { prepareHumanBrowPaint } from "../hair-material/prepareHumanBrowPaint";
import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./IHumanAppearanceMount";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairMount } from "./IHumanHairMount";
import { prepareHumanHairMount } from "./prepareHumanHairMount";

/** Instance user-data key that marks the single live appearance mount. */
const MOUNTED: string = "automovieAppearanceMount";

/**
 * Mount scalp hair and brow paint on one rendered instance of one prepared skin.
 *
 * Register the hair with the head's own inverse bind and the body's bind
 * matrix, so a head-weighted scalp vertex and its hair agree in every pose,
 * including the pose at mounting. Brows paint the drawn skin's vertex colour
 * factors, which the template shares with its siblings: draw from a private
 * template with one live instance, as the capture hosts do. One mount may hold
 * an instance at a time. A later shape edit retires the mount, because its
 * guides and brow fields sample the prepared rest skin.
 *
 * @param skin Immutable prepared rest skin the instance was built from.
 * @param instance Live instance whose body part is skinned to a head bone.
 * @throws {Error} For a disposed or already mounted instance, a body without
 *   a skinned head, or a drawn body that does not match the prepared skin.
 */
export function prepareHumanAppearanceMount(
  skin: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "owners" | "eyeMeshes" | "restBones" | "revision"
  >,
  instance: IAutoMovieRenderModelInstance,
): IHumanAppearanceMount {
  if (instance.disposed) throw new Error("The render instance has been disposed.");
  const data: THREE.Object3D["userData"] = instance.model.object.userData;
  if (data[MOUNTED] !== undefined)
    throw new Error("The render instance already carries an appearance mount.");
  const part: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(part instanceof THREE.SkinnedMesh))
    throw new Error("Appearance requires a skinned body part.");
  // A validated alias keeps the narrowed type inside the mount's closures.
  const body: THREE.SkinnedMesh = part;
  const head: THREE.Object3D | undefined = instance.model.bones.get("head");
  const slot: number = head instanceof THREE.Bone ? body.skeleton.bones.indexOf(head) : -1;
  if (head === undefined || slot < 0)
    throw new Error("Appearance requires a head bone in the body skeleton.");
  if ((instance.detachedGpuBytes?.detachedGeometryCount ?? 0) !== 0)
    throw new Error("Appearance requires the instance's prepared rest shape.");
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const count: number =
    (readPreparedMeshBuffers(bodyMesh)?.positions ?? bodyMesh.positions).length / 3;
  const geometry: THREE.BufferGeometry = body.geometry;
  const rows: unknown = geometry.userData.automovieSourceVertices;
  const drawn: number = geometry.getAttribute("position").count;
  if (rows === undefined ? drawn !== count :
      !(rows instanceof Int32Array) || rows.length !== drawn ||
      rows.some((row: number): boolean => !(row >= 0 && row < count)))
    throw new Error("The drawn body does not match the prepared skin.");

  // Skinning draws boneWorld · inverseBind · bindMatrix · v for a vertex
  // weighted to one bone. As a child of that bone, hair in the body's
  // figure metres takes the remaining inverseBind · bindMatrix.
  const inverse: THREE.Matrix4 = body.skeleton.boneInverses[slot]!.clone();
  const bind: THREE.Matrix4 = body.bindMatrix.clone();
  const revision: string = skin.revision;
  const hair: IHumanHairMount = prepareHumanHairMount(skin, head, inverse.clone().multiply(bind));
  const brow: IHumanBrowProfile = { margins: 0, ridges: 0, fields: 0, masks: 0 };
  const brows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(skin, brow);
  const painter: IHumanBrowPainter = prepareHumanBrowPaint(instance, skin);
  let disposed: boolean = false;
  data[MOUNTED] = true;

  function check(): void {
    if (disposed) throw new Error("The appearance mount has been disposed.");
    if (instance.disposed || skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Retired appearance binding.");
    if (body.geometry !== geometry || !body.bindMatrix.equals(bind) ||
        !body.skeleton.boneInverses[slot]!.equals(inverse))
      throw new Error("The instance's rest shape changed after mounting.");
  }

  function refuse(choice: IHumanAppearanceChoice | undefined): string[] {
    const findings: string[] =
      choice?.hair === undefined ? [] : listHumanScalpHairRefusals(choice.hair);
    const pair: IHumanAppearanceChoice["browPair"] = choice?.browPair;
    if (pair !== undefined)
      for (const side of ["left", "right"] as const) {
        // Bounds of IAutoMovieHumanBrowAppearance with its documented defaults.
        const thickness: number = pair[side].thickness ?? 1;
        const density: number = pair[side].density ?? 0.85;
        if (!(thickness >= 0.3 && thickness <= 2))
          findings.push(`browPair.${side}.thickness ${thickness} is outside 0.3 to 2.`);
        if (!(density >= 0 && density <= 1))
          findings.push(`browPair.${side}.density ${density} is outside 0 to 1.`);
      }
    return findings;
  }

  return {
    apply(choice: IHumanAppearanceChoice | undefined, representation: "direct" | "cards"): void {
      check();
      const findings: string[] = refuse(choice);
      if (findings.length !== 0)
        throw new AggregateError(
          findings.map((finding: string): RangeError => new RangeError(finding)),
          "Unsupported appearance: " + findings.join(" "),
        );
      // Stage everything that can fail before the first visible change.
      // The painter validates the complete pair before writing colours.
      const draw: IHumanHairDraw | null = hair.stage(choice?.hair, representation);
      const paints: readonly IHumanBrowBinding[] = brows(choice?.browPair);
      painter.apply(paints);
      hair.show(draw);
    },
    profile: { hair: hair.profile, brow },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      try { hair.dispose(); }
      catch (error) { failures.push(error); }
      try { painter.dispose(); }
      catch (error) { failures.push(error); }
      delete data[MOUNTED];
      if (failures.length !== 0)
        throw new AggregateError(failures, "Appearance disposal failed.");
    },
  };
}
