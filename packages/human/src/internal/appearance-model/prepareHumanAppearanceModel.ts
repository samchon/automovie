import {
  AutoMovieCorePicture,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanBrowBinding } from "../brow-appearance/IHumanBrowBinding";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashDiagnostic } from "../eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import { HUMAN_HAIR_MIXTURES } from "../hair-material/HUMAN_HAIR_MIXTURES";
import { bakeHumanHairCard } from "../hair-material/bakeHumanHairCard";
import { humanHairMaterial } from "../hair-material/humanHairMaterial";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { listHumanScalpHairRefusals } from "../scalp-hair/listHumanScalpHairRefusals";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import type { IHumanAppearanceLoss } from "./IHumanAppearanceLoss";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import type { IHumanLashPart } from "./IHumanLashPart";
import { bindHumanLashes } from "./bindHumanLashes";
import { paintHumanAppearanceBody } from "./paintHumanAppearanceBody";

/**
 * Put one person's hair, brows and lashes into a model any consumer can draw
 * or export.
 *
 * Scalp hair becomes cutout cards riding the head bone, with their strand
 * colour and normal images inside the model. Brows become the body's vertex factors, so they
 * deform with it. Each side's lashes become a skinned part sharing the body's
 * joints and shape names. A shaved scalp, zero density and zero length leave no
 * part, material or image behind.
 *
 * The reader keeps its last result per part. An edit rebuilds only the parts it
 * changes, and the others return as the same objects.
 *
 * @param skin Immutable prepared skin, before or after its archive.
 * @param dressed Model of that skin to add to, such as one with its tone and
 *   marks, and the prepared vertex behind each vertex of its body. The prepared
 *   model by default.
 * @returns A reader of authored appearances. It throws a RangeError naming
 *   every hair and lash field that cannot be made, and an Error once the skin
 *   behind it has been replaced.
 */
export function prepareHumanAppearanceModel(
  skin: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "eyeMeshes" | "lidMargins" | "model" | "owners" | "restBones" | "revision"
  >,
  dressed: Pick<IHumanTexturedSkin, "model"> & Partial<Pick<IHumanTexturedSkin, "sources">> = skin,
): (appearance: IHumanAppearanceSource) => IHumanAppearanceModel {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const brows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(
    skin,
  );
  const lashes: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(
    skin,
  );
  let scalp: { readonly key: string; readonly part: IAutoMovieModelPart | null } | undefined;
  let body: IPaintedBody | undefined;
  const shafts: Map<IHumanLashSet["side"], IBoundLashes> = new Map();

  return (appearance: IHumanAppearanceSource): IHumanAppearanceModel => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale appearance skin generation");
    const refusals: string[] = appearance.hair === undefined
      ? []
      : listHumanScalpHairRefusals(appearance.hair);
    const outcome: IHumanLashOutcome = lashes(appearance.lashPair);
    if (!outcome.success) refusals.push(...outcome.diagnostics.map(refuseLash));
    if (refusals.length !== 0) throw new RangeError(refusals.join(" "));

    const bindings: readonly IHumanBrowBinding[] = brows(appearance.browPair);
    const hair: IAutoMovieModelPart | null = appearance.hair === undefined
      ? null
      : cut(appearance.hair);
    if (hair === null && bindings.length === 0 && outcome.value.length === 0)
      return { model: dressed.model, losses: [] };

    const losses: IHumanAppearanceLoss[] = [];
    let parts: IAutoMovieModelPart[] = [...dressed.model.parts];
    let materials: IAutoMovieMaterial[] = [...dressed.model.materials];
    const images: IAutoMovieImage[] = [...(dressed.model.images ?? [])];
    if (bindings.length !== 0) {
      const { part, material }: IPaintedBody = paint(bindings);
      parts =
        parts.map((entry: IAutoMovieModelPart): IAutoMovieModelPart => entry.id === part.id ? part : entry);
      materials = materials.map((
        entry: IAutoMovieMaterial,
      ): IAutoMovieMaterial =>
        entry.id === material.id ? material : entry);
      losses.push({
        part: part.id,
        feature: "material",
        loss: "approximated",
        profile: "rest",
        reason: "Brow coverage is interpolated between skin vertices and shows no single hair.",
      });
    }
    if (hair !== null) {
      const color: AutoMovieHumanHairColor = appearance.hair!.color;
      const seed: number = appearance.skin?.seed ?? 0;
      const material: IAutoMovieMaterial = humanHairMaterial(color, true, seed);
      parts.push(hair);
      materials.push(material);
      images.push(...strands(color, seed, material));
      losses.push(fibre(hair.id), {
        part: hair.id,
        feature: "physics",
        loss: "unsupported",
        profile: "motion",
        reason: "Scalp hair rides the head without swinging or clearing a moving neck and shoulders.",
      });
    }
    for (const set of outcome.value) {
      const { part, bound }: IBoundLashes = bind(set);
      parts.push(part);
      materials.push({
        ...humanHairMaterial(set.color, false),
        id: part.id,
      });
      losses.push(fibre(part.id));
      if (bound.mesh.targets !== undefined)
        losses.push({
          part: part.id, feature: "morph", loss: "approximated", profile: "motion",
          reason: "Each body shape moves a shaft along a straight line, so a partial shape shortens it slightly.",
        });
      if (bound.dropped > 0)
        losses.push({
          part: part.id, feature: "influences", loss: "approximated", profile: "motion",
          reason: `A root loses up to ${bound.dropped} of its joint weight to the influence limit.`,
        });
      if (bodyMesh.contact !== undefined)
        losses.push({
          part: part.id, feature: "contact", loss: "unsupported", profile: "motion",
          reason: "Lashes do not follow the body's contact correction.",
        });
    }
    return {
      model: {
        ...dressed.model,
        id: `${dressed.model.id}.${digest(appearance)}`,
        parts,
        materials,
        ...(images.length === 0 ? {} : { images }),
      },
      losses,
    };
  };

  function paint(bindings: readonly IHumanBrowBinding[]): IPaintedBody {
    if (body !== undefined && body.brows.length === bindings.length &&
        body.brows.every((brow: IHumanBrowBinding, index: number): boolean => brow === bindings[index]))
      return body;
    const part: IAutoMovieModelPart | undefined =
      dressed.model.parts.find(
        (entry: IAutoMovieModelPart): boolean => entry.id === "body",
      );
    const material: IAutoMovieMaterial | undefined =
      dressed.model.materials.find(
        (entry: IAutoMovieMaterial): boolean => entry.id === part?.material,
      );
    if (part?.geometry.type !== "mesh" || material === undefined)
      throw new Error("Brows need the drawn body and its material.");
    const painted: ReturnType<typeof paintHumanAppearanceBody> =
      paintHumanAppearanceBody(
        part.geometry.mesh,
        material,
        dressed.sources ?? null,
        bindings,
      );
    body = {
      brows: bindings,
      part: { ...part, geometry: { type: "mesh", mesh: painted.mesh } },
      material: painted.material,
    };
    return body;
  }

  function bind(set: IHumanLashSet): IBoundLashes {
    const last: IBoundLashes | undefined = shafts.get(set.side);
    // A dye keeps the rows and the sampler, so the geometry stays.
    if (last?.sample === set.sample) return last;
    const id: string = `lash.${set.side}`;
    const bound: IHumanLashPart = bindHumanLashes(bodyMesh, set);
    const next: IBoundLashes = {
      sample: set.sample,
      bound,
      part: {
        id,
        name: id,
        material: id,
        attachedBone: null,
        transform: null,
        geometry: { type: "mesh", mesh: bound.mesh },
      },
    };
    shafts.set(set.side, next);
    return next;
  }

  function cut(hair: IAutoMovieHumanScalpHair): IAutoMovieModelPart | null {
    const key: string = JSON.stringify([
      hair.style,
      hair.length,
      hair.curl,
      hair.hairline,
    ]);
    if (scalp?.key === key) return scalp.part;
    const prepared: IHumanScalpHair | null = prepareHumanHeadHair(skin, hair);
    let part: IAutoMovieModelPart | null = null;
    if (prepared !== null) {
      const head: IAutoMovieResolvedBone | undefined =
        skin.restBones.find(
          (frame: IAutoMovieResolvedBone): boolean => frame.bone === "head",
        );
      if (head === undefined)
        throw new Error("Scalp hair needs the head's rest frame.");
      // The cards are in figure metres. The bone returns this frame at rest.
      const { position, rotation }: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.inverse(
        {
          position: head.worldPosition,
          rotation: head.worldRotation,
        },
      );
      part = {
        id: "hair", name: "hair", material: "hair.card", attachedBone: "head",
        transform: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
        geometry: { type: "mesh", mesh: prepared.create() },
      };
    }
    scalp = { key, part };
    return part;
  }
}

