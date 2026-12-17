import type {
  IAutoMovieHumanBrowAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowProfile } from "../../../internal/brow-appearance/IHumanBrowProfile";
import { prepareHumanBrowAppearance } from "../../../internal/brow-appearance/prepareHumanBrowAppearance";
import { listHumanScalpHairRefusals } from "../../../internal/scalp-hair";
import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowPainter } from "../hair-material/IHumanBrowPainter";
import { prepareHumanBrowPaint } from "../hair-material/prepareHumanBrowPaint";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./IHumanAppearanceMount";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairMount } from "./IHumanHairMount";
import { prepareHumanHairMount } from "./prepareHumanHairMount";

/**
 * Mount scalp hair and brow paint on one rendered instance of one prepared skin.
 *
 * Register the hair with the head's own inverse bind and the body's bind
 * matrix, so a head-weighted scalp vertex and its hair agree in every pose,
 * including the pose at mounting. Brows paint the drawn skin's vertex colour
 * factors, which the template shares with its siblings: draw from a private
 * template with one live instance, as the capture hosts do. One mount may hold
 * an instance at a time. A later change of the instance's rest shape retires
 * the mount, because its guides and brow fields sample the prepared rest
 * skin; contact, which copies the pieces it writes, does not.
 *
 * @param skin Immutable prepared rest skin the instance was built from.
 * @param instance Live instance whose body part is skinned to a head bone.
 * @throws {Error} For a disposed or already mounted instance, a body without
 *   a skinned head, or a drawn body that does not match the prepared skin.
 */
export function prepareHumanAppearanceMount(
  skin: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "eyeMeshes" | "lidMargins" | "owners" | "restBones" | "revision"
  >,
  instance: IAutoMovieRenderModelInstance,
  readSource = prepareHumanDrawSource(),
): IHumanAppearanceMount {
  if (instance.disposed)
    throw new Error("The render instance has been disposed.");
  const data: THREE.Object3D["userData"] = instance.model.object.userData;
  if (data[MOUNTED] !== undefined)
    throw new Error("The render instance already carries an appearance mount.");
  const part: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(part instanceof THREE.SkinnedMesh))
    throw new Error("Appearance requires a skinned body part.");
  // A validated alias keeps the narrowed type inside the mount's closures.
  const body: THREE.SkinnedMesh = part;
  const head: THREE.Object3D | undefined = instance.model.bones.get("head");
  const slot: number = head instanceof THREE.Bone
    ? body.skeleton.bones.indexOf(head)
    : -1;
  if (head === undefined || slot < 0)
    throw new Error("Appearance requires a head bone in the body skeleton.");
  if (instance.shapeRevision !== 0)
    throw new Error("Appearance requires the instance's prepared rest shape.");
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const count: number =
    (readPreparedMeshBuffers(bodyMesh)?.positions ??
      bodyMesh.positions).length /
      3;
  const geometry: THREE.BufferGeometry = body.geometry;
  const rows: unknown = readSource(geometry);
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
  const hair: IHumanHairMount = prepareHumanHairMount(
    skin,
    head,
    inverse.clone().multiply(bind),
  );
  const brow: IHumanBrowProfile = {
    margins: 0,
    ridges: 0,
    fields: 0,
    masks: 0,
  };
  const brows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(
    skin,
    brow,
  );
  const painter: IHumanBrowPainter = prepareHumanBrowPaint(
    instance,
    skin,
    readSource,
  );
  let shownHair: IAutoMovieHumanScalpHair | undefined;
  let shownRepresentation: "direct" | "cards" | undefined;
  let shownBrows: IHumanAppearanceChoice["browPair"];
  let disposed: boolean = false;
  data[MOUNTED] = true;

  function check(): void {
    if (disposed) throw new Error("The appearance mount has been disposed.");
    if (
      instance.disposed ||
      skin.revision !== revision ||
      skin.bodyMesh !== bodyMesh
    )
      throw new Error("Retired appearance binding.");
    if (instance.shapeRevision !== 0)
      throw new Error("The instance's rest shape changed after mounting.");
  }

  function snapshotBrow(
    side: "left" | "right",
    input: IAutoMovieHumanBrowAppearance,
    findings: string[],
  ): IAutoMovieHumanBrowAppearance {
    const thickness: number = input.thickness ?? 1;
    const density: number = input.density ?? 0.85;
    if (!(thickness >= 0.3 && thickness <= 2))
      findings.push(`browPair.${side}.thickness ${thickness} is outside 0.3 to 2.`);
    if (!(density >= 0 && density <= 1))
      findings.push(`browPair.${side}.density ${density} is outside 0 to 1.`);
    const color: IAutoMovieHumanBrowAppearance["color"] = input.color;
    const prior: IAutoMovieHumanBrowAppearance | undefined = shownBrows?.[side];
    return prior !== undefined && prior.thickness === thickness && prior.density === density && prior.color === color
      ? prior
      : { thickness, density, color };
  }

  return {
    apply(
      choice: IHumanAppearanceChoice | undefined,
      representation: "direct" | "cards",
      distance: number | null = null,
    ): void {
      check();
      const input: IAutoMovieHumanScalpHair | undefined = choice?.hair;
      const scalp: IAutoMovieHumanScalpHair | undefined = input === undefined ? undefined : {
        style: input.style, length: input.length, curl: input.curl, hairline: input.hairline, color: input.color,
      };
      const findings: string[] = scalp === undefined ? [] : listHumanScalpHairRefusals(scalp);
      if (distance !== null && !(distance >= 0))
        throw new RangeError(`Expected a camera distance, got ${distance}.`);
      const pair: IHumanAppearanceChoice["browPair"] = choice?.browPair;
      const next: IHumanAppearanceChoice["browPair"] = pair === undefined ? undefined : {
        left: snapshotBrow("left", pair.left, findings),
        right: snapshotBrow("right", pair.right, findings),
      };
      if (findings.length !== 0)
        throw new AggregateError(
          findings.map((finding: string): RangeError => new RangeError(finding)),
          "Unsupported appearance: " + findings.join(" "),
        );
      // Stage everything that can fail before the first visible change.
      // The painter validates the complete pair before writing colours.
      const changed: boolean = scalp === undefined ? shownHair !== undefined :
        shownHair === undefined || shownRepresentation !== representation ||
        scalp.style !== shownHair.style || scalp.length !== shownHair.length ||
        scalp.curl !== shownHair.curl || scalp.hairline !== shownHair.hairline || scalp.color !== shownHair.color;
      const draw: IHumanHairDraw | null | undefined = changed ? hair.stage(scalp, representation) : undefined;
      if (next?.left !== shownBrows?.left || next?.right !== shownBrows?.right)
        painter.apply(brows(next));
      if (draw !== undefined) hair.show(draw);
      hair.detail(distance);
      shownHair = scalp;
      shownRepresentation = representation;
      shownBrows = next;
    },
    profile: { hair: hair.profile, brow },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      try { hair.dispose(); } catch (error) { failures.push(error); }
      try { painter.dispose(); } catch (error) { failures.push(error); }
      delete data[MOUNTED];
      if (failures.length !== 0)
        throw new AggregateError(failures, "Appearance disposal failed.");
    },
  };
}

/** Instance user-data key that marks the single live appearance mount. */
const MOUNTED: string = "automovieAppearanceMount";
