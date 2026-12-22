import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieEncodePng,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashDiagnostic } from "../eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import { HUMAN_HAIR_MIXTURES } from "../hair-material/HUMAN_HAIR_MIXTURES";
import { bakeHumanBrowHair } from "../hair-material/bakeHumanBrowHair";
import { bakeHumanHairCard } from "../hair-material/bakeHumanHairCard";
import { humanBrowMaterial } from "../hair-material/humanBrowMaterial";
import { humanHairMaterial } from "../hair-material/humanHairMaterial";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { listHumanScalpHairRefusals } from "../scalp-hair/listHumanScalpHairRefusals";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import type { IHumanAppearanceLoss } from "./IHumanAppearanceLoss";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanBrows } from "./bindHumanBrows";
import { bindHumanLashes } from "./bindHumanLashes";

/**
 * Put one person's hair, brows and lashes into a model any consumer can draw
 * or export.
 *
 * Scalp hair becomes cutout cards riding the head bone. Each side's brow
 * becomes cutout strips and each side's lashes tubes, both skinned parts
 * sharing the body's joints and shape names. The images the cards show travel
 * inside the model. The body itself is left alone. A shaved scalp, zero density
 * and zero length leave no part, material or image behind.
 *
 * The reader keeps its last result per part. An edit rebuilds only the parts it
 * changes, and the others return as the same objects.
 *
 * @param skin Immutable prepared skin, before or after its archive.
 * @param dressed Model of that skin to add to, such as one with its tone and
 *   marks. The prepared model by default.
 * @returns A reader of authored appearances. It throws a RangeError naming
 *   every hair and lash field that cannot be made, and an Error once the skin
 *   behind it has been replaced.
 */
export function prepareHumanAppearanceModel(
  skin: IAutoMovieHumanPreparedSkin,
  dressed: Pick<IHumanTexturedSkin, "model"> = skin,
): (appearance: IHumanAppearanceSource) => IHumanAppearanceModel {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const brows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(
    skin,
  );
  const lashes: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(
    skin,
  );
  let scalp: {
    readonly style: IAutoMovieHumanScalpHair["style"];
    readonly length: number;
    readonly curl: IAutoMovieHumanScalpHair["curl"];
    readonly hairline: IAutoMovieHumanScalpHair["hairline"];
    readonly part: IAutoMovieModelPart | null;
  } | undefined;
  const bindings: Map<string, IBoundHair> = new Map();
  const paintings: Map<string, IAutoMovieImage> = new Map();
  let hairCards: {
    readonly colorId: string;
    readonly normalId: string;
    readonly images: readonly [IAutoMovieImage, IAutoMovieImage];
  } | undefined;

  return (appearance: IHumanAppearanceSource): IHumanAppearanceModel => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale appearance skin generation");
    const refusals: string[] = appearance.hair === undefined
      ? []
      : listHumanScalpHairRefusals(appearance.hair);
    const outcome: IHumanLashOutcome = lashes(appearance.lashPair);
    if (!outcome.success) refusals.push(...outcome.diagnostics.map(refuseLash));
    if (refusals.length !== 0) throw new RangeError(refusals.join(" "));

    const sets: readonly IHumanBrowSet[] = brows(appearance.browPair);
    const hair: IAutoMovieModelPart | null = appearance.hair === undefined
      ? null
      : cut(appearance.hair);
    if (hair === null && sets.length === 0 && outcome.value.length === 0)
      return { model: dressed.model, losses: [] };

    const losses: IHumanAppearanceLoss[] = [];
    const parts: IAutoMovieModelPart[] = [...dressed.model.parts];
    const materials: IAutoMovieMaterial[] = [...dressed.model.materials];
    const images: IAutoMovieImage[] = [...(dressed.model.images ?? [])];
    const seed: number = appearance.skin?.seed ?? 0;
    if (hair !== null) {
      const color: AutoMovieHumanHairColor = appearance.hair!.color;
      const material: IAutoMovieMaterial = humanHairMaterial(color, true, seed);
      parts.push(hair);
      materials.push(material);
      const colorId: string = assetOf(material.baseColorTexture);
      const normalId: string = assetOf(material.normalTexture);
      if (
        hairCards === undefined ||
        hairCards.colorId !== colorId ||
        hairCards.normalId !== normalId
      ) {
        const baked: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard(color, seed);
        hairCards = {
          colorId,
          normalId,
          images: [encode(colorId, baked.color), encode(normalId, baked.normal)],
        };
      }
      images.push(hairCards.images[0], hairCards.images[1]);
      losses.push(fibre(hair.id), {
        part: hair.id,
        feature: "physics",
        loss: "unsupported",
        profile: "motion",
        reason: "Scalp hair rides the head without swinging or clearing a moving neck and shoulders.",
      });
    }
    for (const set of sets) {
      const { side, color, density }: IHumanBrowSet = set;
      const material: IAutoMovieMaterial = humanBrowMaterial(side, color, density, seed);
      attach(material, set.sample, false, (): IHumanAttachmentPart => bindHumanBrows(bodyMesh, set, skin));
      const image: IAutoMovieImage | undefined = paintings.get(side);
      const id: string = assetOf(material.baseColorTexture);
      const painting: IAutoMovieImage = image?.id === id
        ? image
        : encode(id, bakeHumanBrowHair(side, color, density, seed));
      paintings.set(side, painting);
      images.push(painting);
    }
    for (const set of outcome.value)
      attach(
        { ...humanHairMaterial(set.color, false), id: `lash.${set.side}` },
        set.sample,
        true,
        (): IHumanAttachmentPart => bindHumanLashes(bodyMesh, set, skin),
      );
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

    /**
     * Add one side's brow or lashes, which share a name with their material.
     * Lashes turn with the lid, while brow strips only shift with the skin.
     */
    function attach(
      material: IAutoMovieMaterial,
      sample: unknown,
      turns: boolean,
      make: () => IHumanAttachmentPart,
    ): void {
      const id: string = material.id;
      let entry: IBoundHair | undefined = bindings.get(id);
      // A dye keeps the sampler, so the geometry stays.
      if (entry?.sample !== sample) {
        const bound: IHumanAttachmentPart = make();
        entry = {
          sample,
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
        bindings.set(id, entry);
      }
      const { part, bound }: IBoundHair = entry!;
      parts.push(part);
      materials.push(material);
      losses.push(fibre(id));
      if (turns && bound.mesh.targets !== undefined)
        losses.push({
          part: id, feature: "morph", loss: "approximated", profile: "motion",
          reason: "The lashes meet the lid at its key poses and move in straight lines between them, so a lash shortens slightly on the way.",
        });
      if (bound.dropped > 0)
        losses.push({
          part: id, feature: "influences", loss: "approximated", profile: "motion",
          reason: `A root loses up to ${bound.dropped} of its joint weight to the influence limit.`,
        });
      if (bodyMesh.contact !== undefined)
        losses.push({
          part: id, feature: "contact", loss: "unsupported", profile: "motion",
          reason: "The hair does not follow the body's contact correction.",
        });
    }
  };

  function cut(hair: IAutoMovieHumanScalpHair): IAutoMovieModelPart | null {
    if (
      scalp !== undefined &&
      scalp.style === hair.style &&
      scalp.length === hair.length &&
      scalp.curl === hair.curl &&
      scalp.hairline === hair.hairline
    )
      return scalp.part;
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
      const { position, rotation }: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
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
    scalp = {
      style: hair.style,
      length: hair.length,
      curl: hair.curl,
      hairline: hair.hairline,
      part,
    };
    return part;
  }
}