/** The body under its last brows. */
interface IPaintedBody {
  readonly brows: readonly IHumanBrowBinding[];
  readonly part: IAutoMovieModelPart;
  readonly material: IAutoMovieMaterial;
}

/** One side's last lashes. */
interface IBoundLashes {
  /** Sampler of the rows the part was built from. */
  readonly sample: IHumanLashSet["sample"];
  readonly bound: IHumanLashPart;
  readonly part: IAutoMovieModelPart;
}

/** Encode the images a card material binds. Equal ids always hold equal bytes. */
function strands(
  color: AutoMovieHumanHairColor,
  seed: number,
  material: IAutoMovieMaterial,
): IAutoMovieImage[] {
  const baked: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard(color, seed);
  return ([[material.baseColorTexture, baked.color], [material.normalTexture, baked.normal]] as const).map(
    ([binding, image]): IAutoMovieImage => {
      if (binding === null || binding === undefined)
        throw new Error("Hair cards require a colour and a normal image.");
      return {
        id: typeof binding === "string" ? binding : binding.asset,
        mimeType: "image/png",
        data: AutoMovieCorePicture.encodeAutoMoviePng(image),
      };
    },
  );
}

function fibre(part: string): IHumanAppearanceLoss {
  return {
    part,
    feature: "material",
    loss: "approximated",
    profile: "rest",
    reason: "A rough surface reflection stands in for scattering through a hair fibre.",
  };
}

function refuseLash(fault: IHumanLashDiagnostic): string {
  return `${fault.path.replace("$input.", "")}${fault.row === null ? "" : ` (${fault.row})`}: ${fault.reason}.`;
}

/** Identify authored hair, whatever order its fields were written in. */
function digest(appearance: IHumanAppearanceSource): string {
  const { browPair, hair, lashPair, skin }: IHumanAppearanceSource = appearance;
  // The seed reaches the drawing only through a mixture's strands.
  const seed: number | undefined = hair !== undefined && HUMAN_HAIR_MIXTURES[hair.color] !== undefined
    ? skin?.seed ?? 0
    : undefined;
  return AutoMovieCorePicture.digestAutoMovieBytes(Uint8Array.from(
    AutoMovieCorePicture.utf8Bytes(JSON.stringify({ browPair, hair, lashPair, seed }, sortFields)),
  )).slice("sha256:".length);
}

function sortFields(_key: string, value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return value;
  return Object.fromEntries(Object.entries(value).sort(
    ([a]: [string, unknown], [b]: [string, unknown]): number => a < b ? -1 : 1,
  ));
}
