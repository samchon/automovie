import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieHumanEyeTurn,
  IAutoMovieHumanPolygonLook,
  IAutoMovieHumanProducts,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelFit,
  IAutoMovieModelPart,
  IAutoMovieRigChannel,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { figureFace } from "../figure-face/figureFace";
import { chestChannel } from "../figure-rig/chestChannel";
import { eyeAxes } from "../figure-rig/eyeAxes";
import { figureChannels } from "../figure-rig/figureChannels";
import { restTurn } from "../figure-rig/restTurn";
import type { IHumanFigureParts } from "./IHumanFigureParts";
import type { IHumanPolygonContacts } from "./IHumanPolygonContacts";
import { facetHumanPolygon } from "./facetHumanPolygon";
import { humanFinding } from "./humanFinding";
import { humanPolygonHair } from "./humanPolygonHair";

/**
 * Declare the rigid parts, their carriers and their movements for model assembly.
 *
 * Its rig has a link for each carrier and rests with hanging arms. There the links of the rig
 * of the same person have the same ids and the same frames, so a staging of that person moves
 * the parts. A part, measured in the T-pose, lies in the frame of its carrier. The part that a compression
 * presses has its frame at its back, which stays where it is while the front gives way.
 */
export function humanPolygonModel(
  { bones, modules, attachments, figure, depth, contacts, eyeTurn, look }: humanPolygonModel.IInput,
): humanPolygonModel.IOutput {
  const warnings: humanPolygonModel.IOutput["warnings"] = [];
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const { bone, parent, rest } of bones) {
    const local: IAutoMovieRigidTransform = {
      position: rest.translation, rotation: rest.rotation,
    };
    frames.set(bone, parent === null
      ? local
      : AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(local));
  }
  const open: ReadonlySet<string> = new Set(attachments.flatMap(({ surfaces }) =>
    surfaces.filter(({ closed }) => !closed).map(({ id }) => id)));
  const free: Set<string> = new Set(contacts ? attachments.flatMap((one) =>
    one.decorative ? one.surfaces.map(({ id }) => id) : []) : []);
  const selected = Object.entries(look?.colors ?? {});
  const names = selected.length ? new Set(modules.map(({ bone }) => bone)) : undefined;
  const colors: ReadonlyMap<string, string> = new Map(
    selected.filter(([id, color]) => {
      if (names?.has(id))
        return admit(["colors", id], color);
      notice(["colors", id], "the id of a part of the polygon man",
        `No part is named ${id}.`, id);
      return false;
    }),
  );
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  const parts: IAutoMovieModelPart[] = modules.map((
    { bone, carrier, positions, indices },
  ) => {
    const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.prepareLocalPoint(frames.get(carrier)!);
    // The section at the pivot is centred on it, so its back lies half a depth behind.
    const back: number = bone === figure.pressed ? depth / 2 : 0;
    return partOf(
      bone,
      carrier,
      paint(CLAY, colors.get(bone), open.has(bone)),
      back,
      facetHumanPolygon(positions, indices, (point) => {
        const { x, y, z } = local(point);
        return { x, y, z: z + back };
      }),
    );
  });
  const head: IAutoMovieModelPart | undefined = parts.find(
    ({ id }) => id === figure.head,
  );
  const eyes: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    look?.face ? EYES.flatMap((eye) => {
      const frame = frames.get(eye);
      return frame === undefined || head === undefined ? [] : [[
        eye, AutoMovieGeometryRigidTransform.prepareLocalPoint(frames.get(head.attachedBone!)!)(frame.position),
      ]];
    }) : [],
  );
  const [left, right] = EYES.map((eye) => eyes.get(eye));
  const face = look?.face && head?.geometry.type === "mesh"
    ? figureFace(head.geometry.mesh, left && right ? { left, right } : null)
    : null;
  if (face) parts.push(...face.parts);
  if (look?.hair && head?.geometry.type === "mesh") {
    let hair: IAutoMovieHumanPolygonLook.IHair = look.hair;
    if (hair.bun && !(hair.bun.radius > 0)) {
      notice(["hair", "bun", "radius"], "a radius above zero",
        "The bun is left out.", hair.bun.radius);
      hair = { ...hair, bun: null };
    }
    const material: string = paint(
      HAIR, admit(["hair", "color"], hair.color) ? hair.color : undefined, false,
    );
    for (const { id, mesh } of humanPolygonHair(head.geometry.mesh.positions, hair)) {
      free.add(id);
      parts.push(partOf(id, head.attachedBone!, material, 0, mesh));
    }
  }
  const front: IAutoMovieHumanProducts.IPolygonModule | undefined = modules.find(
    ({ bone }) => bone === figure.pressed,
  );
  const channel: IAutoMovieRigChannel | undefined = front && chestChannel(
    front.positions, 3,
  );
  const channels: readonly IAutoMovieRigChannel[] = [
    ...(face ? figureChannels(left !== undefined && right !== undefined) : []),
    ...(channel ? [channel] : []),
  ];
  return {
    warnings,
    value: {
      id: "human",
      name: "human",
      parts,
      materials: [...materials.values(), ...face?.materials ?? []],
      rig: {
        root: frames.get(bones.find(({ parent }) => parent === null)!.bone)!,
        rig: {
          type: "rig",
          id: "human",
          links: bones.map(({ bone }) => ({ id: bone, mass: null, solids: [] })),
          joints: bones.flatMap(({ bone, parent, rest }) => parent === null ? [] : [{
            id: bone, parent, child: bone,
            // A part lies in the frame of its link, which the hanging arm turns with it.
            frame: { position: rest.translation, rotation: AutoMovieGeometryQuaternion.multiply(rest.rotation, restTurn(bone)) },
            // What a mark of the face follows has to be named in the rig that carries it.
            motion: { type: "axes" as const, axes: face && isEye(bone) ? eyeAxes(bone, eyeTurn) : [] },
          }]),
          ...(channels.length && { channels }),
        },
      },
      ...(channel && {
        outputs: [{
          channel: channel.id,
          factor: -1 / depth,
          to: { type: "scale" as const, part: figure.pressed, axis: "z" as const },
        }],
      }),
      // The marks lie in the head, whatever is known of the contacts.
      ...((contacts || face) && { fits: [
        ...(contacts ? fitsOf(contacts, parts.map(({ id }) => id), free) : []),
        ...face?.fits ?? [],
      ] }),
      body: null,
    },
  };

  /** The id of a matter in this colour, which is made at its first use. */
  function paint(
    matter: IAutoMovieMaterial,
    color: string | undefined,
    sheet: boolean,
  ): string {
    const id: string = [
      matter.id,
      ...(color === undefined ? [] : [color.toLowerCase()]),
      ...(sheet ? ["sheet"] : []),
    ].join(".");
    if (!materials.has(id))
      materials.set(id, {
        ...matter,
        id,
        name: id,
        ...(color !== undefined && {
          baseColor: AutoMovieGeometryMath.srgbHexToLinearColor(color),
        }),
        // A sheet has no back of its own.
        ...(sheet && { doubleSided: true }),
      });
    return id;
  }

  function admit(segments: readonly string[], color: string): boolean {
    if (/^#[0-9A-Fa-f]{6}$/u.test(color)) return true;
    notice(segments, "a color #RRGGBB", "It keeps the color of the clay.", color);
    return false;
  }

  function notice(
    segments: readonly string[],
    expected: string,
    reason: string,
    told: string | number,
  ): void {
    warnings.push({
      ...humanFinding("human.polygonModel", "range", segments, expected, reason, told),
      severity: "warning",
    });
  }
}

