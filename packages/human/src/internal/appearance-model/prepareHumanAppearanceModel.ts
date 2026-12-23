import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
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

import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import { shadeHumanBrowHairs } from "../brow-appearance/shadeHumanBrowHairs";
import type { IHumanLashCards } from "../eyelashes/IHumanLashCards";
import type { IHumanLashDiagnostic } from "../eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { coverHumanLashes } from "../eyelashes/coverHumanLashes";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import { prepareHumanLashCardMesh } from "../eyelashes/prepareHumanLashCardMesh";
import { HUMAN_HAIR_MIXTURES } from "../hair-material/HUMAN_HAIR_MIXTURES";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { blendHumanHair } from "../hair-material/blendHumanHair";
import { fadeHumanHairMaterial } from "../hair-material/fadeHumanHairMaterial";
import { humanBrowMaterial } from "../hair-material/humanBrowMaterial";
import { humanHairCardMaterial } from "../hair-material/humanHairCardMaterial";
import { humanHairMaterial } from "../hair-material/humanHairMaterial";
import type { IHumanHairAtlas } from "../scalp-hair/IHumanHairAtlas";
import type { IHumanHairCover } from "../scalp-hair/IHumanHairCover";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { listHumanScalpHairRefusals } from "../scalp-hair/listHumanScalpHairRefusals";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { shadeHumanScalp } from "../scalp-hair/shadeHumanScalp";
import { thickenHumanHairRibbons } from "../scalp-hair/thickenHumanHairRibbons";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import type { IHumanAppearanceLoss } from "./IHumanAppearanceLoss";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanBrows } from "./bindHumanBrows";
import { bindHumanLashes } from "./bindHumanLashes";
import { carryHumanHairPicture } from "./carryHumanHairPicture";

