import {
  AutoMovieGeometryMeshExtract,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMeshReduction as Reduction,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieRigPose,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import { bindFigureBranches } from "../figure-rig/bindFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { figureBranchObstacles } from "../figure-rig/figureBranchObstacles";
import { placeFigureBranches } from "../figure-rig/placeFigureBranches";
import { HUMAN_GARMENT_PAIRS } from "../garment-wearer/HUMAN_GARMENT_PAIRS";
import { garmentWearerOwners } from "../garment-wearer/garmentWearerOwners";
import { poseGarmentWearer } from "../garment-wearer/poseGarmentWearer";
import { stateGarmentRings } from "../garment-wearer/stateGarmentRings";
import { checkHumanPartFactorySelections } from "../profile-loft/checkHumanPartFactorySelections";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { encodeHumanSkin } from "../skin-rig/archive/encodeHumanSkin";
import { attachRegisteredSkinTopology } from "../skin-rig/attachRegisteredSkinTopology";
import { bindRegisteredHumanSkin } from "../skin-rig/bindRegisteredHumanSkin";
import { registeredBodyMesh } from "../skin-rig/registeredBodyMesh";
import { registeredHumanSkinRig } from "../skin-rig/registeredHumanSkinRig";
import { restoreHumanSkin } from "../skin-rig/restoreHumanSkin";
import { trimHumanSkin } from "../skin-rig/trimHumanSkin";
import { humanFinding } from "./humanFinding";
import { humanResult } from "./humanResult";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";
import { readWearerDeviation } from "./readWearerDeviation";

export function installModelSkin(
  registry: IAutoMovieCompilerRegistry,
  factories?: IAutoMovieHumanPartFactories,
): IQueries {
  const surface = registry.register<IPreparation, IRegisteredHumanConstruction.IPacked, IAutoMovieModelReader.Finding>(
    {
      name: "human.skinSurface",
      execute: (_current, key) => prepareHumanSkinSurface(key.input, factories),
    },
  );
  const bound = registry.register<IPreparation, IRegisteredBoundSkin, IAutoMovieModelReader.Finding>(
    {
      name: "human.boundSkin",
      execute: (current, key) => {
        const source = surface(current, key);
        return source.success ? compile(key.input, source.value) : source;
      },
    },
  );
  const archive = registry.register<IPreparation, IAutoMovieModelProducts.ISkinArchive, IAutoMovieModelReader.Finding>(
    {
      name: "human.skinArchive",
      execute: (current, key) => {
        const result = bound(current, key);
        if (!result.success) return result;
        const { identity, data } = result.value;
        // The synchronous model API has no storage budget. The preparation queue
        // applies the recipient's byte limit before admitting or storing the bytes.
        const bytes: Uint8Array<ArrayBuffer> = encodeHumanSkin(
          restoreHumanSkin(data),
          identity,
          Number.MAX_SAFE_INTEGER,
          {
            includeCoordinates: key.input.construction.detail !== "draw",
          },
        );
        return { success: true, value: { identity, archive: bytes } };
      },
    },
  );
  function restore(
    data: IRegisteredBoundSkin["data"],
  ): IAutoMovieHumanPreparedSkin {
    return attachRegisteredSkinTopology(restoreHumanSkin(data));
  }
  const bake = registry.register<IAppearanceInput, IAutoMovieModelProducts.IAppearance, IAutoMovieModelReader.Finding>({
    name: "human.appearance",
    execute: (context, { input: { preparation, author, size, installed } }) => {
      const result = bound(context, { input: preparation });
      if (!result.success) return result;
      const prepared = restore(result.value.data);
      try {
        const { model, losses, findings } = dressHumanSkin(prepared, { ...author, head: preparation.parameters.head }, size, factories);
        const warnings = findings.map(({ path, reason }) =>
          notice(path.startsWith("$.appearance.attachments.")
            ? ["human", "parameters", ...path.split(".").slice(1).map((key) => /^\d+$/u.test(key) ? Number(key) : key)]
            : ["human", "parameters"], "an appearance that can be drawn as it is", `${path}: ${reason}`, path));
        const id = context.digest({ bind: preparation.identity, author, size, ...(installed && { installed }) });
        return { success: true, value: { model: { ...model, id }, losses }, warnings };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return {
          success: true,
          value: { model: prepared.model, losses: [] },
          warnings: [notice(["human", "parameters"], "a skin and hair configuration that can be drawn",
            `${error.message}. The person is drawn without any authored appearance.`, error.message)],
        };
      }
    },
  });
  // Only chart readers request material coordinates. Preserve the compact
  // draw-only preparation for every other consumer.
  function withCharts(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IPreparation {
    if (input.construction.detail !== "draw") return input;
    const construction = {
      ...input.construction,
      detail: "coordinates" as const,
    };
    return {
      ...input,
      construction,
      identity: humanSkinIdentity(context, { ...input, construction }),
    };
  }
  const appearance: IQueries["appearance"] = (
    context,
    input,
    author,
    asked = IMAGE_EDGE,
  ) => {
    if (!author.appearance && !author.pigmentation) {
      const neutral = skin(context, input);
      return neutral.success
        ? { success: true, value: { model: neutral.value.model, losses: [] } }
        : neutral;
    }
    input = withCharts(context, input);
    const sized: boolean = Number.isSafeInteger(asked) && asked >= 1;
    const size: number = sized ? asked : IMAGE_EDGE;
    const entries = factories?.attachments;
    const installed = author.appearance?.attachments?.map(({ factory }) => {
      const implementation = entries && Object.hasOwn(entries, factory) ? entries[factory] : undefined;
      return implementation ? [implementation.region, implementation.revision] as const : null;
    });
    const result = bake(context, {
      input: { preparation: input, author, size, ...(installed?.length && { installed }) },
    });
    if (!result.success) return result;
    const warnings = [
      ...sized ? [] : [notice(["size"], "a positive image edge in pixels", `No image has this edge, and ${size} pixels are drawn.`, asked)],
      ...result.warnings ?? [],
    ];
    return {
      success: true,
      value: result.value,
      ...warnings.length === 0 ? {} : { warnings },
    };
  };
  function skin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkin> {
    const result: IResult<IRegisteredBoundSkin> = bound(context, {
      input,
    });
    if (!result.success) return result;
    const { data, joints, meshes, palette } = result.value;
    const prepared = restore(data);
    const { model, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics } = prepared;
    return {
      success: true,
      value: {
        model,
        bodyMesh: registeredBodyMesh(prepared.bodyMesh, palette),
        eyeMeshes,
        mouthMeshes,
        constructionDiagnostics,
        pieceDiagnostics,
        skeleton: input.skeleton,
        bind: input.identity,
        joints,
        meshes,
        coordinates: input.construction.detail === "draw"
          ? null
          : {
              coordinate: prepared.coordinate,
              locate: prepared.locate,
            },
      },
    };
  }
  function encode(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkinArchive> {
    if (humanSkinIdentity(context, input) !== input.identity)
      return {
        success: false, value: null,
        errors: [humanFinding("human.encodeSkin", "reference", ["identity"],
          "the current preparation identity", "The resolved skin inputs have changed.")],
      };
    const errors = checkHumanPartFactorySelections(input.parameters.design?.parts, factories);
    if (errors.length)
      return humanResult<IAutoMovieModelProducts.ISkinArchive>(
        "human.encodeSkin", { success: false, value: null, errors },
      );
    const result: IResult<IAutoMovieModelProducts.ISkinArchive> = archive(context, {
      input,
    });
    if (!result.success) return {
      ...result, errors: result.errors.map((error) =>
        error.producer === "human.skin" ? { ...error, producer: "human.encodeSkin" } : error),
    };
    return result;
  }
  const wearer = registry.register<IPreparation, IRegisteredWearer, IAutoMovieModelReader.Finding>({
    name: "human.skinWearer",
    execute: (current, { input }) => {
      const result = surface(current, { input });
      if (!result.success) return result;
      const { mesh, skeleton, bind } = result.value;
      const rig = registeredHumanSkinRig(skeleton, bind, input.identity);
      const joints: IRegisteredWearer["neutral"]["joints"] = Object.fromEntries(
        rig.skeleton.bones.map(({ bone }) => {
          const [x, y, z] = rig.jointPositions.get(bone)!;
          return [bone, { x, y, z }];
        }),
      );
      // A point keeps its place in the bone from the skin to every pose, so
      // the way back from the bone is the bone's own frame in this skin.
      const frames: IRegisteredWearer["neutral"]["frames"] = Object.fromEntries(
        rig.skeleton.bones.map(({ bone }) => [bone, Rigid.inverse(rig.bindings.get(bone)!.inverseBind)]),
      );
      const { leftUpperLeg: left, rightUpperLeg: right } = joints;
      const orientation: IRegisteredWearer["neutral"]["orientation"] = Object.fromEntries(
        (["hips", "spine", "chest", "upperChest"] as const)
          .filter((name) => joints[name])
          .map((name) => [name, Q.identity()]),
      );
      if (!left || !right || left.z >= right.z) return {
        success: false, value: null,
        errors: [humanFinding("human.wearer", "unsupported", ["wearer", "restBones"],
          "native hip landmarks", "Missing or reflected native skin landmarks.")],
      };
      // Retain the same indexed rows and binary32 positions as the drawing.
      // Registered seams share their indices. Neutral tapes need no weights,
      // expression targets, folds or encoded skin archive.
      const { vertices: kept, rows } = AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(
        mesh.positions.length / 3,
        mesh.indices,
      );
      const allowed = garmentWearerOwners(mesh.owners);
      const positions = new Float32Array(3 * kept.length);
      const vertices: number[] = [];
      kept.forEach((from, row) => {
        if (allowed[mesh.coordinates[3 * from]!]) vertices.push(row);
        for (let axis = 0; axis < 3; ++axis)
          positions[3 * row + axis] = mesh.positions[3 * from + axis]!;
      });
      let obstacles: Pick<IRegisteredWearer["neutral"], "obstacles"> = {};
      if (input.branches?.length) {
        const anchors = new Map(rig.skeleton.bones.map(({ bone }) => [bone, frames[bone]!]));
        const extension = extendFigureRig({ type: "rig", id: input.identity, links: [] }, input.branches, undefined, anchors.keys());
        const pieces = new Map(bindFigureBranches(placeFigureBranches(extension, anchors)).map((piece) => [piece.name, piece.positions]));
        obstacles = figureBranchObstacles(extension.rig.links, (part) => pieces.get(part)!);
      }
      const neutral: IRegisteredWearer["neutral"] = {
        ...obstacles,
        positions, indices: Uint32Array.from(mesh.indices, (index) => rows[index]!),
        joints, pairs: HUMAN_GARMENT_PAIRS, frames, orientation,
      };
      return { success: true, value: { vertices, neutral: {
        ...neutral,
        rings: stateGarmentRings(neutral, () => ({ x: 1, y: 0, z: 0 })),
      } } };
    },
  });
  const posed = registry.register<
    { preparation: IPreparation; stance: readonly IAutoMovieRigPose.IValue[] },
    IRegisteredWearer, IAutoMovieModelReader.Finding
  >({
    name: "human.posedWearer",
    execute: (current, { input: { preparation, stance } }) => {
      const registered = bound(current, { input: preparation });
      if (!registered.success) return registered;
      const result = poseGarmentWearer(restore(registered.value.data), stance);
      if (!result.success) return {
        success: false, value: null,
        errors: result.errors.map((error) =>
          humanFinding("human.posedWearer", "range", ["stance"], error.expected, error.reason)),
      };
      const { accepts, ...neutral } = result.value;
      const vertices: number[] = [];
      for (let i = 0; i < neutral.positions.length / 3; ++i)
        if (!accepts || accepts(i)) vertices.push(i);
      return { success: true, value: { neutral, vertices }, ...(result.warnings?.length && {
        warnings: result.warnings.map(({ expected, reason }) => ({
          ...humanFinding("human.posedWearer", "range", ["stance"], expected, reason), severity: "warning" as const,
        })),
      }) };
    },
  });
  const contact = registry.register<
    { preparation: IPreparation; deviation: number }, IWearerContact, IAutoMovieModelReader.Finding
  >(
    {
      name: "human.wearerContact",
      execute: (current, { input: { preparation, deviation } }) => {
        const source = surface(current, { input: preparation });
        if (!source.success) return source;
        // Decimate the trimmed rest surface directly without binding weights,
        // morphs, face rigs or an encoded archive.
        const { positions, indices } = trimHumanSkin(source.value.mesh);
        return {
          success: true,
          value: Reduction.reduce(new Float32Array(positions), indices, deviation),
        };
      },
    },
  );
  const wearerSkin: IQueries["wearerSkin"] = (current, input, stated) => {
    const preparation = withCharts(current, input);
    const { value: deviation, warnings } = readWearerDeviation("human.wearerSkin", stated);
    const surface = contact(current, { input: { preparation, deviation } });
    if (!surface.success) return surface;
    const neutral = wearer(current, { input: preparation });
    if (!neutral.success) return neutral;
    const registered = bound(current, { input: preparation });
    if (!registered.success) return registered;
    const { bodyMesh, restBones } = restore(registered.value.data);
    return {
      success: true,
      value: {
        mesh: bodyMesh,
        rest: restBones,
        frames: neutral.value.neutral.frames!,
        ...surface.value,
        deviation,
      },
      ...(warnings.length && { warnings }),
    };
  };
  // The legs carry the skin of the hips. Below the crotch they part into two
  // outlines, which no torso reading accepts.
  const sections: IQueries["sections"] = (context, input) => {
    const result = surface(context, { input });
    if (!result.success) return result;
    const { positions, indices, coordinates, owners } = result.value.mesh;
    return {
      success: true,
      value: AutoMovieGeometryMeshExtract.prepareUpright(
        {
          positions: Array.from(positions),
          indices: Array.from(indices),
          coordinates: Array.from(coordinates),
          owners,
        },
        (owner) => garmentWearerOwners([owner])[0]!,
      ),
    };
  };
  return {
    skin,
    encode,
    appearance,
    sections,
    wearerSkin,
    wearer: (current, input, stance) => {
      const preparation = withCharts(current, input);
      return stance?.length
        ? posed(current, { input: { preparation, stance } })
        : wearer(current, { input: preparation });
    },
  };
}
type IWearerContact = Pick<IAutoMovieModelProducts.IWearerSkin, "vertices" | "indices">;
type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

type IResult<Value> = IAutoMovieResult<Value, ReturnType<typeof humanFinding>, null>;

// Store the normalized drawing once without reader closures so the session
// boundary can clone it directly, skipping zlib archive encode/decode for
// same-session readers. The anatomical palette differs only in its toe channels.
interface IRegisteredBoundSkin
  extends Pick<IAutoMovieModelProducts.ISkin, "joints" | "meshes"> {
  readonly identity: string;
  readonly data: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  >;
  readonly palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">;
}

interface IAppearanceInput {
  readonly installed?: readonly (readonly [string, string] | null)[];
  readonly preparation: IPreparation;
  readonly author: Parameters<typeof dressHumanSkin>[1];
  readonly size: number;
}

/** Something that the model shows otherwise than it was asked. */
function notice(
  segments: readonly (string | number)[], expected: string, reason: string, value: number | string,
): ReturnType<typeof humanFinding> {
  return {
    ...humanFinding("human.appearance", "range", segments, expected, reason, value),
    severity: "warning",
  };
}

interface IRegisteredWearer {
  readonly neutral: IAutoMovieModelProducts["wearer"];
  readonly vertices: readonly number[];
}

interface IQueries {
  sections(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.IBodySections>;
  wearer(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    stance?: readonly IAutoMovieRigPose.IValue[],
  ): IResult<IRegisteredWearer>;
  wearerSkin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    deviation?: number,
  ): IResult<IAutoMovieModelProducts.IWearerSkin>;
  appearance(
    context: IAutoMovieCompilerQueryContext, input: IPreparation,
    author: Parameters<typeof dressHumanSkin>[1], size?: number,
  ): IResult<IAutoMovieModelProducts.IAppearance>;
  skin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkin>;
  encode(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkinArchive>;
}

/** Edge of the skin's images where none is asked for, pixels. */
const IMAGE_EDGE: number = 4096;

function compile(
  input: IPreparation,
  source: IRegisteredHumanConstruction.IPacked,
): IResult<IRegisteredBoundSkin> {
  const { identity, construction } = input;
  let binding: ReturnType<typeof bindRegisteredHumanSkin>;
  try {
    binding = bindRegisteredHumanSkin(source, identity);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.skin",
          "unsupported",
          ["bind"],
          "a registered binding supporting the requested detail",
          error.message,
        ),
      ],
    };
  }
  const { joints, meshes, bodyMesh } = binding.skin;
  const { joints: names, boneIndices } = bodyMesh.skin!;
  const {
    coordinate: _coordinate,
    locate: _locate,
    instantiate: _instantiate,
    stages: _stages,
    ...rest
  } = binding.prepared;
  return {
    success: true,
    value: {
      identity,
      data: {
        ...rest,
        stages: [],
        ...(construction.detail === "draw" && {
          coordinates: new Float64Array(0),
        }),
      },
      joints,
      meshes,
      palette: { joints: names, boneIndices },
    },
  };
}
