import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import { shadeHumanBrowHairs } from "../brow-appearance/shadeHumanBrowHairs";
import { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";
import { prepareHumanLidBoundaries } from "../eye-rig/prepareHumanLidBoundaries";
import type { IHumanLashCards } from "../eyelashes/IHumanLashCards";
import type { IHumanLashDiagnostic } from "../eyelashes/IHumanLashDiagnostic";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { coverHumanLashes } from "../eyelashes/coverHumanLashes";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import { prepareHumanLashCardMesh } from "../eyelashes/prepareHumanLashCardMesh";
import type { HumanHairColor } from "../hair-material/HumanHairColor";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { averageHumanHair } from "../hair-material/averageHumanHair";
import { blendHumanHair } from "../hair-material/blendHumanHair";
import { fadeHumanHairMaterial } from "../hair-material/fadeHumanHairMaterial";
import { humanBrowMaterial } from "../hair-material/humanBrowMaterial";
import { humanBrowTint } from "../hair-material/humanBrowTint";
import { humanHairCardMaterial } from "../hair-material/humanHairCardMaterial";
import { humanHairMaterial } from "../hair-material/humanHairMaterial";
import { lightenHumanHair } from "../hair-material/lightenHumanHair";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanHairCover } from "../scalp-hair/IHumanHairCover";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanHairPreparedSurface } from "../scalp-hair/IHumanHairPreparedSurface";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { coverHumanScalp } from "../scalp-hair/coverHumanScalp";
import { drawHumanHairStroke } from "../scalp-hair/drawHumanHairStroke";
import { prepareHumanHairSurface } from "../scalp-hair/prepareHumanHairSurface";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { prepareHumanScalpTint } from "../scalp-hair/prepareHumanScalpTint";
import { recolourHumanHairRibbons } from "../scalp-hair/recolourHumanHairRibbons";
import { rideHumanBone } from "../scalp-hair/rideHumanBone";
import { settleHumanScalpHair } from "../scalp-hair/settleHumanScalpHair";
import { thickenHumanHairRibbons } from "../scalp-hair/thickenHumanHairRibbons";
import type { IHumanTexturedSkin } from "../skin-appearance/IHumanTexturedSkin";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import type { IHumanAppearanceLoss } from "./IHumanAppearanceLoss";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanBrows } from "./bindHumanBrows";
import { bindHumanLashes } from "./bindHumanLashes";
import { carryHumanHairPicture } from "./carryHumanHairPicture";
import { digestHumanAppearance } from "./digestHumanAppearance";
import { prepareHumanAttachments } from "./prepareHumanAttachments";
import { prepareHumanLidPoses } from "./prepareHumanLidPoses";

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
  factories?: IAutoMovieHumanPartFactories,
): (appearance: IHumanAppearanceSource) => IHumanAppearanceModel {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  // Brows and lashes of both sides stand by the same lid edges and meet the same key poses.
  const lids: ReturnType<typeof prepareHumanLidBoundaries> = prepareHumanLidBoundaries(
    skin,
  );
  const ranges: ReturnType<typeof prepareHumanEyeRanges> = prepareHumanEyeRanges(
    bodyMesh,
  );
  const keys: ReturnType<typeof prepareHumanLidPoses> = prepareHumanLidPoses(
    skin,
  );
  const brows: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(
    skin,
    undefined,
    lids,
    ranges,
  );
  const lashes: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(
    skin,
    undefined,
    undefined,
    lids,
    ranges,
  );
  let scalp: {
    readonly key: string;
    /** Only the built-in cut plants the same strands for every dye. */
    readonly growth: string | undefined;
    readonly worn: IWornHair | null;
    readonly findings: readonly IHumanAppearanceFinding[];

    readonly prepared: IHumanScalpHair | null;

    /** The dressed body in the colour and the light that the cut leaves it. */
    readonly body: ReturnType<typeof shade> | null;
  } | undefined;
  const bindings: Map<string, IBoundHair> = new Map();
  // The skin fixes these measurements for this reader. A supplied cut may
  // need only the centre for shading and never use the clearance tables.
  let surface: IHumanHairPreparedSurface | undefined;
  let scalpMesh: {
    readonly mesh: IAutoMovieMesh;
    readonly fit: ReturnType<typeof prepareHumanScalpTint>;
  } | undefined;
  let centre: IHumanHairCranium["centre"] | undefined;

  return (appearance: IHumanAppearanceSource): IHumanAppearanceModel => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale appearance skin generation");
    const findings: IHumanAppearanceFinding[] = [];
    const selected = appearance.attachments?.length
      ? prepareHumanAttachments(skin, appearance, factories, findings)
      : undefined;
    let hair: IWornHair | null = null;
    if (appearance.hair !== undefined) {
      const settled: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(
        appearance.hair,
      );
      hair = cut(settled.hair, appearance.skin?.seed, selected?.scalp,
        appearance.attachments?.find(({ region, factory }) => region === "scalp" && factories?.attachments?.[factory] === selected?.scalp));
      findings.push(...settled.findings, ...scalp!.findings, ...(scalp!.body?.findings ?? []));
    }
    const sets = selected
      ? selected.brows(brows)
      : brows(appearance.browPair, findings, appearance.skin?.seed);
    const outcome = selected
      ? selected.lashes(lashes)
      : lashes(appearance.lashPair, appearance.skin?.seed);
    if ("diagnostics" in outcome)
      findings.push(...outcome.diagnostics.map(nameLash));
    if (hair === null && sets.length === 0 && outcome.value.length === 0)
      return { model: dressed.model, losses: [], findings };

    const losses: IHumanAppearanceLoss[] = [];
    const parts: IAutoMovieModelPart[] = [...dressed.model.parts];
    const materials: IAutoMovieMaterial[] = [...dressed.model.materials];
    const images: IAutoMovieImage[] = [...(dressed.model.images ?? [])];
    if (hair !== null) {
      parts[parts.findIndex(({ id }: IAutoMovieModelPart): boolean => id === "body")] =
        scalp!.body!.part;
      const color: HumanHairColor = appearance.hair!.color;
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
        [set.cards],
        set.shades,
        AutoMovieGeometryCanonicalJson.canonicalize(
          blendHumanHair(color, humanBrowTint),
        ),
        false,
        (): IHumanAttachmentPart => bindHumanBrows(bodyMesh, set, keys(side)),
        (): IHumanHairPicture =>
          set.cards.draw(
            shadeHumanBrowHairs(
              { count: set.shades.length, shades: set.shades },
              color,
            ),
          ),
      );
    }
    for (const set of outcome.value) {
      const { side, color }: IHumanLashSet = set;
      let cards: IHumanLashCards | undefined;
      const cover = (): IHumanLashCards => {
        cards ??= coverHumanLashes(set, bodyMesh.positions);
        return cards;
      };
      attach(
        // The lightest lash shows the material, and the others darken it.
        { ...humanHairMaterial(color, false), id: `lash.${side}`, baseColor: lightenHumanHair(color) },
        [set.rows, set.vertices, set.count, set.segments],
        undefined,
        AutoMovieGeometryCanonicalJson.canonicalize(blendHumanHair(color)),
        true,
        (): IHumanAttachmentPart => bindHumanLashes(bodyMesh, cover().rails, keys(side), prepareHumanLashCardMesh(cover())),
        (): IHumanHairPicture => cover().draw(blendHumanHair(color)),
      );
    }
    return {
      model: {
        ...dressed.model,
        id: `${dressed.model.id}.${digestHumanAppearance(appearance)}`,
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
      geometry: readonly unknown[],
      shades: IHumanBrowSet["shades"] | undefined,
      dye: string,
      turns: boolean,
      make: () => IHumanAttachmentPart,
      paint: () => IHumanHairPicture,
    ): void {
      const id: string = material.id;
      let entry: IBoundHair;
      // Card geometry can change while a custom builder keeps its ribbon sampler.
      const previous = bindings.get(id);
      const same = previous !== undefined && previous.geometry.length === geometry.length &&
        geometry.every((field, i) => field === previous.geometry[i]);
      if (!same || previous.shades !== shades || previous.dye !== dye) {
        const made: IHumanAttachmentPart = same ? previous.bound : make();
        const { width, height, shade }: IHumanHairPicture = paint();
        entry = {
          geometry,
          shades,
          dye,
          bound: made,
          // The coverage and the shades digest every hair and its dye.
          image: carryHumanHairPicture(
            id, [revision, dye, AutoMovieGeometryPicture.digestAutoMovieBytes(shade)], width, height, shade,
          ),
          part: same ? previous.part : {
            id,
            name: id,
            material: id,
            attachedBone: null,
            transform: null,
            geometry: { type: "mesh", mesh: made.mesh },
          },
        };
        bindings.set(id, entry);
      } else entry = previous;
      const { part, bound, image }: IBoundHair = entry;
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

  function cut(
    hair: IAutoMovieHumanScalpHair,
    seed: number | undefined,
    builder?: IAutoMovieHumanPartFactories.IAttachmentBuilder<"scalp">,
    choice?: IAutoMovieHumanAppearance.IAttachment,
  ): IWornHair | null {
    // The strands carry the colours that differ among them, and the material the lightest.
    const blend: IHumanHairBlend | null = blendHumanHair(hair.color);
    const key: string = AutoMovieGeometryCanonicalJson.canonicalize({
      ...hair,
      color: builder ? hair.color : blend,
      seed: seed ?? null,
      ...(builder && { choice }),
    });
    if (scalp?.key === key) {
      // Another colour of the same strands changes only the skin between them.
      if (scalp.body !== null) {
        const body: IScalpTint = shade(scalp.prepared!, hair.color, scalp.body);
        if (body !== scalp.body) scalp = { ...scalp, body };
      }
      return scalp.worn;
    }
    function anatomical(
      source: IAutoMovieHumanScalpHair = hair,
    ): IHumanScalpHair | null {
      if (source.length > 0) surface ??= prepareHumanHairSurface(skin);
      return prepareHumanHeadHair(skin, source, seed, surface);
    }
    const growth: string | undefined = builder
      ? undefined
      : AutoMovieGeometryCanonicalJson.canonicalize({
          ...hair,
          color: null,
          seed: seed ?? null,
        });
    const chosen = builder?.prepare({
      skin,
      source: hair,
      seed,
      side: undefined,
      anatomical,
    });
    const notices = [...chosen?.findings ?? []];
    let prepared = chosen
      ? chosen.part
      : growth !== undefined && scalp?.growth === growth
        ? scalp.prepared
        : anatomical();
    if (prepared && prepared.generation !== skin.bodyMesh) {
      notices.push({
        path: "hair",
        reason: "The cut belongs to another skin. Used the measured hair.",
      });
      prepared = anatomical();
    }
    let worn: IWornHair | null = null;
    const repeat: boolean = growth !== undefined && scalp?.growth === growth &&
      prepared !== null && prepared === scalp.prepared;
    const previous: IWornHair | null = repeat ? scalp!.worn : null;
    const ribbon: IAutoMovieModelPart | undefined = previous?.parts.length === 1
      ? previous.parts[0]
      : undefined;
    if (previous && ribbon?.id === "hair" && ribbon.geometry.type === "mesh" &&
        prepared !== null && prepared.strands.count === prepared.guides &&
        ribbon.geometry.mesh.positions.length === 12 * prepared.guides * prepared.strands.points) {
      const mesh: IAutoMovieMesh = ribbon.geometry.mesh;
      const colors: number[] = recolourHumanHairRibbons(prepared, blend);
      worn = {
        ...previous,
        parts: [{
          ...ribbon,
          geometry: { type: "mesh", mesh: { ...mesh, colors } },
        }],
      };
    } else if (prepared !== null) {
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
      function ride(
        id: string,
        material: string,
        mesh: IAutoMovieMesh,
      ): IAutoMovieModelPart {
        return {
          id,
          name: id,
          material,
          attachedBone: "head",
          transform: {
            translation: position,
            rotation,
            scale: { x: 1, y: 1, z: 1 },
          },
          geometry: { type: "mesh", mesh },
        };
      }
      const { core, cards, strokes, ribbons }: IHumanHairCover = prepared.create(
        blend,
      );
      const parts: IAutoMovieModelPart[] = [];
      const images: IAutoMovieImage[] = [];
      const surfaces: ((color: HumanHairColor) => IAutoMovieMaterial)[] = [];
      if (ribbons.positions.length > 0) {
        parts.push(
          ride("hair", "hair.strands", thickenHumanHairRibbons(ribbons)),
        );
        surfaces.push((color: HumanHairColor): IAutoMovieMaterial =>
          humanHairMaterial(color, true),
        );
      }
      // Blended parts are drawn as they are listed, so the strokes come last.
      for (const [id, mesh, atlas] of [
        ["hair.core", core?.mesh, core?.atlas],
        ["hair.cards", cards?.mesh, cards?.atlas],
        [
          "hair.strokes",
          strokes,
          strokes === null ? undefined : drawHumanHairStroke(),
        ],
      ] as const) {
        if (!mesh || atlas === undefined) continue;
        const [shadow, flow]: IAutoMovieImage[] = (["shade", "flow"] as const).map(
          (kind): IAutoMovieImage =>
            carryHumanHairPicture(
              `${id.slice("hair.".length)}.${kind}`,
              [revision, key],
              atlas.size,
              atlas.size,
              atlas[kind],
            ),
        );
        parts.push(ride(id, id, mesh));
        images.push(shadow!, flow!);
        surfaces.push((color: HumanHairColor): IAutoMovieMaterial =>
          humanHairCardMaterial(id, color, {
            shade: shadow!.id,
            flow: flow!.id,
          }),
        );
      }
      worn = {
        parts, images, guides: prepared.guides, follicles: prepared.follicles,
        dress: (color: HumanHairColor): IAutoMovieMaterial[] => surfaces.map((
          surface,
        ): IAutoMovieMaterial => surface(color)),
      };
    }
    scalp = {
      key,
      growth,
      worn,
      findings: [...notices, ...prepared?.findings ?? []],
      prepared,
      body: prepared === null ? null : shade(prepared, hair.color, repeat ? scalp!.body : null),
    };
    return worn;
  }

  /** The body with its vertex colours in the colour of its hair and the light under it. */
  function shade(
    { shade: { reach }, strands }: IHumanScalpHair,
    color: HumanHairColor,
    previous: IScalpTint | null,
  ): IScalpTint {
    const tint: IAutoMovieColor = averageHumanHair(color);
    if (previous !== null &&
        Object.is(previous.tint.r, tint.r) && Object.is(previous.tint.g, tint.g) &&
        Object.is(previous.tint.b, tint.b))
      return previous;
    const findings: IHumanAppearanceFinding[] = [];
    const part: IAutoMovieModelPart = dressed.model.parts.find(
      ({ id }: IAutoMovieModelPart): boolean => id === "body",
    )!;
    if (part.geometry.type !== "mesh")
      throw new Error("Scalp hair needs a meshed body.");
    const { mesh }: typeof part.geometry = part.geometry;
    // Vertex colours are factors over the colour of the skin's material.
    const base: IAutoMovieColor = dressed.model.materials.find(
      ({ id }: IAutoMovieMaterial): boolean => id === part.material,
    )!.baseColor;
    centre ??= surface?.centre ?? prepareHumanHairCranium(skin).centre;
    if (scalpMesh?.mesh !== mesh)
      scalpMesh = { mesh, fit: prepareHumanScalpTint(mesh, rideHumanBone(skin, "head")) };
    const paint: IScalpTint["paint"] = previous?.paint ??
      scalpMesh.fit(reach, coverHumanScalp(strands, centre), findings);
    const shaded: IAutoMovieModelPart = {
      ...part,
      geometry: {
        type: "mesh",
        mesh: Object.assign(copyPreparedMesh(mesh), {
          colors: paint([tint.r / base.r, tint.g / base.g, tint.b / base.b]),
        }),
      },
    };
    return { tint, paint, part: shaded, findings: previous?.findings ?? findings };
  }
}

/** The immutable skin fit and the most recent root colour applied to it. */
interface IScalpTint {
  readonly tint: IAutoMovieColor;
  readonly paint: ReturnType<ReturnType<typeof prepareHumanScalpTint>>;
  readonly part: IAutoMovieModelPart;
  readonly findings: readonly IHumanAppearanceFinding[];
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
  readonly dress: (color: HumanHairColor) => readonly IAutoMovieMaterial[];
}

/** One side's last brow or lashes. */
interface IBoundHair {
  /** Inputs read to lay and bind the cards. */
  readonly geometry: readonly unknown[];

  /** Per-hair brow brightness, independent of the binding. */
  readonly shades: IHumanBrowSet["shades"] | undefined;

  /** Colours that differ among its hairs. */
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

function nameLash(
  { path, row, reason }: IHumanLashDiagnostic,
): IHumanAppearanceFinding {
  return {
    path: path.replace(/^\$(?:input|skin)\./u, ""),
    reason: `${row === null ? "" : `On the ${row} lid `}${reason}.`,
  };
}