/**
 * Put one person's hair, brows and lashes into a model any consumer can draw
 * or export.
 *
 * Scalp hair rides the head bone. Its locks become cards, whose pictures the
 * model carries, and hairs that lie by themselves become ribbons. Each side's
 * brow becomes cards on its skin and each side's lashes bent cards on its lids,
 * with a picture each. Both are skinned parts sharing the body's joints and
 * shape names. The body keeps its shape and takes the
 * light under the hair into a copy of its vertex colours. A shaved scalp, zero
 * density and zero length leave no part or material behind.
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
    readonly key: string;
    readonly worn: IWornHair | null;

    /** The dressed body in the light that the cut leaves it. */
    readonly body: IAutoMovieModelPart | null;
  } | undefined;
  const bindings: Map<string, IBoundHair> = new Map();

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
    const seed: number = appearance.skin?.seed ?? 0;
    const hair: IWornHair | null = appearance.hair === undefined
      ? null
      : cut(appearance.hair, seed);
    if (hair === null && sets.length === 0 && outcome.value.length === 0)
      return { model: dressed.model, losses: [] };

    const losses: IHumanAppearanceLoss[] = [];
    const parts: IAutoMovieModelPart[] = [...dressed.model.parts];
    const materials: IAutoMovieMaterial[] = [...dressed.model.materials];
    const images: IAutoMovieImage[] = [...(dressed.model.images ?? [])];
    if (hair !== null) {
      parts[parts.findIndex(({ id }: IAutoMovieModelPart): boolean => id === "body")] = scalp!.body!;
      const color: AutoMovieHumanHairColor = appearance.hair!.color;
      parts.push(...hair.parts);
      images.push(...hair.images);
      materials.push(humanHairMaterial(color, true));
      if (hair.pictures !== null) materials.push(humanHairCardMaterial(color, hair.pictures));
      for (const { id } of hair.parts)
        losses.push(fibre(id), {
          part: id,
          feature: "physics",
          loss: "unsupported",
          profile: "motion",
          reason: "Scalp hair rides the head without swinging or clearing a moving neck and shoulders.",
        });
    }
    for (const set of sets) {
      const { side, color }: IHumanBrowSet = set;
      attach(
        humanBrowMaterial(side, color),
        set.sample,
        // Single dyes share their shades. A mixture dyes each hair by itself.
        HUMAN_HAIR_MIXTURES[color] === undefined ? "" : `${color} ${seed}`,
        false,
        (): IHumanAttachmentPart => bindHumanBrows(bodyMesh, set, skin),
        (): IHumanHairPicture => set.cards.draw(
          shadeHumanBrowHairs({ count: set.shades.length, shades: set.shades }, color, seed),
        ),
      );
    }
    for (const set of outcome.value) {
      const { side, color }: IHumanLashSet = set;
      let cards: IHumanLashCards | undefined;
      const cover = (): IHumanLashCards => {
        cards ??= coverHumanLashes(set, readPreparedMeshBuffers(bodyMesh)?.positions ?? bodyMesh.positions);
        return cards;
      };
      attach(
        // The white lashes of a mixture show the material, and the others darken it.
        { ...humanHairMaterial(HUMAN_HAIR_MIXTURES[color]?.white ?? color, false), id: `lash.${side}` },
        set.sample,
        HUMAN_HAIR_MIXTURES[color] === undefined ? "" : `${color} ${seed}`,
        true,
        (): IHumanAttachmentPart => bindHumanLashes(bodyMesh, cover().rails, skin, prepareHumanLashCardMesh(cover())),
        (): IHumanHairPicture => cover().draw(blendHumanHair(color, seed)),
      );
    }
    return {
      model: {
        ...dressed.model,
        id: `${dressed.model.id}.${digest(appearance)}`,
        parts,
        materials,
        images,
      },
      losses,
    };

    /**
     * Add one side's brow or lashes, which share a name with their material.
     * Lashes turn with the lid, while a brow only shifts with the skin.
     */
    function attach(
      material: IAutoMovieMaterial,
      sample: unknown,
      dye: string,
      turns: boolean,
      make: () => IHumanAttachmentPart,
      paint: () => IHumanHairPicture,
    ): void {
      const id: string = material.id;
      let entry: IBoundHair | undefined = bindings.get(id);
      // A dye keeps the sampler, so the binding stays.
      if (entry?.sample !== sample || entry?.dye !== dye) {
        const made: IHumanAttachmentPart = entry !== undefined && entry.sample === sample ? entry.bound : make();
        const { width, height, shade }: IHumanHairPicture = paint();
        entry = {
          sample,
          dye,
          bound: made,
          // The coverage and the shades digest every hair and its dye.
          image: carryHumanHairPicture(
            id, [revision, dye, AutoMovieGeometryPicture.digestAutoMovieBytes(shade)], width, height, shade,
          ),
          part: {
            id,
            name: id,
            material: id,
            attachedBone: null,
            transform: null,
            geometry: { type: "mesh", mesh: made.mesh },
          },
        };
        bindings.set(id, entry);
      }
      const { part, bound, image }: IBoundHair = entry!;
      parts.push(part);
      images.push(image);
      materials.push(fadeHumanHairMaterial(material, image.id));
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

  function cut(hair: IAutoMovieHumanScalpHair, seed: number): IWornHair | null {
    // Single dyes share their strands. A mixture dyes each strand by itself.
    const blend: IHumanHairBlend | null = blendHumanHair(hair.color, seed);
    const key: string = JSON.stringify([{ ...hair, color: blend === null ? null : hair.color }, blend === null ? null : seed]);
    if (scalp?.key === key) return scalp.worn;
    const prepared: IHumanScalpHair | null = prepareHumanHeadHair(skin, hair);
    let worn: IWornHair | null = null;
    let body: IAutoMovieModelPart | null = null;
    if (prepared !== null) {
      const head: IAutoMovieResolvedBone | undefined =
        skin.restBones.find(
          (frame: IAutoMovieResolvedBone): boolean => frame.bone === "head",
        );
      if (head === undefined)
        throw new Error("Scalp hair needs the head's rest frame.");
      // The strands are in figure metres. The bone returns this frame at rest.
      const { position, rotation }: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        {
          position: head.worldPosition,
          rotation: head.worldRotation,
        },
      );
      function ride(id: string, material: string, mesh: IAutoMovieMesh): IAutoMovieModelPart {
        return {
          id, name: id, material, attachedBone: "head",
          transform: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
          geometry: { type: "mesh", mesh },
        };
      }
      const { cards, ribbons }: IHumanHairCover = prepared.create(blend);
      const strands: IAutoMovieModelPart = ride("hair", "hair.strands", thickenHumanHairRibbons(ribbons));
      if (cards === null) worn = { parts: [strands], images: [], pictures: null };
      else {
        const { atlas }: { readonly atlas: IHumanHairAtlas } = cards;
        const [shadow, flow]: IAutoMovieImage[] = (["shade", "flow"] as const).map((kind): IAutoMovieImage =>
          carryHumanHairPicture(
            kind, [revision, key],
            atlas.size, atlas.size, atlas[kind],
          ));
        worn = {
          parts: [strands, ride("hair.cards", "hair.cards", cards.mesh)],
          images: [shadow!, flow!],
          pictures: { shade: shadow!.id, flow: flow!.id, cutoff: atlas.cutoff },
        };
      }
      body = shade(prepared);
    }
    scalp = {
      key,
      worn,
      body,
    };
    return worn;
  }

  /** The body with its vertex colours in the light under a cut. */
  function shade({ shade: { reach } }: IHumanScalpHair): IAutoMovieModelPart {
    const part: IAutoMovieModelPart = dressed.model.parts.find(
      ({ id }: IAutoMovieModelPart): boolean => id === "body",
    )!;
    if (part.geometry.type !== "mesh") throw new Error("Scalp hair needs a meshed body.");
    const { mesh }: typeof part.geometry = part.geometry;
    return {
      ...part,
      geometry: {
        type: "mesh",
        mesh: Object.assign(copyPreparedMesh(mesh), { colors: shadeHumanScalp(viewPreparedMesh(mesh), reach) }),
      },
    };
  }
}

