import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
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
import { humanHairTint } from "../hair-material/humanHairTint";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanHairCover } from "../scalp-hair/IHumanHairCover";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { coverHumanScalp } from "../scalp-hair/coverHumanScalp";
import { drawHumanHairStroke } from "../scalp-hair/drawHumanHairStroke";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { settleHumanScalpHair } from "../scalp-hair/settleHumanScalpHair";
import { rideHumanBone } from "../scalp-hair/rideHumanBone";
import { shadeHumanScalp } from "../scalp-hair/shadeHumanScalp";
import { thickenHumanHairRibbons } from "../scalp-hair/thickenHumanHairRibbons";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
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
 * Scalp hair rides the head bone. Its locks become an opaque core under blended strips
 * and strokes, whose pictures the model carries, and hairs that lie by themselves become
 * ribbons. Each side's
 * brow becomes cards on its skin and each side's lashes bent cards on its lids,
 * with a picture each. Both are skinned parts sharing the body's joints and
 * shape names. The body keeps its shape and takes the light under the hair, and the
 * hair's colour where its roots cover the scalp, into a copy of its vertex colours. A shaved scalp, zero
 * density and zero length leave no part or material behind.
 *
 * The reader keeps its last result per part. An edit rebuilds only the parts it
 * changes, and the others return as the same objects.
 *
 * @param skin Immutable prepared skin, before or after its archive.
 * @param dressed Model of that skin to add to, such as one with its tone and
 *   marks. The prepared model by default.
 * @returns A reader of authored appearances. A field that cannot be made as it is
 *   asked is made as near to it as can be, and named. The reader throws an Error
 *   once the skin behind it has been replaced.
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
    readonly findings: readonly IHumanAppearanceFinding[];

    readonly prepared: IHumanScalpHair | null;

    /** The dressed body in the colour and the light that the cut leaves it. */
    readonly body: { readonly color: AutoMovieHumanHairColor; readonly part: IAutoMovieModelPart } | null;
  } | undefined;
  const bindings: Map<string, IBoundHair> = new Map();

  return (appearance: IHumanAppearanceSource): IHumanAppearanceModel => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale appearance skin generation");
    const findings: IHumanAppearanceFinding[] = [];
    const seed: number = appearance.skin?.seed ?? 0;
    let hair: IWornHair | null = null;
    if (appearance.hair !== undefined) {
      const settled: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(appearance.hair);
      hair = cut(settled.hair, seed);
      findings.push(...settled.findings, ...scalp!.findings);
    }
    const sets: readonly IHumanBrowSet[] = brows(appearance.browPair, findings);
    const outcome: IHumanLashOutcome = lashes(appearance.lashPair);
    if (!outcome.success) findings.push(...outcome.diagnostics.map(nameLash));
    if (hair === null && sets.length === 0 && outcome.value.length === 0)
      return { model: dressed.model, losses: [], findings };

    const losses: IHumanAppearanceLoss[] = [];
    const parts: IAutoMovieModelPart[] = [...dressed.model.parts];
    const materials: IAutoMovieMaterial[] = [...dressed.model.materials];
    const images: IAutoMovieImage[] = [...(dressed.model.images ?? [])];
    if (hair !== null) {
      parts[parts.findIndex(({ id }: IAutoMovieModelPart): boolean => id === "body")] = scalp!.body!.part;
      const color: AutoMovieHumanHairColor = appearance.hair!.color;
      parts.push(...hair.parts);
      images.push(...hair.images);
      materials.push(...hair.dress(color));
      for (const { id } of hair.parts)
        if (id === "hair.cards" || id === "hair.strokes") losses.push({
          part: id,
          feature: "material",
          loss: "approximated",
          profile: "rest",
          reason: "The strips and strokes are blended in one fixed order, from the inside of the hair out.",
        });
      if (hair.follicles > hair.guides) losses.push({
        part: hair.parts[0]!.id,
        feature: "geometry",
        loss: "approximated",
        profile: "rest",
        reason: `${hair.guides} hairs stand for the ${hair.follicles} of the head, each as wide as those it stands for.`,
      });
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
      findings,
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
      if (bound.lost.length > 0)
        findings.push({
          path: id,
          reason: `The hair does not meet the skin at ${bound.lost.length} of its key poses: ${bound.lost.join(", ")}.`,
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
    if (scalp?.key === key) {
      // Another dye of the same strands changes only the skin between them.
      if (scalp.prepared !== null && scalp.body?.color !== hair.color)
        scalp = { ...scalp, body: { color: hair.color, part: shade(scalp.prepared, hair.color) } };
      return scalp.worn;
    }
    const prepared: IHumanScalpHair | null = prepareHumanHeadHair(skin, hair);
    let worn: IWornHair | null = null;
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
      const { core, cards, strokes, ribbons }: IHumanHairCover = prepared.create(blend);
      const parts: IAutoMovieModelPart[] = [];
      const images: IAutoMovieImage[] = [];
      const surfaces: ((color: AutoMovieHumanHairColor) => IAutoMovieMaterial)[] = [];
      if (ribbons.positions.length > 0) {
        parts.push(ride("hair", "hair.strands", thickenHumanHairRibbons(ribbons)));
        surfaces.push((color: AutoMovieHumanHairColor): IAutoMovieMaterial => humanHairMaterial(color, true));
      }
      // Blended parts are drawn as they are listed, so the strokes come last.
      for (const [id, mesh, atlas] of [
        ["hair.core", core?.mesh, core?.atlas],
        ["hair.cards", cards?.mesh, cards?.atlas],
        ["hair.strokes", strokes, strokes === null ? undefined : drawHumanHairStroke()],
      ] as const) {
        if (!mesh || atlas === undefined) continue;
        const [shadow, flow]: IAutoMovieImage[] = (["shade", "flow"] as const).map((kind): IAutoMovieImage =>
          carryHumanHairPicture(`${id.slice("hair.".length)}.${kind}`, [revision, key], atlas.size, atlas.size, atlas[kind]));
        parts.push(ride(id, id, mesh));
        images.push(shadow!, flow!);
        surfaces.push((color: AutoMovieHumanHairColor): IAutoMovieMaterial =>
          humanHairCardMaterial(id, color, { shade: shadow!.id, flow: flow!.id }));
      }
      worn = {
        parts, images, guides: prepared.guides, follicles: prepared.follicles,
        dress: (color: AutoMovieHumanHairColor): IAutoMovieMaterial[] => surfaces.map((surface): IAutoMovieMaterial => surface(color)),
      };
    }
    scalp = {
      key,
      worn,
      findings: prepared?.findings ?? [],
      prepared,
      body: prepared === null ? null : { color: hair.color, part: shade(prepared, hair.color) },
    };
    return worn;
  }

  /** The body with its vertex colours in the colour of its hair and the light under it. */
  function shade({ shade: { reach }, strands }: IHumanScalpHair, color: AutoMovieHumanHairColor): IAutoMovieModelPart {
    const part: IAutoMovieModelPart = dressed.model.parts.find(
      ({ id }: IAutoMovieModelPart): boolean => id === "body",
    )!;
    if (part.geometry.type !== "mesh") throw new Error("Scalp hair needs a meshed body.");
    const { mesh }: typeof part.geometry = part.geometry;
    // Vertex colours are factors over the colour of the skin's material.
    const base: IAutoMovieColor = dressed.model.materials.find(
      ({ id }: IAutoMovieMaterial): boolean => id === part.material,
    )!.baseColor;
    const tint: IAutoMovieColor = humanHairTint(color);
    const { centre }: IHumanHairCranium = prepareHumanHairCranium(skin);
    return {
      ...part,
      geometry: {
        type: "mesh",
        mesh: Object.assign(copyPreparedMesh(mesh), {
          colors: shadeHumanScalp(viewPreparedMesh(mesh), reach, rideHumanBone(skin, "head"), {
            cover: coverHumanScalp(strands, centre),
            factors: [tint.r / base.r, tint.g / base.g, tint.b / base.b],
          }),
        }),
      },
    };
  }
}

/** Scalp hair as the model carries it. */
interface IWornHair {
  /** Single hairs, the core, the strips and the strokes over them. */
  readonly parts: readonly IAutoMovieModelPart[];

  /** Pictures on them. */
  readonly images: readonly IAutoMovieImage[];

  /** Hairs that are drawn, and those of the head that they stand for. */
  readonly guides: number;
  readonly follicles: number;

  /** Surfaces of the parts in a colour. */
  readonly dress: (color: AutoMovieHumanHairColor) => readonly IAutoMovieMaterial[];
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

function nameLash({ path, row, reason }: IHumanLashDiagnostic): IHumanAppearanceFinding {
  return { path: path.replace(/^\$(?:input|skin)\./u, ""), reason: `${row === null ? "" : `On the ${row} lid `}${reason}.` };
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
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    Uint8Array.from(AutoMovieGeometryPicture.utf8Bytes(JSON.stringify({ browPair, hair, lashPair, seed }, sortFields))),
  ).slice("sha256:".length);
}

/** Write the fields of every object in one order. */
function sortFields(_key: string, value: unknown): unknown {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]): number => a < b ? -1 : 1))
    : value;
}