/** One side's last brow or lashes. */
interface IBoundHair {
  /** Sampler of the geometry the part was built from. */
  readonly sample: unknown;
  readonly bound: IHumanAttachmentPart;
  readonly part: IAutoMovieModelPart;
}

function encode(id: string, image: IAutoMovieEncodePng.IProps): IAutoMovieImage {
  return {
    id,
    mimeType: "image/png",
    data: AutoMovieGeometryPicture.encodeAutoMoviePng(image),
  };
}

function assetOf(
  binding: IAutoMovieMaterial["baseColorTexture"] | IAutoMovieMaterial["normalTexture"],
): string {
  if (binding === null || binding === undefined)
    throw new Error("Hair cards require their images.");
  return typeof binding === "string" ? binding : binding.asset;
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
  const seed: number | undefined =
    [hair?.color, browPair?.left.color, browPair?.right.color].some(
      (color: AutoMovieHumanHairColor | undefined): boolean =>
        color !== undefined && HUMAN_HAIR_MIXTURES[color] !== undefined,
    )
      ? skin?.seed ?? 0
      : undefined;
  const tokens: string[] = [];
  function push(tag: string, value: string | number | undefined): void {
    const encoded: string = value === undefined ? "" : String(value);
    tokens.push(`${tag}:${encoded.length}:${encoded}`);
  }
  push("b.l.c", browPair?.left.color);
  push("b.l.d", browPair?.left.density);
  push("b.l.t", browPair?.left.thickness);
  push("b.r.c", browPair?.right.color);
  push("b.r.d", browPair?.right.density);
  push("b.r.t", browPair?.right.thickness);
  push("h.c", hair?.color);
  push("h.u", hair?.curl);
  push("h.l", hair?.hairline);
  push("h.n", hair?.length);
  push("h.s", hair?.style);
  push("l.l.c", lashPair?.left.color);
  push("l.l.n", lashPair?.left.length);
  push("l.r.c", lashPair?.right.color);
  push("l.r.n", lashPair?.right.length);
  push("s", seed);
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    Uint8Array.from(AutoMovieGeometryPicture.utf8Bytes(tokens.join("|"))),
  ).slice("sha256:".length);
}