/** Scalp hair as the model carries it. */
interface IWornHair {
  /** Single hairs, then the cards of the locks. */
  readonly parts: readonly IAutoMovieModelPart[];

  /** Pictures of the cards. */
  readonly images: readonly IAutoMovieImage[];

  /** What the surface of the cards reads, null without cards. */
  readonly pictures: Parameters<typeof humanHairCardMaterial>[1] | null;
}

/** One side's last brow or lashes. */
interface IBoundHair {
  /** Sampler of the geometry the part was built from. */
  readonly sample: unknown;

  /** Colour and seed of a mixture, empty for a single dye. */
  readonly dye: string;
  readonly bound: IHumanAttachmentPart;

  /** Picture of its cards. */
  readonly image: IAutoMovieImage;
  readonly part: IAutoMovieModelPart;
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
    [hair?.color, browPair?.left.color, browPair?.right.color, lashPair?.left.color, lashPair?.right.color].some(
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
  push("h.s", typeof hair?.style === "object" ? JSON.stringify(hair.style, sortFields) : hair?.style);
  push("l.l.c", lashPair?.left.color);
  push("l.l.n", lashPair?.left.length);
  push("l.r.c", lashPair?.right.color);
  push("l.r.n", lashPair?.right.length);
  push("s", seed);
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    Uint8Array.from(AutoMovieGeometryPicture.utf8Bytes(tokens.join("|"))),
  ).slice("sha256:".length);
}

/** Write the fields of every object in one order. */
function sortFields(_key: string, value: unknown): unknown {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]): number => a < b ? -1 : 1))
    : value;
}