export namespace humanPolygonModel {
  export interface IInput {
    /** The links in the T-pose, parents first, with those of the attached parts. */
    readonly bones: readonly IAutoMovieCompilerModelProvider.IBone[];

    /** The parts in the T-pose with their carriers. */
    readonly modules: readonly IAutoMovieHumanProducts.IPolygonModule[];

    /** Which of the parts were attached, and how they are made. */
    readonly attachments: readonly Pick<
      IAutoMovieHumanProducts.IPolygonAttachment, "surfaces" | "decorative"
    >[];

    /** The part that a compression presses and the one that carries the hair. */
    readonly figure: Pick<IHumanFigureParts, "pressed" | "head">;

    /** Depth of the pressed part at its pivot, metres. */
    readonly depth: number;

    /** Which parts may meet, or `null` where the body has no solids to tell. */
    readonly contacts: IHumanPolygonContacts | null;

    /** How far the eyes of the person turn, where that is known. */
    readonly eyeTurn: IAutoMovieHumanEyeTurn | undefined;

    /** Colours, face and hair, where any are asked for. */
    readonly look: IAutoMovieHumanPolygonLook | undefined;
  }

  export interface IOutput {
    readonly value: IAutoMovieCompilerModelProvider.IAssembly;

    /** What of the look could not be drawn as stated. */
    readonly warnings: ReturnType<typeof humanFinding>[];
  }
}

function partOf(
  id: string,
  carrier: string,
  material: string,
  back: number,
  mesh: IAutoMovieMesh,
): IAutoMovieModelPart {
  return {
    id,
    name: id,
    material,
    attachedBone: carrier,
    transform: back === 0 ? null : {
      translation: { x: 0, y: 0, z: -back },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    geometry: { type: "mesh", mesh },
  };
}

/**
 * Let the skin give between any two parts that can touch, and let those lie in each other
 * freely that a joint or the rest pose joins. Nothing asks how deep a decoration lies.
 */
function fitsOf(
  { give, exclusions }: IHumanPolygonContacts,
  ids: readonly string[],
  free: ReadonlySet<string>,
): readonly IAutoMovieModelFit[] {
  const physical: readonly string[] = ids.filter((id) => !free.has(id));
  return [
    ...(physical.length > 1 ? [{ parts: physical, depth: give }] : []),
    ...exclusions.map((parts) => ({ parts })),
    ...ids.flatMap((id, i) => ids.slice(i + 1).flatMap((other) =>
      free.has(id) || free.has(other) ? [{ parts: [id, other] }] : [])),
  ];
}

const EYES = ["leftEye", "rightEye"] as const;

function isEye(bone: string): bone is (typeof EYES)[number] {
  return EYES.some((eye) => eye === bone);
}

/** Own: the matte light clay in which the polygon man has always been drawn. */
const CLAY: IAutoMovieMaterial = {
  id: "clay",
  name: "clay",
  baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#C7B6A3"),
  metallic: 0,
  roughness: 0.85,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

/** Own: coarse hair, a little more matt than the clay. */
const HAIR: IAutoMovieMaterial = {
  ...CLAY, id: "hair", name: "hair", roughness: 0.9,
};
