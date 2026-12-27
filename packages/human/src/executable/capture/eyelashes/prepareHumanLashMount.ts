import type { IAutoMovieHumanAppearance, IAutoMovieResolvedBone } from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import { AutoMovieRenderSceneShadow } from "@automovie/render";
import * as THREE from "three";

import type { IHumanLashCards } from "../../../internal/eyelashes/IHumanLashCards";
import type { IHumanLashMesh } from "../../../internal/eyelashes/IHumanLashMesh";
import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanLashProfile } from "../../../internal/eyelashes/IHumanLashProfile";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import { coverHumanLashes } from "../../../internal/eyelashes/coverHumanLashes";
import { prepareHumanEyelashes } from "../../../internal/eyelashes/prepareHumanEyelashes";
import { prepareHumanLashCardMesh } from "../../../internal/eyelashes/prepareHumanLashCardMesh";
import { prepareHumanLashMesh } from "../../../internal/eyelashes/prepareHumanLashMesh";
import { blendHumanHair } from "../../../internal/hair-material/blendHumanHair";
import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import { lightenHumanHair } from "../../../internal/hair-material/lightenHumanHair";
import type { IHumanDrawnSkin } from "../IHumanDrawnSkin";
import type { IHumanHairMaterials } from "../hair-material/IHumanHairMaterials";
import { buildHumanHairPictureMaterial } from "../hair-material/buildHumanHairPictureMaterial";
import { prepareHumanHairMaterials } from "../hair-material/prepareHumanHairMaterials";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import { prepareHumanDrawnSkin } from "../prepareHumanDrawnSkin";
import type { IHumanLashMount } from "./IHumanLashMount";

/**
 * Draw authored lashes on one live instance and pose them on its drawn skin.
 *
 * Each side is one mesh in the model root, which draws the body's own frame.
 * `update` reads the drawn positions of the roots' vertices, carries them back to
 * the head's rest, samples there, and rewrites the side's buffers in place. Single lashes borrow one direct hair
 * surface per dye, and cards have one of their own with their picture;
 * geometry never depends on it. The rows sample the prepared
 * rest skin, so any change of the instance's rest shape or of the skin's
 * generation retires the mount.
 *
 * @param skin The prepared skin the instance draws.
 * @param instance The live instance, at its prepared rest shape.
 * @returns The mount.
 * @throws {Error} For a disposed or reshaped instance, a body that is not
 *   skinned, or drawn pieces that do not match the prepared skin.
 */
