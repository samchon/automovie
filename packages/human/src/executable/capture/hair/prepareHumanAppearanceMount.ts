import { AutoMovieGeometryCanonicalJson } from "@automovie/geometry";
import type {
  IAutoMovieHumanBrowAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanAppearanceFinding } from "../../../internal/appearance-model/IHumanAppearanceFinding";
import type { IHumanBrowProfile } from "../../../internal/brow-appearance/IHumanBrowProfile";
import { prepareHumanBrowAppearance } from "../../../internal/brow-appearance/prepareHumanBrowAppearance";
import { settleHumanScalpHair, type IHumanHairlineSkin } from "../../../internal/scalp-hair";
import type { IHumanDrawnSkin } from "../IHumanDrawnSkin";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import { prepareHumanDrawnSkin } from "../prepareHumanDrawnSkin";
import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./IHumanAppearanceMount";
import type { IHumanBrowMount } from "./IHumanBrowMount";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairMount } from "./IHumanHairMount";
import type { IHumanScalpShade } from "./IHumanScalpShade";
import { prepareHumanBrowMount } from "./prepareHumanBrowMount";
import { prepareHumanHairMount } from "./prepareHumanHairMount";
import { prepareHumanScalpShade } from "./prepareHumanScalpShade";

/**
 * Mount scalp hair and brows on one rendered instance of one prepared skin.
 *
 * Register the hair with the head's own inverse bind and the body's bind
 * matrix, so a head-weighted scalp vertex and its hair agree in every pose,
 * including the pose at mounting. The skin under it darkens in its vertex
 * colours. Brows read the drawn skin at each `update`.
 * One mount may hold an instance at a time. A later change of the instance's
 * rest shape retires the mount, because its hair and brows grow on the
 * prepared rest skin; contact, which copies the pieces it writes, does not.
 *
 * @param skin Immutable prepared rest skin the instance was built from.
 * @param instance Live instance whose body part is skinned to a head bone.
 * @throws {Error} For a disposed or already mounted instance, a body without
 *   a skinned head, or a drawn body that does not match the prepared skin.
 */
export function prepareHumanAppearanceMount(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "lidMargins" | "restBones" | "revision" | "skeleton">,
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
  const drawn: IHumanDrawnSkin = prepareHumanDrawnSkin(
    skin,
    instance,
    readSource,
    "brow",
  );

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
  const brow: IHumanBrowProfile = { margins: 0, lines: 0, hairs: 0 };
  const readBrows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(
    skin,
    brow,
  );
  const pose: THREE.Matrix4 = new THREE.Matrix4();
  const brows: IHumanBrowMount = prepareHumanBrowMount(instance, drawn, (): THREE.Quaternion => {
    // The skin under a brow moves with the head, in the body's own frame.
    pose.copy(body.matrixWorld).invert().multiply(head.matrixWorld).multiply(inverse).multiply(bind);
    return new THREE.Quaternion().setFromRotationMatrix(pose);
  });
  const shade: IHumanScalpShade = prepareHumanScalpShade(body, skin, readSource);
  let shownHair: IAutoMovieHumanScalpHair | undefined;
  let shownBrows: IHumanAppearanceChoice["browPair"];
  let shownSeed: number | undefined;
  let hairFindings: readonly IHumanAppearanceFinding[] = [];
  let browFindings: readonly IHumanAppearanceFinding[] = [];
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
  ): IAutoMovieHumanBrowAppearance {
    const thickness: number = input.thickness ?? 1;
    const density: number = input.density ?? 0.85;
    const color: IAutoMovieHumanBrowAppearance["color"] = input.color;
    const prior: IAutoMovieHumanBrowAppearance | undefined = shownBrows?.[side];
    return prior !== undefined && prior.thickness === thickness && prior.density === density &&
      AutoMovieGeometryCanonicalJson.canonicalize(prior.color) === AutoMovieGeometryCanonicalJson.canonicalize(color)
      ? prior
      : { thickness, density, color };
  }

  return {
    apply(
      choice: IHumanAppearanceChoice | undefined,
      distance: number | null = null,
    ): void {
      check();
      const input: IAutoMovieHumanScalpHair | undefined = choice?.hair;
      // A copy, so that a later edit of the caller's record counts as a change.
      const scalp: IAutoMovieHumanScalpHair | undefined = input === undefined ? undefined : structuredClone(input);
      const settled: ReturnType<typeof settleHumanScalpHair> | undefined =
        scalp === undefined ? undefined : settleHumanScalpHair(scalp);
      if (distance !== null && !(distance >= 0))
        throw new RangeError(`Expected a camera distance, got ${distance}.`);
      const pair: IHumanAppearanceChoice["browPair"] = choice?.browPair;
      const next: IHumanAppearanceChoice["browPair"] = pair === undefined ? undefined : {
        left: snapshotBrow("left", pair.left),
        right: snapshotBrow("right", pair.right),
      };
      const seed: number | undefined = choice?.skin?.seed;
      // Stage everything that can fail before the first visible change.
      const changed: boolean = scalp === undefined ? shownHair !== undefined :
        shownHair === undefined || JSON.stringify(scalp) !== JSON.stringify(shownHair);
      const draw: IHumanHairDraw | null | undefined = changed ? hair.stage(settled?.hair) : undefined;
      if (next?.left !== shownBrows?.left || next?.right !== shownBrows?.right || seed !== shownSeed) {
        const findings: IHumanAppearanceFinding[] = [];
        brows.apply(readBrows(next, findings, seed));
        browFindings = findings;
      }
      if (draw !== undefined) {
        hairFindings = [...(settled?.findings ?? []), ...(draw?.crop.findings ?? [])];
        hair.show(draw);
        shade.show(draw?.crop ?? null);
      }
      hair.detail(distance);
      shownHair = scalp;
      shownBrows = next;
      shownSeed = seed;
    },
    update(): void {
      check();
      brows.update();
    },
    profile: { hair: hair.profile, brow },
    get findings(): readonly IHumanAppearanceFinding[] {
      return [...hairFindings, ...browFindings];
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      shade.show(null);
      try { hair.dispose(); } catch (error) { failures.push(error); }
      try { brows.dispose(); } catch (error) { failures.push(error); }
      delete data[MOUNTED];
      if (failures.length !== 0)
        throw new AggregateError(failures, "Appearance disposal failed.");
    },
  };
}

/** Instance user-data key that marks the single live appearance mount. */
const MOUNTED: string = "automovieAppearanceMount";