export function prepareHumanLashMount(
  skin: IHumanLashSkin,
  instance: IAutoMovieRenderModelInstance,
  readSource = prepareHumanDrawSource(),
): IInspectionMount {
  const body: IHumanDrawnSkin = prepareHumanDrawnSkin(
    skin,
    instance,
    readSource,
    "lash",
  );
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const reader: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(
    skin,
    profile,
  );
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  const drawn: Map<"left" | "right", IDrawnSide> = new Map();
  const still: IAutoMovieResolvedBone | undefined = skin.restBones.find(
    ({ bone }: IAutoMovieResolvedBone): boolean => bone === "head",
  );
  const head: THREE.Object3D | undefined = instance.model.bones.get("head");
  const back: THREE.Matrix4 = new THREE.Matrix4();
  if (still !== undefined) {
    const { worldPosition: at, worldRotation: turn }: IAutoMovieResolvedBone = still;
    back.compose(
      new THREE.Vector3(at.x, at.y, at.z), new THREE.Quaternion(turn.x, turn.y, turn.z, turn.w), new THREE.Vector3(1, 1, 1),
    ).invert();
  }
  const settled: Float64Array = new Float64Array(body.positions.length);
  const point: THREE.Vector3 = new THREE.Vector3();
  let disposed: boolean = false;

  function check(): void {
    if (disposed) throw new Error("The lash mount has been disposed.");
    body.check();
  }

  /** Motion of the head from its rest, in the frame the body is drawn in. */
  function moved(): THREE.Matrix4 {
    const motion: THREE.Matrix4 = new THREE.Matrix4();
    if (still === undefined || head === undefined) return motion;
    instance.model.object.updateWorldMatrix(true, true);
    return motion.copy(instance.model.object.matrixWorld).invert().multiply(head.matrixWorld).multiply(back);
  }

  function release(side: "left" | "right"): void {
    const entry: IDrawnSide | undefined = drawn.get(side);
    if (entry === undefined) return;
    entry.object.removeFromParent();
    entry.object.geometry.dispose();
    // The surface of cards holds their own picture. The others are borrowed.
    if (entry.cards !== null) entry.object.material.dispose();
    drawn.delete(side);
  }

  return {
    profile,
    positions: body.positions,
    readVertices(vertices: Uint32Array): void {
      check();
      body.read(vertices);
    },
    apply(
      pair: IAutoMovieHumanAppearance["lashPair"] | undefined,
      representation: "card" | "ribbon" | "tube",
      seed?: number,
    ): IHumanLashOutcome {
      check();
      const outcome: IHumanLashOutcome = reader(pair, seed);
      for (const side of ["left", "right"] as const) {
        const set: IHumanLashSet | undefined = outcome.value.find(
          (entry: IHumanLashSet): boolean => entry.side === side,
        );
        if (set === undefined) {
          release(side);
          continue;
        }
        const prior: IDrawnSide | undefined = drawn.get(side);
        const kept: boolean =
          prior !== undefined && prior.source.rows === set.rows && prior.mesh.representation === representation;
        if (kept && prior!.source === set) continue;
        const cards: IHumanLashCards | null = representation !== "card" ? null : kept
          ? prior!.cards
          : coverHumanLashes(set, skin.bodyMesh.positions);
        const material: THREE.MeshPhysicalMaterial = cards === null
          ? materials.shaft(set.color)
          : buildHumanHairPictureMaterial(
              // The lightest lash shows the material, and the others darken it.
              { ...humanHairMaterial(set.color, false), baseColor: lightenHumanHair(set.color) },
              cards.draw(blendHumanHair(set.color)),
            );
        if (kept) {
          if (cards !== null) prior!.object.material.dispose();
          prior!.source = set;
          prior!.set = cards === null ? set : { ...cards.rails, color: set.color };
          prior!.object.material = material;
          continue;
        }
        release(side);
        const shown: IHumanLashSet = cards?.rails ?? set;
        const mesh: IHumanLashMesh = cards === null
          ? prepareHumanLashMesh(set, representation === "ribbon" ? "ribbon" : "tube")
          : prepareHumanLashCardMesh(cards);
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position", new THREE.BufferAttribute(mesh.positions, 3).setUsage(THREE.DynamicDrawUsage),
        );
        geometry.setAttribute(
          "normal", new THREE.BufferAttribute(mesh.normals, 3).setUsage(THREE.DynamicDrawUsage),
        );
        geometry.setAttribute("uv", new THREE.BufferAttribute(mesh.uvs, 2));
        geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
        const object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> =
          new THREE.Mesh(geometry, material);
        object.name = `lashes.${side}.${representation}`;
        // A card casts the shadow of its hairs, not of its sheet.
        AutoMovieRenderSceneShadow.applyParticipation(object);
        // Unposed buffers are empty until `update`, so draw nothing until then.
        object.visible = false;
        instance.model.object.add(object);
        drawn.set(side, {
          source: set,
          cards,
          set: shown,
          mesh,
          object,
          shafts: {
            points: new Float64Array(3 * (shown.segments + 1) * shown.count),
          },
        });
      }
      return outcome;
    },
    update(): void {
      check();
      const motion: THREE.Matrix4 = moved();
      const undo: THREE.Matrix4 = motion.clone().invert();
      for (const entry of drawn.values()) {
        body.read(entry.set.vertices);
        for (const vertex of entry.set.vertices)
          point.fromArray(body.positions, 3 * vertex).applyMatrix4(undo).toArray(settled, 3 * vertex);
        entry.set.sample(settled, entry.shafts);
        const { points }: IHumanLashShafts = entry.shafts;
        for (let i: number = 0; i < points.length; i += 3)
          point.fromArray(points, i).applyMatrix4(motion).toArray(points, i);
        entry.mesh.write(entry.shafts);
        const geometry: THREE.BufferGeometry = entry.object.geometry;
        geometry.getAttribute("position").needsUpdate = true;
        geometry.getAttribute("normal").needsUpdate = true;
        geometry.computeBoundingSphere();
        entry.object.visible = true;
      }
    },
    read(side: "left" | "right"): IHumanLashMount.IDrawn | undefined {
      const entry: IDrawnSide | undefined = drawn.get(side);
      return entry === undefined ? undefined : { set: entry.set, shafts: entry.shafts };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      release("left");
      release("right");
      materials.dispose();
    },
  };
}

/** One side's draw state. */
interface IDrawnSide {
  /** The lashes last applied. */
  source: IHumanLashSet;

  /** Cards that stand for the lashes, null for lashes drawn one by one. */
  readonly cards: IHumanLashCards | null;

  /** The shafts that `mesh` draws, those of the lashes or the rails of the cards. */
  set: IHumanLashSet;

  /** The buffers the object draws. */
  mesh: IHumanLashMesh;

  /** The drawn object. */
  object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;

  /** The last posed shafts. */
  shafts: IHumanLashShafts;
}


/** The lash inspector also reads lid triangles away from the roots. */
interface IInspectionMount extends IHumanLashMount {
  /** Refresh the named vertices in the same body buffer. */
  readVertices(vertices: Uint32Array): void;
}
